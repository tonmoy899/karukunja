import { cookies } from "next/headers";
import { currentUser } from "./guards";
const COOKIE = "cart_token";
export async function cartCtx() {
  const u = await currentUser();
  const token = (await cookies()).get(COOKIE)?.value ?? null;
  return { userId: u?.id ?? null, token };
}
export async function setCartCookie(token: string | null | undefined) {
  if (!token) return;
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 60 });
}
