import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireUser } from "@/lib/guards";
import { assertSameOrigin } from "@/lib/security/origin";
export const GET = route(async () => {
  const u = await requireUser();
  const w = await db.wishlist.findUnique({ where: { userId: u.id }, include: { items: { include: { product: { include: { images: { take: 1, orderBy: { sortOrder: "asc" } }, variants: { include: { inventory: true } } } } } } } });
  return ok(w?.items ?? []);
});
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); const u = await requireUser();
  const { productId } = z.object({ productId: z.string() }).parse(await req.json());
  const w = await db.wishlist.upsert({ where: { userId: u.id }, create: { userId: u.id }, update: {} });
  await db.wishlistItem.upsert({ where: { wishlistId_productId: { wishlistId: w.id, productId } }, create: { wishlistId: w.id, productId }, update: {} });
  return ok({ saved: true }, 201);
});
