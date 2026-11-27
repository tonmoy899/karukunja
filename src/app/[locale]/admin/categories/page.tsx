import { setRequestLocale } from "next-intl/server";
import { listCategories } from "@/services/catalog";
import { CategoryForm } from "@/components/admin/Forms";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale); const cats = await listCategories(true);
  return <div><h1 className="text-4xl">Categories</h1><ul className="mt-4 text-sm">{cats.map((c) => <li key={c.id}>{c.nameEn} / {c.nameBn} ({c.slug}) {c.isActive ? "" : "— hidden"}</li>)}</ul><CategoryForm /></div>;
}
