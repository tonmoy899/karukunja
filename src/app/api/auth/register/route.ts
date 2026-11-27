import { db } from "@/lib/db";
import { route, ok, clientIp } from "@/lib/api";
import { registerSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/security/crypto";
import { rateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin";
import { conflict } from "@/lib/errors";
export const POST = route(async (req: Request) => {
  assertSameOrigin(req);
  await rateLimit(`register:${clientIp(req)}`, 5, 3600);
  const d = registerSchema.parse(await req.json());
  if (await db.user.findUnique({ where: { email: d.email } })) throw conflict("An account with this email already exists");
  const u = await db.user.create({ data: { email: d.email, name: d.name, phone: d.phone, passwordHash: await hashPassword(d.password), role: "CUSTOMER" }, select: { id: true } });
  return ok({ id: u.id }, 201); // role is always CUSTOMER; admins are created only via `npm run admin:create`
});
