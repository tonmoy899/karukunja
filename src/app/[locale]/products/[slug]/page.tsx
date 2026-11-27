import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getProductBySlug, relatedProducts } from "@/services/catalog";
import { formatMoney } from "@/lib/money";
import { optimizedUrl } from "@/lib/storage";
import { jsonLd } from "@/lib/security/sanitize";
import { ProductCard } from "@/components/ProductCard";
import { BuyBox } from "@/components/BuyBox";
import { Link } from "@/i18n/routing";
import { AppError } from "@/lib/errors";
export const revalidate = 30;
type Props = { params: Promise<{ locale: string; slug: string }> };
const load = (slug: string) => getProductBySlug(slug).catch((e) => { if (e instanceof AppError) notFound(); throw e; });
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params; const p = await load(slug); const bn = locale === "bn";
  const title = bn ? p.titleBn : p.titleEn;
  return { title, description: (bn ? p.descriptionBn : p.descriptionEn).slice(0, 160), alternates: { canonical: `/${locale}/products/${slug}`, languages: { en: `/en/products/${slug}`, bn: `/bn/products/${slug}` } }, openGraph: { title, images: p.images[0] ? [p.images[0].url] : [] } };
}
export default async function ProductPage({ params }: Props) {
  const { locale, slug } = await params; setRequestLocale(locale);
  const p = await load(slug); const t = await getTranslations("product"); const bn = locale === "bn";
  const related = await relatedProducts(p.id, p.categories.map((c) => c.categoryId));
  const avg = p.reviews.length ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length : null;
  const variants = p.variants.map((v) => ({ id: v.id, color: v.color, size: v.size, priceMinor: v.priceMinor ?? p.priceMinor, available: v.inventory ? v.inventory.onHand - v.inventory.reserved : 0 }));
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "Product", name: p.titleEn, sku: p.sku, image: p.images.map((i) => i.url),
      description: p.descriptionEn, ...(avg ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: p.reviews.length } } : {}),
      offers: { "@type": "Offer", priceCurrency: "BDT", price: (p.priceMinor / 100).toFixed(2), availability: variants.some((v) => v.available > 0) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" } }) }} />
    <nav aria-label="Breadcrumb" className="mb-6 text-sm"><Link href="/">Home</Link> / <Link href="/shop">{(bn ? "শপ" : "Shop")}</Link>{p.categories[0] && <> / <Link href={`/shop?category=${p.categories[0].category.slug}` as never}>{bn ? p.categories[0].category.nameBn : p.categories[0].category.nameEn}</Link></>}</nav>
    <div className="grid gap-10 md:grid-cols-2">
      <div className="grid gap-3">{p.images.map((im, i) => (<div key={im.id} className="relative aspect-square overflow-hidden rounded-2xl bg-stone"><Image src={optimizedUrl(im.url, 1000)} alt={(bn ? im.altBn : im.altEn) ?? (bn ? p.titleBn : p.titleEn)} fill priority={i === 0} sizes="(max-width:768px) 100vw, 50vw" className="object-cover transition-transform hover:scale-110" /></div>))}</div>
      <div><h1 className="text-4xl">{bn ? p.titleBn : p.titleEn}</h1><p className="mt-1 text-sm opacity-60">SKU {p.sku}</p>
        <p className="mt-4 text-2xl">{formatMoney(p.priceMinor, locale)}{p.compareAtMinor && p.compareAtMinor > p.priceMinor && <s className="ml-3 text-base opacity-50">{formatMoney(p.compareAtMinor, locale)}</s>}</p>
        <BuyBox productId={p.id} variants={variants} locale={locale} labels={{ add: t("addToCart"), buy: t("buyNow"), color: t("color"), size: t("size"), qty: t("qty"), inStock: t("inStock"), out: t("outOfStock"), low: t("lowStock", { n: "{n}" }), added: t("added"), save: t("save") }} />
        <div className="mt-8 space-y-4 text-sm"><p>{bn ? p.descriptionBn : p.descriptionEn}</p>
          {p.materials && <p><b>{t("materials")}:</b> {p.materials}</p>}{p.dimensions && <p><b>{t("dimensions")}:</b> {p.dimensions}</p>}{p.careInstructions && <p><b>{t("care")}:</b> {p.careInstructions}</p>}</div></div></div>
    <section className="mt-16"><h2 className="text-2xl">{t("reviews")}</h2>{p.reviews.length === 0 ? <p className="mt-3 text-sm">{t("noReviews")}</p> : <ul className="mt-4 space-y-4">{p.reviews.map((r) => <li key={r.id}><b>{"★".repeat(r.rating)}</b> {r.authorName}<p className="text-sm">{r.body}</p></li>)}</ul>}</section>
    {related.length > 0 && <section className="mt-16"><h2 className="text-2xl">{t("related")}</h2><div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} locale={locale} soldOut={t("outOfStock")} />)}</div></section>}
  </>);
}
