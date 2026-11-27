import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireStaff, audit } from "@/lib/guards";
import { couponInputSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
export const PATCH = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req); const u = await requireStaff(); const id = (await params).id;
  const c = await db.coupon.update({ where: { id }, data: couponInputSchema.innerType().partial().parse(await req.json()) });
  await audit(u.id, "COUPON_UPDATE", "Coupon", id); return ok(c);
});
