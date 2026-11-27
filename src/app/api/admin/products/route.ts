import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireStaff } from "@/lib/guards";
export const GET = route(async (req: Request) => {
  await requireStaff(); const q = new URL(req.url).searchParams.get("q")?.trim();
  return ok(await db.product.findMany({ where: { deletedAt: null, ...(q ? { OR: [{ titleEn: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}) },
    orderBy: { updatedAt: "desc" }, take: 100, include: { images: { take: 1, orderBy: { sortOrder: "asc" } }, variants: { include: { inventory: true } }, categories: true } }));
});
