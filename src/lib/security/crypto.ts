import { randomBytes, createHash, createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const verifyPassword = (p: string, h: string) => bcrypt.compare(p, h);
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("hex");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const secret = () => { const s = process.env.AUTH_SECRET; if (!s) throw new Error("AUTH_SECRET missing"); return s; };
export const hmac = (data: string) => createHmac("sha256", secret()).update(data).digest("hex");
export function safeEqual(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
