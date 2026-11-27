import { Prisma, type OrderStatus, type PaymentMethod } from "@prisma/client";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { AppError, forbidden, notFound } from "@/lib/errors";
import { hmac, safeEqual } from "@/lib/security/crypto";
import { priceLines, sumLines } from "./pricing";
import { validateCouponForCart } from "./coupon";
import { getShippingSettings, calculateShipping } from "./shipping";
import { clearReservationExpiry, commitReservations, releaseReservations, reserveStock } from "./inventory";
import { enqueue } from "./notification";
import { findCart } from "./cart";

/** Valid order status transitions. Anything else is rejected. */
export const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
export const canTransition = (from: OrderStatus, to: OrderStatus) => TRANSITIONS[from].includes(to);
export const orderAccessKey = (orderId: string) => hmac(`order:${orderId}`).slice(0, 32);
export function assertOrderAccess(o: { id: string; userId: string | null }, viewer: { id?: string; staff?: boolean }, key?: string | null) {
  if (viewer.staff || (viewer.id && o.userId === viewer.id)) return;
  if (key && safeEqual(key, orderAccessKey(o.id))) return;
  throw forbidden();
}
const newNumber = () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `MD-${ymd}-${randomBytes(3).toString("hex").toUpperCase()}`;
};

export type CheckoutInput = {
  idempotencyKey: string; customerName: string; phone: string; email?: string; district: string; area: string;
  addressLine: string; paymentMethod: PaymentMethod; couponCode?: string; locale: "en" | "bn";
};

export async function createOrder(input: CheckoutInput, ctx: { userId?: string | null; token?: string | null }) {
  // 1. Idempotency: a repeated submission returns the original order instead of creating a duplicate.
  const dup = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { payments: true } });
  if (dup) return { order: dup, duplicate: true };

  const store = await db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} });
  if (!store.enabledPayments.includes(input.paymentMethod)) throw new AppError("PAYMENT_METHOD_DISABLED", "Payment method is not available");

  const cart = await findCart(ctx);
  if (!cart?.items.length) throw new AppError("CART_EMPTY", "Your cart is empty");
  // 2-3. Re-price from DB and validate product/variant availability.
  const lines = await priceLines(cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })));
  for (const l of lines) if (l.available < l.quantity) throw new AppError("OUT_OF_STOCK", "Not enough stock", 409, { variantId: l.variantId, available: l.available });

  const subtotalMinor = sumLines(lines);
  // 4. Coupon
  let discountMinor = 0, couponId: string | null = null, couponCode: string | null = null;
  const code = input.couponCode ?? cart.couponCode ?? undefined;
  if (code) {
    const r = await validateCouponForCart(code, lines, { userId: ctx.userId, phone: input.phone });
    discountMinor = r.discountMinor; couponId = r.coupon.id; couponCode = r.coupon.code;
  }
  // 5. Shipping (server-side only)
  const ship = calculateShipping(input.district, subtotalMinor - discountMinor, await getShippingSettings());
  const totalMinor = subtotalMinor - discountMinor + ship.chargeMinor;
  const settings = await getShippingSettings();
  const online = input.paymentMethod !== "COD";
  const expiresAt = online ? new Date(Date.now() + settings.reservationMinutes * 60_000) : null;

  try {
    const order = await db.$transaction(async (tx) => {
      const o = await tx.order.create({
        data: {
          number: newNumber(), idempotencyKey: input.idempotencyKey, userId: ctx.userId ?? null, guestEmail: ctx.userId ? null : input.email ?? null,
          customerName: input.customerName, phone: input.phone, email: input.email, district: input.district, area: input.area, addressLine: input.addressLine,
          subtotalMinor, discountMinor, shippingMinor: ship.chargeMinor, totalMinor, couponId, couponCode, locale: input.locale,
          items: { create: lines.map((l) => ({ variantId: l.variantId, productId: l.productId, titleEn: l.titleEn, titleBn: l.titleBn, sku: l.sku, color: l.color, size: l.size, unitPriceMinor: l.unitPriceMinor, quantity: l.quantity, lineTotalMinor: l.lineTotalMinor })) },
          payments: { create: { method: input.paymentMethod, status: "PENDING", reference: `PAY-${randomBytes(8).toString("hex").toUpperCase()}`, amountMinor: totalMinor } },
        },
        include: { payments: true, items: true },
      });
      // 6. Atomic stock reservation (throws OUT_OF_STOCK -> whole transaction rolls back)
      await reserveStock(tx, o.id, lines, expiresAt);
      // 7. Coupon usage, enforced atomically against the usage limit
      if (couponId) {
        const n = await tx.$executeRaw`UPDATE "Coupon" SET "usedCount" = "usedCount" + 1 WHERE "id" = ${couponId} AND ("usageLimit" IS NULL OR "usedCount" < "usageLimit")`;
        if (n !== 1) throw new AppError("COUPON_EXHAUSTED", "Coupon usage limit reached");
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
      const payload = { orderId: o.id, number: o.number, email: o.email ?? o.guestEmail, totalMinor, locale: input.locale };
      await enqueue(tx, "ORDER_CONFIRMATION", payload);
      await enqueue(tx, "ADMIN_NEW_ORDER", payload);
      return o;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    return { order, duplicate: false };
  } catch (e) {
    // Concurrent double-submit with the same key: unique violation -> return the winner.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const again = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { payments: true } });
      if (again) return { order: again, duplicate: true };
    }
    throw e;
  }
}

export async function changeOrderStatus(orderId: string, to: OrderStatus, actorId: string | null, opts: { cancelReason?: string; internalNote?: string } = {}) {
  return db.$transaction(async (tx) => {
    const o = await tx.order.findUnique({ where: { id: orderId }, include: { payments: true } });
    if (!o) throw notFound("Order");
    if (!canTransition(o.status, to)) throw new AppError("INVALID_TRANSITION", `Cannot move order from ${o.status} to ${to}`, 409);
    const pay = o.payments[0];
    if (to === "CONFIRMED" && pay && pay.method !== "COD" && pay.status !== "PAID")
      throw new AppError("PAYMENT_REQUIRED", "Online-payment orders are confirmed automatically once paid", 409);
    if (to === "CANCELLED" && !opts.cancelReason) throw new AppError("REASON_REQUIRED", "A cancellation reason is required");

    // Optimistic guard: only update if status is still what we read.
    const upd = await tx.order.updateMany({ where: { id: orderId, status: o.status }, data: {
      status: to, cancelReason: to === "CANCELLED" ? opts.cancelReason : o.cancelReason,
      internalNotes: opts.internalNote ? `${o.internalNotes ?? ""}\n[${new Date().toISOString()}] ${opts.internalNote}`.trim() : o.internalNotes } });
    if (upd.count !== 1) throw new AppError("CONFLICT", "Order was modified concurrently, please retry", 409);

    if (to === "SHIPPED") await commitReservations(tx, orderId);
    if (to === "CANCELLED") {
      await releaseReservations(tx, orderId);
      if (pay && pay.status !== "PAID") await tx.payment.update({ where: { id: pay.id }, data: { status: "CANCELLED" } });
      if (pay && pay.status === "PAID") // Money was taken: flag for manual gateway refund; admin then marks REFUNDED.
        await tx.paymentEvent.create({ data: { paymentId: pay.id, kind: "REFUND_REQUIRED", payload: { reason: opts.cancelReason ?? "" } } });
    }
    if (to === "DELIVERED" && pay?.method === "COD" && pay.status !== "PAID")
      await tx.payment.update({ where: { id: pay.id }, data: { status: "PAID", processedAt: new Date() } }); // cash collected
    await tx.adminActivityLog.create({ data: { userId: actorId, action: `ORDER_${to}`, entity: "Order", entityId: orderId, meta: { from: o.status } } });
    await enqueue(tx, "ORDER_STATUS", { orderId, number: o.number, email: o.email ?? o.guestEmail, status: to, locale: o.locale });
    return tx.order.findUnique({ where: { id: orderId }, include: { items: true, payments: true } });
  });
}

/** Customer self-cancel: allowed only before processing starts. */
export async function customerCancel(orderId: string, userId: string) {
  const o = await db.order.findUnique({ where: { id: orderId } });
  if (!o || o.userId !== userId) throw notFound("Order");
  if (!["PENDING", "CONFIRMED"].includes(o.status)) throw new AppError("CANNOT_CANCEL", "This order can no longer be cancelled", 409);
  return changeOrderStatus(orderId, "CANCELLED", userId, { cancelReason: "Cancelled by customer" });
}

/** Run from the cron endpoint. Cancels unpaid online orders whose reservation window passed. */
export async function expireUnpaidOrders() {
  const stale = await db.stockReservation.findMany({
    where: { status: "RESERVED", expiresAt: { lt: new Date() }, order: { status: "PENDING", payments: { some: { status: { in: ["PENDING", "PROCESSING"] } } } } },
    select: { orderId: true }, distinct: ["orderId"], take: 100,
  });
  let n = 0;
  for (const s of stale) {
    try { await changeOrderStatus(s.orderId, "CANCELLED", null, { cancelReason: "Payment window expired" }); n++; } catch { /* already moved on */ }
  }
  return n;
}
export async function markRefunded(paymentId: string, actorId: string) {
  const p = await db.payment.findUnique({ where: { id: paymentId }, include: { order: true } });
  if (!p) throw notFound("Payment");
  if (p.status !== "PAID" || p.order.status !== "CANCELLED") throw new AppError("INVALID_STATE", "Only paid payments of cancelled orders can be refunded", 409);
  await db.$transaction([
    db.payment.update({ where: { id: paymentId }, data: { status: "REFUNDED" } }),
    db.adminActivityLog.create({ data: { userId: actorId, action: "PAYMENT_REFUNDED", entity: "Payment", entityId: paymentId } }),
  ]);
}
export { clearReservationExpiry };
