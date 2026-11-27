import { route, ok } from "@/lib/api";
import { listCategories, saveCategory } from "@/services/catalog";
import { requireStaff, audit } from "@/lib/guards";
import { categoryInputSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
export const GET = route(async () => ok(await listCategories()));
export const POST = route(async (req: Request) => { assertSameOrigin(req); const u = await requireStaff(); const c = await saveCategory(categoryInputSchema.parse(await req.json())); await audit(u.id, "CATEGORY_CREATE", "Category", c.id); return ok(c, 201); });
