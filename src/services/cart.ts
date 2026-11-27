import { db } from "@/lib/db";
import { AppError, notFound } from "@/lib/errors";
import { priceLines, sumLines } from "./pricing";
import { validateCouponForCart } from "./coupon";
import { quoteShipping } from "./shipping";
import { randomToken } from "@/lib/security/crypto";

export type CartCtx = { userId?: string | null; token?: string | null };

export async function findCart(ctx: CartCtx) {
  if (ctx.userId) return db.cart.findFirst({ where: { userId: ctx.userId }, include: { items: true } });
  if (ctx.token) return db.cart.findUnique({ where: { token: ctx.token }, include: { items: true } });
  return null;
}
export async function getOrCreateCart(ctx: CartCtx) {
  const existing = await findCart(ctx);
  if (existing) return { cart: existing, token: ctx.token ?? null, created: false };
  const token = ctx.userId ? null : randomToken(16);
  const cart = await db.cart.create({ data: { userId: ctx.userId ?? null, token }, include: { items: true } });
  return { cart, token, created: true };
}
/** On login: fold the guest cart into the customer's cart (quantities summed, capped at 20). */
export async function mergeGuestCart(userId: string, token: string) {
  const guest = await db.cart.findUnique({ where: { token }, include: { items: true } });
  if (!guest) return;
  const { cart } = await getOrCreateCart({ userId });
  await db.$transaction(async (tx) => {
    for (const it of guest.items) {
      const ex = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId: it.variantId } } });
      if (ex) await tx.cartItem.update({ where: { id: ex.id }, data: { quantity: Math.min(20, ex.quantity + it.quantity) } });
      else await tx.cartItem.create({ data: { cartId: cart.id, variantId: it.variantId, quantity: it.quantity } });
    }
    await tx.cart.delete({ where: { id: guest.id } });
  });
}
export async function addItem(ctx: CartCtx, variantId: string, quantity: number) {
  const { cart, token } = await getOrCreateCart(ctx);
  const ex = cart.items.find((i) => i.variantId === variantId);
  const newQty = Math.min(20, (ex?.quantity ?? 0) + quantity);
  const [line] = await priceLines([{ variantId, quantity: newQty }]);
  if (line.available < newQty) throw new AppError("OUT_OF_STOCK", "Not enough stock", 409, { available: line.available });
  await db.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    create: { cartId: cart.id, variantId, quantity: newQty }, update: { quantity: newQty },
  });
  return { token };
}
export async function updateItem(ctx: CartCtx, itemId: string, patch: { quantity?: number; variantId?: string }) {
  const cart = await findCart(ctx);
  const item = cart?.items.find((i) => i.id === itemId);
  if (!cart || !item) throw notFound("Cart item");
  if (patch.quantity === 0) { await db.cartItem.delete({ where: { id: itemId } }); return; }
  const variantId = patch.variantId ?? item.variantId, quantity = patch.quantity ?? item.quantity;
  const [line] = await priceLines([{ variantId, quantity }]);
  if (line.available < quantity) throw new AppError("OUT_OF_STOCK", "Not enough stock", 409, { available: line.available });
  if (variantId !== item.variantId) {
    const clash = cart.items.find((i) => i.variantId === variantId);
    if (clash) { await db.$transaction([db.cartItem.delete({ where: { id: itemId } }), db.cartItem.update({ where: { id: clash.id }, data: { quantity: Math.min(20, clash.quantity + quantity) } })]); return; }
  }
  await db.cartItem.update({ where: { id: itemId }, data: { variantId, quantity } });
}
export async function removeItem(ctx: CartCtx, itemId: string) {
  const cart = await findCart(ctx);
  if (!cart?.items.some((i) => i.id === itemId)) throw notFound("Cart item");
  await db.cartItem.delete({ where: { id: itemId } });
}
export async function setCoupon(ctx: CartCtx, code: string | null) {
  const cart = await findCart(ctx);
  if (!cart) throw notFound("Cart");
  await db.cart.update({ where: { id: cart.id }, data: { couponCode: code } });
}
/** Full server-side summary: re-prices, re-checks stock and coupon, quotes shipping. */
export async function getCartSummary(ctx: CartCtx, opts: { district?: string; phone?: string } = {}) {
  const cart = await findCart(ctx);
  const warnings: { variantId: string; code: string }[] = [];
  const valid: { variantId: string; quantity: number }[] = [];
  for (const it of cart?.items ?? []) {
    try {
      const [l] = await priceLines([{ variantId: it.variantId, quantity: it.quantity }]);
      if (l.available < it.quantity) warnings.push({ variantId: it.variantId, code: l.available === 0 ? "OUT_OF_STOCK" : "LOW_STOCK" });
      valid.push({ variantId: it.variantId, quantity: it.quantity });
    } catch { warnings.push({ variantId: it.variantId, code: "ITEM_UNAVAILABLE" }); }
  }
  const lines = await priceLines(valid);
  const subtotalMinor = sumLines(lines);
  let discountMinor = 0, couponError: string | null = null;
  if (cart?.couponCode) {
    try { discountMinor = (await validateCouponForCart(cart.couponCode, lines, { userId: ctx.userId, phone: opts.phone })).discountMinor; }
    catch (e) { couponError = e instanceof AppError ? e.code : "COUPON_INVALID"; }
  }
  const shipping = await quoteShipping(opts.district ?? "Dhaka", subtotalMinor - discountMinor);
  return {
    items: (cart?.items ?? []).map((i) => ({ id: i.id, ...lines.find((l) => l.variantId === i.variantId)! })).filter((i) => i.variantId),
    couponCode: cart?.couponCode ?? null, couponError, warnings,
    subtotalMinor, discountMinor, shippingMinor: shipping.chargeMinor, freeShipping: shipping.free, deliveryEstimate: shipping.estimate,
    totalMinor: subtotalMinor - discountMinor + shipping.chargeMinor,
  };
}
