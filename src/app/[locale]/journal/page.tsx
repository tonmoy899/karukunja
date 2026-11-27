import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { db } from "@/lib/db";
export default async function Journal({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale); const bn = locale === "bn";
  const list = await db.article.findMany({ where: { publishedAt: { not: null } }, orderBy: { publishedAt: "desc" } });
  return <div><h1 className="text-4xl">Journal</h1><ul className="mt-6 space-y-6">{list.map((a) => <li key={a.id}><Link href={`/journal/${a.slug}` as never} className="text-2xl underline">{bn ? a.titleBn : a.titleEn}</Link><p>{bn ? a.excerptBn : a.excerptEn}</p></li>)}</ul></div>;
}
