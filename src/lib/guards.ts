import { auth } from "./auth";
import { db } from "./db";
import { forbidden, unauthorized } from "./errors";
import type { Role } from "@prisma/client";

/** Resolves the signed-in user from the DB on every call, so suspension, role change and
 *  password reset (sessionVersion bump) take effect immediately. */
export async function currentUser() {
  const s = await auth();
  if (!s?.user?.id) return null;
  const u = await db.user.findUnique({ where: { id: s.user.id } });
  if (!u || u.deletedAt || u.status !== "ACTIVE" || u.sessionVersion !== s.user.sv) return null;
  return u;
}
export async function requireUser() { const u = await currentUser(); if (!u) throw unauthorized(); return u; }
export async function requireRole(...roles: Role[]) {
  const u = await requireUser();
  if (!roles.includes(u.role)) throw forbidden();
  return u;
}
export const requireStaff = () => requireRole("ADMIN", "STAFF");
export const requireAdmin = () => requireRole("ADMIN");
export async function audit(userId: string | null, action: string, entity: string, entityId?: string, meta?: object) {
  await db.adminActivityLog.create({ data: { userId, action, entity, entityId, meta } });
}
