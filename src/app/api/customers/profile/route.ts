import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireUser } from "@/lib/guards";
import { phoneBD } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
const pick = (u: { id: string; name: string | null; email: string; phone: string | null; locale: string; role: string }) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, locale: u.locale, role: u.role });
export const GET = route(async () => ok(pick(await requireUser())));
export const PATCH = route(async (req: Request) => {
  assertSameOrigin(req); const u = await requireUser();
  const d = z.object({ name: z.string().min(2).max(80).optional(), phone: phoneBD.optional(), locale: z.enum(["en", "bn"]).optional() }).strict().parse(await req.json());
  return ok(pick(await db.user.update({ where: { id: u.id }, data: d }))); // .strict(): role/status can never be mass-assigned
});
