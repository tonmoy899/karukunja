import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireUser, currentUser } from "@/lib/guards";
import { stripTags } from "@/lib/security/sanitize";
import { assertSameOrigin } from "@/lib/security/origin";
import { AppError } from "@/lib/errors";
export const GET = route(async (req: Request) => {
  const sp = new URL(req.url).searchParams; const pid = sp.get("productId");
  const u = await currentUser(); const staff = u?.role === "ADMIN" || u?.role === "STAFF";
  const status = staff && sp.get("status") ? (sp.get("status") as "PENDING" | "APPROVED" | "REJECTED") : "APPROVED";
  return ok(await db.review.findMany({ where: { status, ...(pid ? { productId: pid } : {}) }, orderBy: { createdAt: "desc" }, take: 50 }));
});
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); const u = await requireUser();
  const d = z.object({ productId: z.string(), rating: z.number().int().min(1).max(5), body: z.string().min(5).max(1500) }).parse(await req.json());
  const bought = await db.orderItem.findFirst({ where: { productId: d.productId, order: { userId: u.id, status: "DELIVERED" } } });
  if (!bought) throw new AppError("NOT_PURCHASED", "Only customers who received this product can review it", 403);
  return ok(await db.review.create({ data: { productId: d.productId, userId: u.id, authorName: u.name ?? "Customer", rating: d.rating, body: stripTags(d.body), status: "PENDING" } }), 201); // moderated
});
