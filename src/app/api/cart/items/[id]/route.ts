import { route, ok } from "@/lib/api";
import { cartCtx } from "@/lib/cart-ctx";
import { updateItem, removeItem } from "@/services/cart";
import { cartPatchSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
type P = { params: Promise<{ id: string }> };
export const PATCH = route(async (req: Request, { params }: P) => { assertSameOrigin(req); await updateItem(await cartCtx(), (await params).id, cartPatchSchema.parse(await req.json())); return ok({ updated: true }); });
export const DELETE = route(async (req: Request, { params }: P) => { assertSameOrigin(req); await removeItem(await cartCtx(), (await params).id); return ok({ removed: true }); });
