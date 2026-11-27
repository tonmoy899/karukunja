import { route, ok } from "@/lib/api";
import { listProducts, saveProduct } from "@/services/catalog";
import { requireStaff, audit } from "@/lib/guards";
import { productInputSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { z } from "zod";
const q = z.object({ q: z.string().max(100).optional(), category: z.string().optional(), min: z.coerce.number().int().optional(), max: z.coerce.number().int().optional(),
  sort: z.enum(["newest", "price_asc", "price_desc", "bestselling"]).optional(), page: z.coerce.number().int().min(1).optional(), pageSize: z.coerce.number().int().min(1).max(48).optional() });
export const GET = route(async (req: Request) => ok(await listProducts(q.parse(Object.fromEntries(new URL(req.url).searchParams)))));
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); const u = await requireStaff();
  const { product } = await saveProduct(productInputSchema.parse(await req.json()));
  await audit(u.id, "PRODUCT_CREATE", "Product", product.id);
  return ok(product, 201);
});
