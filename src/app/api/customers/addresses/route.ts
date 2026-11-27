import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireUser } from "@/lib/guards";
import { phoneBD } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
export const GET = route(async () => { const u = await requireUser(); return ok(await db.address.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } })); });
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); const u = await requireUser();
  const d = z.object({ fullName: z.string().min(2), phone: phoneBD, district: z.string().min(2), area: z.string().min(2), line1: z.string().min(5), isDefault: z.boolean().default(false) }).parse(await req.json());
  if (d.isDefault) await db.address.updateMany({ where: { userId: u.id }, data: { isDefault: false } });
  return ok(await db.address.create({ data: { ...d, userId: u.id } }), 201);
});
