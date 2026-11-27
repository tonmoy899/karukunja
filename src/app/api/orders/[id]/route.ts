import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { currentUser } from "@/lib/guards";
import { assertOrderAccess } from "@/services/order";
import { notFound } from "@/lib/errors";
export const GET = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const o = await db.order.findUnique({ where: { id: (await params).id }, include: { items: true, payments: { select: { id: true, method: true, status: true, amountMinor: true, reference: true } } } });
  if (!o) throw notFound("Order");
  const u = await currentUser();
  assertOrderAccess(o, { id: u?.id, staff: u?.role === "ADMIN" || u?.role === "STAFF" }, new URL(req.url).searchParams.get("k"));
  const { internalNotes, ...safe } = o; // internal notes are staff-only
  return ok(u && (u.role === "ADMIN" || u.role === "STAFF") ? o : safe);
});
