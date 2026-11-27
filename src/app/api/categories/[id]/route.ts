import { route, ok } from "@/lib/api";
import { saveCategory, deleteCategory } from "@/services/catalog";
import { requireStaff, audit } from "@/lib/guards";
import { categoryInputSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
type P = { params: Promise<{ id: string }> };
export const PATCH = route(async (req: Request, { params }: P) => { assertSameOrigin(req); const u = await requireStaff(); const id = (await params).id; const c = await saveCategory(categoryInputSchema.parse(await req.json()), id); await audit(u.id, "CATEGORY_UPDATE", "Category", id); return ok(c); });
export const DELETE = route(async (req: Request, { params }: P) => { assertSameOrigin(req); const u = await requireStaff(); const id = (await params).id; await deleteCategory(id); await audit(u.id, "CATEGORY_DELETE", "Category", id); return ok({ deleted: true }); });
