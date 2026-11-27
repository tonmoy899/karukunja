import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [products, cats] = await Promise.all([db.product.findMany({ where: { status: "PUBLISHED", deletedAt: null }, select: { slug: true, updatedAt: true } }), db.category.findMany({ where: { isActive: true, deletedAt: null }, select: { slug: true } })]);
  const both = (p: string, d?: Date) => (["en", "bn"] as const).map((l) => ({ url: `${base}/${l}${p}`, lastModified: d, alternates: { languages: { en: `${base}/en${p}`, bn: `${base}/bn${p}` } } }));
  return [...both(""), ...both("/shop"), ...cats.flatMap((c) => both(`/shop?category=${c.slug}`)), ...products.flatMap((p) => both(`/products/${p.slug}`, p.updatedAt))];
}
