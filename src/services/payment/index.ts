import { Prisma, type PaymentMethod } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError, notFound } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { randomBytes } from "node:crypto";
import { enqueue } from "../notification";
import { clearReservationExpiry } from "../inventory";
import { bkash } from "./bkash";
import { nagad } from "./nagad";
import { sslcommerz } from "./sslcommerz";
import { sandboxAdapter } from "./sandbox";
import { isLive, NotConfiguredError, type PaymentAdapter } from "./types";

const live: Partial<Record<PaymentMethod, PaymentAdapter>> = { BKASH: bkash, NAGAD: nagad, SSLCOMMERZ: sslcommerz };
export function adapterFor(m: PaymentMethod): PaymentAdapter {
  if (m === "COD") throw new AppError("NO_ADAPTER", "Cash on Delivery needs no gateway");
  return isLive() ? live[m]! : sandboxAdapter(m);
}
const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const slug = (m: PaymentMethod) => m.toLowerCase();

/** Start (or restart) an online payment. A fresh reference is issued per attempt. */
export async function initiatePayment(orderId: string) {
  const order = await db.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!order) throw notFound("Order");
  const pay = order.payments[0];
  if (!pay || pay.method === "COD") throw new AppError("NOT_ONLINE", "This order is not an online payment");
  if (order.status !== "PENDING" || pay.status === "PAID") throw new AppError("INVALID_STATE", "Payment cannot be started for this order", 409);
  const fresh = await db.payment.update({ where: { id: pay.id }, data: { reference: `PAY-${randomBytes(8).toString("hex").toUpperCase()}`, providerTxnId: null, status: "PENDING" } });
  const cb = `${site()}/api/payments/callback/${slug(pay.method)}`;
  try {
    const r = await adapterFor(pay.method).initiate({ payment: fresh, order, urls: { callback: cb, success: cb, fail: `${cb}?status=failure`, cancel: `${cb}?status=cancel`, ipn: cb } });
    await db.$transaction([
      db.payment.update({ where: { id: fresh.id }, data: { status: "PROCESSING", providerTxnId: r.providerTxnId ?? null } }),
      db.paymentEvent.create({ data: { paymentId: fresh.id, kind: "INITIATED", payload: { method: pay.method, live: isLive() } } }),
    ]);
    return { redirectUrl: r.redirectUrl, reference: fresh.reference };
  } catch (e) {
    logger.error("payment initiate failed", { orderId, err: String(e) });
    await db.paymentEvent.create({ data: { paymentId: fresh.id, kind: "INITIATE_FAILED", payload: { error: String(e).slice(0, 200) } } });
    if (e instanceof NotConfiguredError) throw new AppError("PROVIDER_NOT_CONFIGURED", "This payment method is not available right now", 503);
    throw new AppError("PROVIDER_ERROR", "Could not start payment. Please try again or choose another method.", 502);
  }
}

/** Provider callback / IPN / redirect handler. Verifies server-side, then applies the outcome idempotently. */
export async function handleCallback(method: PaymentMethod, params: Record<string, string>) {
  const adapter = adapterFor(method);
  const loc = adapter.locate(params);
  const payment = await db.payment.findFirst({ where: { method, ...(loc.reference ? { reference: loc.reference } : loc.providerTxnId ? { providerTxnId: loc.providerTxnId } : { id: "__none__" }) } });
  if (!payment) { logger.warn("callback for unknown payment", { method }); throw notFound("Payment"); }
  if (payment.status === "PAID") return { payment, already: true }; // fast path for duplicate callbacks
  const result = await adapter.verify(payment, params);
  await db.paymentEvent.create({ data: { paymentId: payment.id, kind: "CALLBACK", payload: result.raw as Prisma.InputJsonValue } });
  return applyOutcome(payment.id, result);
}

export async function applyOutcome(paymentId: string, r: { outcome: "PAID" | "FAILED" | "CANCELLED"; providerTxnId?: string; amountMinor?: number; raw: Record<string, unknown> }) {
  try {
    return await db.$transaction(async (tx) => {
      const p = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: true } });
      if (r.outcome !== "PAID") {
        await tx.payment.updateMany({ where: { id: paymentId, status: { in: ["PENDING", "PROCESSING"] } }, data: { status: r.outcome } });
        return { payment: p, already: false };
      }
      if (r.amountMinor != null && r.amountMinor !== p.amountMinor) { // never accept a mismatched amount
        await tx.payment.updateMany({ where: { id: paymentId, status: { in: ["PENDING", "PROCESSING"] } }, data: { status: "FAILED" } });
        await tx.paymentEvent.create({ data: { paymentId, kind: "AMOUNT_MISMATCH", payload: { expected: p.amountMinor, got: r.amountMinor } } });
        return { payment: p, already: false };
      }
      // Conditional update = idempotency gate: only the first callback flips the state.
      const u = await tx.payment.updateMany({ where: { id: paymentId, status: { in: ["PENDING", "PROCESSING", "FAILED"] } }, data: { status: "PAID", providerTxnId: r.providerTxnId ?? p.providerTxnId, processedAt: new Date() } });
      if (u.count === 0) return { payment: p, already: true };
      if (p.order.status === "PENDING") {
        await tx.order.update({ where: { id: p.orderId }, data: { status: "CONFIRMED" } });
        await clearReservationExpiry(tx, p.orderId);
      } else if (p.order.status === "CANCELLED") {
        // Paid after the order was cancelled/expired: keep the money record and flag a manual refund.
        await tx.paymentEvent.create({ data: { paymentId, kind: "REFUND_REQUIRED", payload: { reason: "paid_after_cancel" } } });
      }
      await enqueue(tx, "PAYMENT_CONFIRMATION", { orderId: p.orderId, number: p.order.number, email: p.order.email ?? p.order.guestEmail, totalMinor: p.amountMinor, locale: p.order.locale });
      return { payment: p, already: false };
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { already: true }; // (method, providerTxnId) already applied
    throw e;
  }
}
export const getPaymentStatus = (reference: string) =>
  db.payment.findUnique({ where: { reference }, select: { status: true, method: true, order: { select: { id: true, number: true, status: true } } } });
