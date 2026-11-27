import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { percentOf } from "@/lib/money";
import type { Coupon } from "@prisma/client";

export type CouponCheckInput = {
  coupon: Coupon; subtotalMinor: number; eligibleSubtotalMinor: number; now: Date;
  usedByCustomer: number;
};
/** Pure rule evaluation. Throws AppError with a stable code the UI can localize. */
export function evaluateCoupon(i: CouponCheckInput): number {
  const c = i.coupon;
  if (!c.isActive) throw new AppError("COUPON_INACTIVE", "Coupon is not active");
  if (c.startsAt && i.now < c.startsAt) throw new AppError("COUPON_NOT_STARTED", "Coupon is not valid yet");
  if (c.expiresAt && i.now > c.expiresAt) throw new AppError("COUPON_EXPIRED", "Coupon has expired");
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) throw new AppError("COUPON_EXHAUSTED", "Coupon usage limit reached");
  if (c.perCustomerLimit != null && i.usedByCustomer >= c.perCustomerLimit) throw new AppError("COUPON_CUSTOMER_LIMIT", "You have already used this coupon");
  if (i.subtotalMinor < c.minOrderMinor) throw new AppError("COUPON_MIN_ORDER", "Order total is below the coupon minimum", 400, { minOrderMinor: c.minOrderMinor });
  if (i.eligibleSubtotalMinor <= 0) throw new AppError("COUPON_NOT_APPLICABLE", "Coupon does not apply to these items");
  let d = c.type === "FIXED" ? c.value : percentOf(i.eligibleSubtotalMinor, c.value);
  if (c.maxDiscountMinor != null) d = Math.min(d, c.maxDiscountMinor);
  return Math.min(d, i.eligibleSubtotalMinor);
}

export type LineForCoupon = { lineTotalMinor: number; categoryIds: string[] };
export async function validateCouponForCart(code: string, lines: LineForCoupon[], customer: { userId?: string | null; phone?: string }) {
  const coupon = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon) throw new AppError("COUPON_INVALID", "Coupon code not found", 404);
  const subtotal = lines.reduce((s, l) => s + l.lineTotalMinor, 0);
  const eligible = coupon.categoryIds.length
    ? lines.filter((l) => l.categoryIds.some((c) => coupon.categoryIds.includes(c))).reduce((s, l) => s + l.lineTotalMinor, 0)
    : subtotal;
  const used = customer.userId
    ? await db.order.count({ where: { couponId: coupon.id, userId: customer.userId, status: { not: "CANCELLED" } } })
    : customer.phone ? await db.order.count({ where: { couponId: coupon.id, phone: customer.phone, status: { not: "CANCELLED" } } }) : 0;
  const discountMinor = evaluateCoupon({ coupon, subtotalMinor: subtotal, eligibleSubtotalMinor: eligible, now: new Date(), usedByCustomer: used });
  return { coupon, discountMinor };
}
