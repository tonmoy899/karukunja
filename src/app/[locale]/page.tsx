import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/routing";
import { db } from "@/lib/db";
import { featured, newArrivals, bestSellers, listCategories } from "@/services/catalog";
import { ProductCard } from "@/components/ProductCard";
import { jsonLd } from "@/lib/security/sanitize";
export const revalidate = 60;
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const t = await getTranslations("home"); const sp = await getTranslations("product");
  const [hero, story, banners, cats, feat, fresh, best, reviews, articles, store] = await Promise.all([
    db.homepageSection.findUnique({ where: { key: "hero" } }), db.homepageSection.findUnique({ where: { key: "brand_story" } }),
    db.banner.findMany({ where: { placement: "hero", isActive: true }, orderBy: { sortOrder: "asc" }, take: 1 }),
    listCategories(), featured(4), newArrivals(4), bestSellers(4),
    db.review.findMany({ where: { status: "APPROVED", rating: { gte: 4 } }, orderBy: { createdAt: "desc" }, take: 3 }),
    db.article.findMany({ where: { publishedAt: { not: null } }, orderBy: { publishedAt: "desc" }, take: 3 }),
    db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} }),
  ]);
  const bn = locale === "bn"; const heroImg = banners[0]?.imageUrl;
  const Row = ({ title, items }: { title: string; items: typeof feat }) => items.length ? (
    <section className="mt-20"><h2 className="text-3xl">{title}</h2><div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">{items.map((p) => <ProductCard key={p.id} p={p} locale={locale} soldOut={sp("outOfStock")} />)}</div></section>) : null;
  return (<>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "Organization", name: store.brandName, url: process.env.NEXT_PUBLIC_SITE_URL, logo: store.logoUrl ?? undefined }) }} />
    <section className="grid items-center gap-10 md:grid-cols-[1.1fr_0.9fr]">
      <div><h1 className="text-5xl md:text-7xl">{bn ? hero?.titleBn : hero?.titleEn}</h1>
        <p className="mt-6 max-w-md text-lg">{bn ? hero?.bodyBn : hero?.bodyEn}</p>
        <div className="mt-8 flex gap-3"><Link href="/shop" className="btn btn-primary">{t("shopNow")}</Link><Link href="/shop?sort=newest" className="btn btn-ghost">{t("explore")}</Link></div></div>
      <div className="arch relative mx-auto aspect-[3/4] w-full max-w-sm overflow-hidden bg-peacock">{heroImg && <Image src={heroImg} alt="" fill priority sizes="400px" className="object-cover" />}</div>
    </section>
    <section className="mt-20"><h2 className="text-3xl">{t("categories")}</h2>
      <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{cats.map((c) => (<li key={c.id}><Link href={`/shop?category=${c.slug}` as never} className="block rounded-2xl bg-stone p-6 text-lg transition-colors hover:bg-peacock hover:text-porcelain">{bn ? c.nameBn : c.nameEn}</Link></li>))}</ul></section>
    <Row title={t("featured")} items={feat} /><Row title={t("newArrivals")} items={fresh} /><Row title={t("bestSellers")} items={best} />
    {story && <section className="mt-24 rounded-3xl bg-stone p-10 md:p-16"><h2 className="text-4xl">{bn ? story.titleBn : story.titleEn}</h2><p className="mt-4 max-w-xl">{bn ? story.bodyBn : story.bodyEn}</p></section>}
    {articles.length > 0 && <section className="mt-20"><h2 className="text-3xl">{(await getTranslations("nav"))("journal")}</h2><div className="mt-6 grid gap-6 md:grid-cols-3">{articles.map((a) => (<Link key={a.id} href={`/journal/${a.slug}` as never} className="block"><h3 className="text-xl">{bn ? a.titleBn : a.titleEn}</h3><p className="mt-2 text-sm">{bn ? a.excerptBn : a.excerptEn}</p></Link>))}</div></section>}
    {reviews.length > 0 && <section className="mt-20 grid gap-6 md:grid-cols-3">{reviews.map((r) => <blockquote key={r.id} className="rounded-2xl border border-ink/10 p-6"><p>{r.body}</p><footer className="mt-3 text-sm opacity-70">{r.authorName}</footer></blockquote>)}</section>}
  </>);
}
