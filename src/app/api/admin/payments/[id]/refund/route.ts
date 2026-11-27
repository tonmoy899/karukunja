import { route, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/guards";
import { markRefunded } from "@/services/order";
import { assertSameOrigin } from "@/lib/security/origin";
// Records that a refund was completed manually in the gateway dashboard. It does NOT move money.
export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => { assertSameOrigin(req); const u = await requireAdmin(); await markRefunded((await params).id, u.id); return ok({ refunded: true }); });
