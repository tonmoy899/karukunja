import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const s = await db.homepageSection.findUnique({ where: { key: "about" } }); const bn = locale === "bn";
  return <article className="mx-auto max-w-2xl"><h1 className="text-4xl">{(bn ? s?.titleBn : s?.titleEn) ?? "About"}</h1><p className="mt-4 whitespace-pre-line">{(bn ? s?.bodyBn : s?.bodyEn) ?? "Edit this page in Admin → Content (key: about)."}</p></article>;
}
