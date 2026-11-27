import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireStaff, audit } from "@/lib/guards";
import { couponInputSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
export const GET = route(async () => { await requireStaff(); return ok(await db.coupon.findMany({ orderBy: { createdAt: "desc" } })); });
export const POST = route(async (req: Request) => { assertSameOrigin(req); const u = await requireStaff(); const c = await db.coupon.create({ data: couponInputSchema.parse(await req.json()) }); await audit(u.id, "COUPON_CREATE", "Coupon", c.id); return ok(c, 201); });
