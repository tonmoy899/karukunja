/* Seeds categories, settings, sample products and a coupon. Safe to re-run. Contains NO admin credentials. */
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const cats = [
  ["vases-planters", "Vases & Planters", "ফুলদানি ও প্ল্যান্টার"], ["table-decor", "Table Decor", "টেবিল সাজসজ্জা"], ["lighting", "Lighting", "আলোকসজ্জা"],
  ["wall-decor", "Wall Decor", "দেয়াল সাজসজ্জা"], ["mirrors", "Mirrors", "আয়না"], ["cushions-throws", "Cushions & Throws", "কুশন ও থ্রো"],
  ["clocks", "Clocks", "ঘড়ি"], ["handmade-crafts", "Handmade Crafts", "হস্তশিল্প"],
] as const;
const sample = [
  { slug: "terracotta-bud-vase", sku: "VP-001", en: "Hand-thrown Bud Vase", bn: "হাতে গড়া ফুলদানি", cat: "vases-planters", price: 189000, color: ["Ivory", "Slate"] },
  { slug: "brass-table-lamp", sku: "LT-001", en: "Brushed Brass Table Lamp", bn: "ব্রাশড ব্রাস টেবিল ল্যাম্প", cat: "lighting", price: 549000, color: ["Brass"] },
  { slug: "arched-wall-mirror", sku: "MR-001", en: "Arched Wall Mirror", bn: "আর্চ আকৃতির দেয়াল আয়না", cat: "mirrors", price: 890000, color: ["Black", "Walnut"] },
];
async function main() {
  await db.storeSettings.upsert({ where: { id: 1 }, create: { brandName: "Maison Décor (placeholder)", enabledPayments: ["COD"] }, update: {} });
  await db.shippingSettings.upsert({ where: { id: 1 }, create: { freeThresholdMinor: 1500000 }, update: {} });
  for (const [i, [slug, nameEn, nameBn]] of cats.entries())
    await db.category.upsert({ where: { slug }, create: { slug, nameEn, nameBn, sortOrder: i }, update: {} });
  for (const s of sample) {
    const cat = await db.category.findUniqueOrThrow({ where: { slug: s.cat } });
    if (await db.product.findUnique({ where: { slug: s.slug } })) continue;
    await db.product.create({ data: {
      slug: s.slug, sku: s.sku, titleEn: s.en, titleBn: s.bn, descriptionEn: "Sample product. Replace from the admin dashboard.", descriptionBn: "নমুনা পণ্য। অ্যাডমিন ড্যাশবোর্ড থেকে পরিবর্তন করুন।",
      priceMinor: s.price, status: "PUBLISHED", publishedAt: new Date(), isFeatured: true, categories: { create: { categoryId: cat.id } },
      variants: { create: s.color.map((c, i) => ({ sku: `${s.sku}-${i + 1}`, color: c, inventory: { create: { onHand: 10 } } })) },
    } });
  }
  await db.coupon.upsert({ where: { code: "WELCOME10" }, create: { code: "WELCOME10", type: "PERCENT", value: 10, minOrderMinor: 100000, maxDiscountMinor: 50000, perCustomerLimit: 1 }, update: {} });
  await db.homepageSection.upsert({ where: { key: "announcement" }, create: { key: "announcement", titleEn: "Free delivery on orders over ৳15,000", titleBn: "১৫,০০০ টাকার বেশি অর্ডারে ডেলিভারি ফ্রি" }, update: {} });
  await db.homepageSection.upsert({ where: { key: "hero" }, create: { key: "hero", titleEn: "Rooms with a point of view", titleBn: "ঘরের জন্য নিজস্ব ছোঁয়া", bodyEn: "Considered pieces for Bangladeshi homes.", bodyBn: "বাংলাদেশি ঘরের জন্য বাছাই করা সংগ্রহ।" }, update: {} });
  await db.homepageSection.upsert({ where: { key: "brand_story" }, create: { key: "brand_story", titleEn: "Made slowly, kept for years", titleBn: "ধীরে তৈরি, বছরের পর বছর রাখার মতো", bodyEn: "Edit this story in Admin → Content.", bodyBn: "অ্যাডমিন → কনটেন্ট থেকে এটি সম্পাদনা করুন।" }, update: {} });
}
main().finally(() => db.$disconnect());
