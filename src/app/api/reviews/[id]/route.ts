import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireStaff, audit } from "@/lib/guards";
import { assertSameOrigin } from "@/lib/security/origin";
export const PATCH = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req); const u = await requireStaff(); const id = (await params).id;
  const { status } = z.object({ status: z.enum(["APPROVED", "REJECTED", "PENDING"]) }).parse(await req.json());
  await audit(u.id, "REVIEW_" + status, "Review", id); return ok(await db.review.update({ where: { id }, data: { status } }));
});
