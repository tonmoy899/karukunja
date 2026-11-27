import { route, ok } from "@/lib/api";
import { requireUser } from "@/lib/guards";
import { customerCancel } from "@/services/order";
import { assertSameOrigin } from "@/lib/security/origin";
export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => { assertSameOrigin(req); const u = await requireUser(); return ok(await customerCancel((await params).id, u.id)); });
