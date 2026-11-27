import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { listCategories } from "@/services/catalog";
import { ProductForm } from "@/components/admin/ProductForm";
export const dynamic = "force-dynamic";
export default async function Edit({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params; setRequestLocale(locale);
  const p = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, variants: { where: { isActive: true }, include: { inventory: true } }, categories: true } }); if (!p || p.deletedAt) notFound();
  const cats = await listCategories(true); const t = (m: number | null) => m == null ? "" : (m / 100).toFixed(2);
  return <div><h1 className="mb-6 text-4xl">Edit product</h1><ProductForm categories={cats.map((c) => ({ id: c.id, name: c.nameEn }))} initial={{ id: p.id, slug: p.slug, sku: p.sku, titleEn: p.titleEn, titleBn: p.titleBn, descriptionEn: p.descriptionEn, descriptionBn: p.descriptionBn, materials: p.materials ?? "", dimensions: p.dimensions ?? "", careInstructions: p.careInstructions ?? "", priceTaka: t(p.priceMinor), compareTaka: t(p.compareAtMinor), status: p.status, isFeatured: p.isFeatured, categoryIds: p.categories.map((c) => c.categoryId), images: p.images.map((i) => ({ url: i.url, publicId: i.publicId ?? undefined })), primary: Math.max(0, p.images.findIndex((i) => i.isPrimary)), variants: p.variants.map((v) => ({ id: v.id, sku: v.sku, color: v.color ?? "", size: v.size ?? "", onHand: v.inventory?.onHand ?? 0, priceTaka: t(v.priceMinor) })) }} /></div>;
}
