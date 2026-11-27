import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError, notFound } from "@/lib/errors";
import type { z } from "zod";
import type { productInputSchema, categoryInputSchema } from "@/lib/validation/schemas";

export type ProductQuery = { q?: string; category?: string; min?: number; max?: number; sort?: "newest" | "price_asc" | "price_desc" | "bestselling"; page?: number; pageSize?: number };
const cardInclude = { images: { orderBy: { sortOrder: "asc" as const }, take: 2 }, variants: { include: { inventory: true } }, categories: { include: { category: true } } };

export async function bestSellerIds(limit = 8): Promise<string[]> {
  const rows = await db.$queryRaw<{ productId: string }[]>`
    SELECT oi."productId" FROM "OrderItem" oi JOIN "Order" o ON o.id = oi."orderId"
    WHERE o.status <> 'CANCELLED' GROUP BY oi."productId" ORDER BY SUM(oi.quantity) DESC LIMIT ${limit}`;
  return rows.map((r) => r.productId);
}
export async function listProducts(q: ProductQuery) {
  const page = Math.max(1, q.page ?? 1), pageSize = Math.min(48, q.pageSize ?? 12);
  const where: Prisma.ProductWhereInput = { status: "PUBLISHED", deletedAt: null };
  const and: Prisma.ProductWhereInput[] = [];
  if (q.q) {
    const t = q.q.trim();
    and.push({ OR: [
      { titleEn: { contains: t, mode: "insensitive" } }, { titleBn: { contains: t, mode: "insensitive" } }, { sku: { contains: t, mode: "insensitive" } },
      { variants: { some: { sku: { contains: t, mode: "insensitive" } } } },
      { categories: { some: { category: { OR: [{ nameEn: { contains: t, mode: "insensitive" } }, { nameBn: { contains: t, mode: "insensitive" } }] } } } },
    ] });
  }
  if (q.category) and.push({ categories: { some: { category: { slug: q.category } } } });
  if (q.min != null || q.max != null) and.push({ priceMinor: { gte: q.min ?? 0, lte: q.max ?? Number.MAX_SAFE_INTEGER } });
  where.AND = and;
  let orderBy: Prisma.ProductOrderByWithRelationInput = { publishedAt: "desc" };
  if (q.sort === "price_asc") orderBy = { priceMinor: "asc" };
  if (q.sort === "price_desc") orderBy = { priceMinor: "desc" };
  if (q.sort === "bestselling") {
    const ids = await bestSellerIds(200);
    where.AND = [...and, { id: { in: ids } }];
  }
  const [total, items] = await db.$transaction([
    db.product.count({ where }), db.product.findMany({ where, orderBy, skip: (page - 1) * pageSize, take: pageSize, include: cardInclude }),
  ]);
  return { items, total, page, pageSize, pages: Math.max(1, Math.ceil(total / pageSize)) };
}
export async function suggest(term: string) {
  if (term.trim().length < 2) return [];
  return db.product.findMany({ where: { status: "PUBLISHED", deletedAt: null, OR: [{ titleEn: { contains: term, mode: "insensitive" } }, { titleBn: { contains: term, mode: "insensitive" } }, { sku: { contains: term, mode: "insensitive" } }] },
    select: { slug: true, titleEn: true, titleBn: true }, take: 6 });
}
export async function getProductBySlug(slug: string) {
  const p = await db.product.findFirst({ where: { slug, status: "PUBLISHED", deletedAt: null }, include: {
    images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, include: { inventory: true } },
    categories: { include: { category: true } }, reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 20 } } });
  if (!p) throw notFound("Product");
  return p;
}
export const relatedProducts = (productId: string, categoryIds: string[]) =>
  db.product.findMany({ where: { id: { not: productId }, status: "PUBLISHED", deletedAt: null, categories: { some: { categoryId: { in: categoryIds } } } }, take: 4, include: cardInclude });
export const newArrivals = (n = 8) => db.product.findMany({ where: { status: "PUBLISHED", deletedAt: null }, orderBy: { publishedAt: "desc" }, take: n, include: cardInclude });
export const featured = (n = 8) => db.product.findMany({ where: { status: "PUBLISHED", deletedAt: null, isFeatured: true }, take: n, include: cardInclude });
export async function bestSellers(n = 8) {
  const ids = await bestSellerIds(n);
  const rows = await db.product.findMany({ where: { id: { in: ids }, status: "PUBLISHED", deletedAt: null }, include: cardInclude });
  return ids.map((id) => rows.find((r) => r.id === id)).filter(Boolean) as typeof rows;
}
export const listCategories = (includeInactive = false) =>
  db.category.findMany({ where: { deletedAt: null, ...(includeInactive ? {} : { isActive: true }) }, orderBy: { sortOrder: "asc" } });

type ProductInput = z.infer<typeof productInputSchema>;
/** Create/update with images, variants and inventory in one transaction. Returns removed image publicIds for storage cleanup. */
export async function saveProduct(input: ProductInput, id?: string) {
  const removedPublicIds: string[] = [];
  const product = await db.$transaction(async (tx) => {
    const data = {
      slug: input.slug, sku: input.sku, titleEn: input.titleEn, titleBn: input.titleBn, descriptionEn: input.descriptionEn, descriptionBn: input.descriptionBn,
      materials: input.materials, careInstructions: input.careInstructions, dimensions: input.dimensions, priceMinor: input.priceMinor,
      compareAtMinor: input.compareAtMinor ?? null, status: input.status, isFeatured: input.isFeatured,
    };
    const existing = id ? await tx.product.findUnique({ where: { id }, include: { images: true } }) : null;
    if (id && !existing) throw notFound("Product");
    const publishedAt = input.status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null;
    const p = id ? await tx.product.update({ where: { id }, data: { ...data, publishedAt } }) : await tx.product.create({ data: { ...data, publishedAt } });
    await tx.productCategory.deleteMany({ where: { productId: p.id } });
    await tx.productCategory.createMany({ data: input.categoryIds.map((categoryId) => ({ productId: p.id, categoryId })) });
    // images: replace set, keep order, flag primary
    for (const old of existing?.images ?? []) if (old.publicId && !input.images.some((i) => i.publicId === old.publicId)) removedPublicIds.push(old.publicId);
    await tx.productImage.deleteMany({ where: { productId: p.id } });
    await tx.productImage.createMany({ data: input.images.map((im, i) => ({ productId: p.id, url: im.url, publicId: im.publicId, altEn: im.altEn, altBn: im.altBn, sortOrder: i, isPrimary: i === input.primaryImageIndex })) });
    // variants: upsert by id, deactivate removed ones (order history references them)
    const keep: string[] = [];
    for (const v of input.variants) {
      const vd = { sku: v.sku, color: v.color ?? null, size: v.size ?? null, priceMinor: v.priceMinor ?? null, isActive: true };
      const row = v.id ? await tx.productVariant.update({ where: { id: v.id }, data: vd }) : await tx.productVariant.create({ data: { ...vd, productId: p.id } });
      keep.push(row.id);
      const inv = await tx.inventory.findUnique({ where: { variantId: row.id } });
      if (!inv) await tx.inventory.create({ data: { variantId: row.id, onHand: v.onHand, lowStockAt: v.lowStockAt } });
      else {
        if (v.onHand < inv.reserved) throw new AppError("STOCK_BELOW_RESERVED", `Stock for ${v.sku} cannot go below reserved quantity (${inv.reserved})`, 409);
        await tx.inventory.update({ where: { id: inv.id }, data: { onHand: v.onHand, lowStockAt: v.lowStockAt } });
      }
    }
    await tx.productVariant.updateMany({ where: { productId: p.id, id: { notIn: keep } }, data: { isActive: false } });
    return p;
  });
  return { product, removedPublicIds };
}
export const archiveProduct = (id: string) => db.product.update({ where: { id }, data: { status: "ARCHIVED", deletedAt: new Date() } });

type CategoryInput = z.infer<typeof categoryInputSchema>;
export const saveCategory = (input: CategoryInput, id?: string) =>
  id ? db.category.update({ where: { id }, data: input }) : db.category.create({ data: input });
export const deleteCategory = (id: string) => db.category.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
