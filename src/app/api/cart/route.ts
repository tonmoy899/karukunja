import { route, ok } from "@/lib/api";
import { cartCtx } from "@/lib/cart-ctx";
import { getCartSummary } from "@/services/cart";
export const GET = route(async (req: Request) => {
  const sp = new URL(req.url).searchParams;
  return ok(await getCartSummary(await cartCtx(), { district: sp.get("district") ?? undefined, phone: sp.get("phone") ?? undefined }));
});
