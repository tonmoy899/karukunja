import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
export default async function Article({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params; setRequestLocale(locale);
  const a = await db.article.findUnique({ where: { slug } }); if (!a || !a.publishedAt) notFound(); const bn = locale === "bn";
  return <article className="mx-auto max-w-2xl"><h1 className="text-4xl">{bn ? a.titleBn : a.titleEn}</h1><div className="mt-6 whitespace-pre-line">{bn ? a.bodyBn : a.bodyEn}</div></article>;
}
