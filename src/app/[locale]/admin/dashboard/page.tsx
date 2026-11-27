import { getTranslations, setRequestLocale } from "next-intl/server";
import { dashboard } from "@/services/admin";
import { formatMoney } from "@/lib/money";
export default async function Dash({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale); const t = await getTranslations("admin"); const d = await dashboard();
  const max = Math.max(1, ...d.salesByDay.map((x) => x.revenueMinor));
  const Stat = ({ l, v }: { l: string; v: string | number }) => <div className="rounded-2xl bg-stone p-5"><p className="text-sm opacity-70">{l}</p><p className="mt-1 font-display text-3xl">{v}</p></div>;
  return (<div><h1 className="text-4xl">{t("dashboard")}</h1>
    <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3"><Stat l={t("revenue")} v={formatMoney(d.revenueMinor, locale)} /><Stat l={t("orders")} v={d.orders} /><Stat l={t("pending")} v={d.pending} /><Stat l={t("customers")} v={d.customers} /><Stat l={t("products")} v={d.products} /><Stat l={t("lowStock")} v={d.lowStock.length} /></div>
    <h2 className="mt-10 text-2xl">30 days</h2>
    <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label="Sales chart">{d.salesByDay.length === 0 ? <p className="text-sm">No orders in the last 30 days.</p> : d.salesByDay.map((x) => <div key={x.day} title={`${x.day}: ${formatMoney(x.revenueMinor, locale)}`} className="flex-1 bg-peacock" style={{ height: `${Math.max(4, (x.revenueMinor / max) * 100)}%` }} />)}</div>
    <h2 className="mt-10 text-2xl">{t("recent")}</h2><ul className="mt-3 divide-y divide-ink/10 text-sm">{d.recent.map((o) => <li key={o.id} className="flex justify-between py-2"><span>{o.number}</span><span>{o.customerName}</span><span>{o.status}</span><span>{formatMoney(o.totalMinor, locale)}</span></li>)}</ul>
    <h2 className="mt-10 text-2xl">{t("bestSellers")}</h2><ol className="mt-3 list-decimal pl-5 text-sm">{d.bestSellers.map((b) => b && <li key={b.id}>{locale === "bn" ? b.titleBn : b.titleEn}</li>)}</ol>
    <h2 className="mt-10 text-2xl">{t("lowStock")}</h2><ul className="mt-3 text-sm">{d.lowStock.map((l) => <li key={l.variantId}>{l.sku}: {l.available}</li>)}</ul></div>);
}
