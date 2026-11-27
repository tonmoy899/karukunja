import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireUser } from "@/lib/guards";
export const GET = route(async () => { const u = await requireUser(); return ok(await db.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { items: true, payments: true } })); });
