import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireStaff, requireAdmin, audit } from "@/lib/guards";
import { assertSameOrigin } from "@/lib/security/origin";
export const GET = route(async (req: Request) => {
  await requireStaff(); const q = new URL(req.url).searchParams.get("q")?.trim();
  return ok(await db.user.findMany({ where: { role: "CUSTOMER", deletedAt: null, ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {}) },
    orderBy: { createdAt: "desc" }, take: 100, select: { id: true, name: true, email: true, phone: true, status: true, createdAt: true, _count: { select: { orders: true } } } }));
});
export const PATCH = route(async (req: Request) => { // suspend / reactivate (admin only). Suspension also kills sessions.
  assertSameOrigin(req); const a = await requireAdmin();
  const d = z.object({ userId: z.string(), status: z.enum(["ACTIVE", "SUSPENDED"]) }).parse(await req.json());
  await db.user.update({ where: { id: d.userId }, data: { status: d.status, sessionVersion: { increment: 1 } } });
  await audit(a.id, "CUSTOMER_" + d.status, "User", d.userId); return ok({ updated: true });
});
