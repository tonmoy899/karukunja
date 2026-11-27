import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { SectionForm, ArticleForm } from "@/components/admin/Forms";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale); const secs = await db.homepageSection.findMany();
  const keys = ["announcement", "hero", "brand_story", "about"]; const by = (k: string) => secs.find((s) => s.key === k);
  return <div><h1 className="text-4xl">Content</h1>{keys.map((k) => <section key={k} className="mt-8"><h2 className="text-2xl capitalize">{k.replace("_", " ")}</h2><SectionForm k={k} s={by(k)} /></section>)}<section className="mt-10"><h2 className="text-2xl">New article</h2><ArticleForm /></section></div>;
}
