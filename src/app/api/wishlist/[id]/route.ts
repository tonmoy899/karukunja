import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireUser } from "@/lib/guards";
import { assertSameOrigin } from "@/lib/security/origin";
// [id] is the productId. Scoped to the caller's own wishlist.
export const DELETE = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req); const u = await requireUser();
  await db.wishlistItem.deleteMany({ where: { productId: (await params).id, wishlist: { userId: u.id } } });
  return ok({ removed: true });
});
