import { setRequestLocale } from "next-intl/server";
import { listCategories } from "@/services/catalog";
import { ProductForm } from "@/components/admin/ProductForm";
export default async function New({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale); const cats = await listCategories(true);
  return <div><h1 className="mb-6 text-4xl">New product</h1><ProductForm categories={cats.map((c) => ({ id: c.id, name: c.nameEn }))} initial={{ slug: "", sku: "", titleEn: "", titleBn: "", descriptionEn: "", descriptionBn: "", materials: "", dimensions: "", careInstructions: "", priceTaka: "", compareTaka: "", status: "DRAFT", isFeatured: false, categoryIds: [], images: [], primary: 0, variants: [{ sku: "", color: "", size: "", onHand: 0, priceTaka: "" }] }} /></div>;
}
