import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
// Locale routing only. Authorization is enforced on the server (layouts + API guards), because Prisma cannot run on the edge.
export default createMiddleware(routing);
export const config = { matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"] };
