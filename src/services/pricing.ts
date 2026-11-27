import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";

export type PricedLine = {
  variantId: string; productId: string; slug: string; titleEn: string; titleBn: string; sku: string;
  color: string | null; size: string | null; imageUrl: string | null; quantity: number;
  unitPriceMinor: number; lineTotalMinor: number; available: number; categoryIds: string[];
};
/** Always prices from the database. Client-supplied prices are never trusted. */
export async function priceLines(items: { variantId: string; quantity: number }[]): Promise<PricedLine[]> {
  if (!items.length) return [];
  const variants = await db.productVariant.findMany({
    where: { id: { in: items.map((i) => i.variantId) } },
    include: { inventory: true, product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 }, categories: true } } },
  });
  return items.map((it) => {
    const v = variants.find((x) => x.id === it.variantId);
    if (!v || !v.isActive || v.product.status !== "PUBLISHED" || v.product.deletedAt)
      throw new AppError("ITEM_UNAVAILABLE", "An item in your cart is no longer available", 409, { variantId: it.variantId });
    const unit = v.priceMinor ?? v.product.priceMinor;
    const available = v.inventory ? v.inventory.onHand - v.inventory.reserved : 0;
    return {
      variantId: v.id, productId: v.productId, slug: v.product.slug, titleEn: v.product.titleEn, titleBn: v.product.titleBn,
      sku: v.sku, color: v.color, size: v.size, imageUrl: v.product.images[0]?.url ?? null, quantity: it.quantity,
      unitPriceMinor: unit, lineTotalMinor: unit * it.quantity, available, categoryIds: v.product.categories.map((c) => c.categoryId),
    };
  });
}
export const sumLines = (l: { lineTotalMinor: number }[]) => l.reduce((s, x) => s + x.lineTotalMinor, 0);
