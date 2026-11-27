import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { hashPassword, sha256 } from "@/lib/security/crypto";
import { AppError } from "@/lib/errors";
export const POST = route(async (req: Request) => {
  const d = z.object({ token: z.string().min(20), password: z.string().min(8).max(100).regex(/[A-Za-z]/).regex(/\d/) }).parse(await req.json());
  const u = await db.user.findFirst({ where: { resetTokenHash: sha256(d.token), resetTokenExpires: { gt: new Date() } } });
  if (!u) throw new AppError("INVALID_TOKEN", "This reset link is invalid or has expired", 400);
  // sessionVersion bump invalidates every existing session; token is single-use.
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(d.password), resetTokenHash: null, resetTokenExpires: null, sessionVersion: { increment: 1 } } });
  return ok({ reset: true });
});
