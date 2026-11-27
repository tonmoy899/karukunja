/* Usage: ADMIN_EMAIL=you@x.com ADMIN_PASSWORD='long-password' npm run admin:create
 * Creates (or promotes) the first ADMIN. Credentials come from your shell, never from source code. */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
const db = new PrismaClient();
async function main() {
  const email = process.env.ADMIN_EMAIL?.toLowerCase(), pw = process.env.ADMIN_PASSWORD;
  if (!email || !pw) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD");
  if (pw.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  const passwordHash = await bcrypt.hash(pw, 12);
  await db.user.upsert({ where: { email }, create: { email, name: "Administrator", passwordHash, role: "ADMIN" }, update: { passwordHash, role: "ADMIN", status: "ACTIVE", sessionVersion: { increment: 1 } } });
  console.log(`Admin ready: ${email}`);
}
main().finally(() => db.$disconnect());
