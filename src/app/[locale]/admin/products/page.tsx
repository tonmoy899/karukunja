import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { Link } from "@/i18n/routing";
export const dynamic = "force-dynamic";
export default async function Products({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const ps = await db.product.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" }, include: { variants: { include: { inventory: true } } } });
  return (<div><div className="flex items-center justify-between"><h1 className="text-4xl">Products</h1><Link href={"/admin/products/new" as never} className="btn btn-primary">New product</Link></div>
    <table className="mt-6 w-full text-left text-sm"><thead><tr><th>Title</th><th>SKU</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead><tbody>{ps.map((p) => <tr key={p.id} className="border-t border-ink/10"><td className="py-2">{p.titleEn}</td><td>{p.sku}</td><td>{formatMoney(p.priceMinor, locale)}</td><td>{p.variants.reduce((s, v) => s + (v.inventory ? v.inventory.onHand - v.inventory.reserved : 0), 0)}</td><td>{p.status}</td><td><Link href={`/admin/products/${p.id}` as never} className="underline">Edit</Link></td></tr>)}</tbody></table></div>);
}
