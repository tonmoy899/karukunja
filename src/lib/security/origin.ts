import { AppError } from "../errors";
/** CSRF defence for cookie-authenticated mutations: require same-origin (Auth.js also protects its own routes). */
export function assertSameOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  if (!origin) return; // non-browser clients / same-origin form posts without Origin
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (new URL(origin).host !== host) throw new AppError("CSRF", "Cross-origin request blocked", 403);
}
