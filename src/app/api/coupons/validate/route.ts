import { z } from "zod";
import { route, ok } from "@/lib/api";
import { cartCtx } from "@/lib/cart-ctx";
import { findCart } from "@/services/cart";
import { priceLines } from "@/services/pricing";
import { validateCouponForCart } from "@/services/coupon";
import { rateLimit } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/api";
export const POST = route(async (req: Request) => {
  await rateLimit(`coupon:${clientIp(req)}`, 20, 600);
  const { code } = z.object({ code: z.string().min(1).max(40) }).parse(await req.json());
  const ctx = await cartCtx(); const cart = await findCart(ctx);
  const lines = await priceLines((cart?.items ?? []).map((i) => ({ variantId: i.variantId, quantity: i.quantity })));
  const r = await validateCouponForCart(code, lines, { userId: ctx.userId });
  return ok({ code: r.coupon.code, discountMinor: r.discountMinor });
});
