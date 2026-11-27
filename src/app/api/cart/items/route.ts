import { route, ok } from "@/lib/api";
import { cartCtx, setCartCookie } from "@/lib/cart-ctx";
import { addItem } from "@/services/cart";
import { cartAddSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  const d = cartAddSchema.parse(await req.json());
  const { token } = await addItem(await cartCtx(), d.variantId, d.quantity);
  await setCartCookie(token);
  return ok({ added: true }, 201);
});
