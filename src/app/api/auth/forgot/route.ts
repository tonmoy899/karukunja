import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok, clientIp } from "@/lib/api";
import { randomToken, sha256 } from "@/lib/security/crypto";
import { rateLimit } from "@/lib/security/rate-limit";
import { enqueue } from "@/services/notification";
export const POST = route(async (req: Request) => {
  await rateLimit(`forgot:${clientIp(req)}`, 5, 3600);
  const { email } = z.object({ email: z.string().email().toLowerCase() }).parse(await req.json());
  const u = await db.user.findUnique({ where: { email } });
  if (u && u.status === "ACTIVE") {
    const token = randomToken();
    await db.user.update({ where: { id: u.id }, data: { resetTokenHash: sha256(token), resetTokenExpires: new Date(Date.now() + 3600_000) } });
    await enqueue(db, "PASSWORD_RESET", { email, locale: u.locale, resetUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/${u.locale}/reset-password?token=${token}` });
  }
  return ok({ sent: true }); // identical response whether or not the account exists (no user enumeration)
});
