import { route, ok } from "@/lib/api";
import { getProductBySlug, saveProduct, archiveProduct } from "@/services/catalog";
import { requireStaff, audit } from "@/lib/guards";
import { productInputSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { deleteImages } from "@/lib/storage";
type P = { params: Promise<{ slug: string }> };
// GET uses the slug; PATCH/DELETE use the product id in the same path segment (Next.js forbids two dynamic names at one level).
export const GET = route(async (_r: Request, { params }: P) => ok(await getProductBySlug((await params).slug)));
export const PATCH = route(async (req: Request, { params }: P) => {
  assertSameOrigin(req); const u = await requireStaff();
  const { product, removedPublicIds } = await saveProduct(productInputSchema.parse(await req.json()), (await params).slug);
  await deleteImages(removedPublicIds); // only after the DB commit succeeded
  await audit(u.id, "PRODUCT_UPDATE", "Product", product.id);
  return ok(product);
});
export const DELETE = route(async (req: Request, { params }: P) => {
  assertSameOrigin(req); const u = await requireStaff(); const id = (await params).slug;
  await archiveProduct(id); await audit(u.id, "PRODUCT_ARCHIVE", "Product", id); // soft delete keeps order history intact
  return ok({ archived: true });
});
