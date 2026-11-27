import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { z } from "zod";
import { db } from "./db";
import { verifyPassword } from "./security/crypto";
import { rateLimit } from "./security/rate-limit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 14 }, // Credentials provider requires JWT sessions in Auth.js
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const p = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(raw);
        if (!p.success) return null;
        const email = p.data.email.toLowerCase();
        await rateLimit(`login:${email}`, 10, 900);
        const u = await db.user.findUnique({ where: { email } });
        if (!u?.passwordHash || u.deletedAt || u.status !== "ACTIVE") return null;
        if (!(await verifyPassword(p.data.password, u.passwordHash))) return null;
        return { id: u.id, email: u.email, name: u.name, role: u.role, sv: u.sessionVersion } as never;
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) { const u = user as { id: string; role: string; sv: number }; token.id = u.id; token.role = u.role; token.sv = u.sv; }
      return token;
    },
    session({ session, token }) {
      session.user.id = token.id as string; session.user.role = token.role as never; session.user.sv = token.sv as number;
      return session;
    },
  },
});
