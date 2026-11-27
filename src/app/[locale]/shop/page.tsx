import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { listProducts, listCategories } from "@/services/catalog";
import { ProductCard } from "@/components/ProductCard";
export const dynamic = "force-dynamic";
type SP = { q?: string; category?: string; sort?: string; page?: string; min?: string; max?: string };
export default async function Shop({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SP> }) {
  const { locale } = await params; setRequestLocale(locale); const sp = await searchParams;
  const t = await getTranslations("shop"); const pt = await getTranslations("product");
  const sort = (["newest", "price_asc", "price_desc", "bestselling"] as const).find((s) => s === sp.sort);
  const [res, cats] = await Promise.all([listProducts({ q: sp.q, category: sp.category, sort, page: Number(sp.page) || 1, min: sp.min ? Number(sp.min) * 100 : undefined, max: sp.max ? Number(sp.max) * 100 : undefined }), listCategories()]);
  const qs = (o: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ ...sp, ...o })) if (v) u.set(k, v); return `/shop?${u}` as never; };
  return (<div className="grid gap-10 md:grid-cols-[220px_1fr]">
    <aside aria-label="Filters"><h1 className="text-3xl">{t("title")}</h1>
      <ul className="mt-6 space-y-2 text-sm"><li><Link href={qs({ category: undefined, page: undefined })} className={!sp.category ? "font-semibold" : ""}>{t("all")}</Link></li>
        {cats.map((c) => <li key={c.id}><Link href={qs({ category: c.slug, page: undefined })} className={sp.category === c.slug ? "font-semibold" : ""}>{locale === "bn" ? c.nameBn : c.nameEn}</Link></li>)}</ul>
      <form className="mt-6 space-y-2 text-sm"><input type="hidden" name="q" defaultValue={sp.q} /><input type="hidden" name="category" defaultValue={sp.category} />
        <label className="block">৳ min<input name="min" type="number" min={0} defaultValue={sp.min} className="input mt-1" /></label>
        <label className="block">৳ max<input name="max" type="number" min={0} defaultValue={sp.max} className="input mt-1" /></label><button className="btn btn-ghost w-full">OK</button></form></aside>
    <section><div className="flex items-center justify-between text-sm"><p>{t("results", { count: res.total })}</p>
      <div className="flex gap-3">{(["newest", "price_asc", "price_desc", "bestselling"] as const).map((s) => <Link key={s} href={qs({ sort: s, page: undefined })} className={sp.sort === s ? "underline" : ""}>{t(s === "price_asc" ? "priceAsc" : s === "price_desc" ? "priceDesc" : s === "bestselling" ? "bestselling" : "newest")}</Link>)}</div></div>
      {res.items.length === 0 ? <p className="mt-16 text-center">{t("empty")}</p> :
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-3">{res.items.map((p) => <ProductCard key={p.id} p={p} locale={locale} soldOut={pt("outOfStock")} />)}</div>}
      <nav className="mt-10 flex justify-center gap-6 text-sm" aria-label="Pagination">
        {res.page > 1 && <Link href={qs({ page: String(res.page - 1) })}>{t("prev")}</Link>}<span>{res.page} / {res.pages}</span>{res.page < res.pages && <Link href={qs({ page: String(res.page + 1) })}>{t("next")}</Link>}</nav></section></div>);
}
