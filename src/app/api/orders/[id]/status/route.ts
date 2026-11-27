import { route, ok } from "@/lib/api";
import { requireStaff } from "@/lib/guards";
import { changeOrderStatus } from "@/services/order";
import { orderStatusSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
export const PATCH = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  assertSameOrigin(req); const u = await requireStaff();
  const d = orderStatusSchema.parse(await req.json());
  return ok(await changeOrderStatus((await params).id, d.status, u.id, { cancelReason: d.cancelReason, internalNote: d.internalNote }));
});
