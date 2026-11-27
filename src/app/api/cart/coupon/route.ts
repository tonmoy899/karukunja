import { z } from "zod";
import { route, ok } from "@/lib/api";
import { cartCtx } from "@/lib/cart-ctx";
import { getCartSummary, setCoupon } from "@/services/cart";
import { assertSameOrigin } from "@/lib/security/origin";
import { rateLimit } from "@/lib/security/rate-limit";
import { clientIp } from "@/lib/api";
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); await rateLimit(`coupon:${clientIp(req)}`, 20, 600);
  const { code } = z.object({ code: z.string().trim().toUpperCase().max(40).nullable() }).parse(await req.json());
  const ctx = await cartCtx(); await setCoupon(ctx, code);
  const s = await getCartSummary(ctx);
  if (s.couponError) { await setCoupon(ctx, null); return ok({ ...s, couponCode: null }); }
  return ok(s);
});
