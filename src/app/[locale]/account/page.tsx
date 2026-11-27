import { setRequestLocale } from "next-intl/server";
import { redirect, Link } from "@/i18n/routing";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/guards";
import { formatMoney } from "@/lib/money";
export const dynamic = "force-dynamic";
export default async function Account({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const u = await currentUser(); if (!u) redirect({ href: "/login", locale });
  const orders = await db.order.findMany({ where: { userId: u!.id }, orderBy: { createdAt: "desc" }, include: { payments: true } });
  const fmt = new Intl.DateTimeFormat(locale === "bn" ? "bn-BD" : "en-GB", { dateStyle: "medium" });
  return (<div><h1 className="text-4xl">{u!.name}</h1><p className="text-sm opacity-70">{u!.email}</p>
    <ul className="mt-8 divide-y divide-ink/10">{orders.map((o) => (<li key={o.id} className="flex justify-between py-4"><Link href={`/orders/${o.id}` as never} className="underline">{o.number}</Link><span>{fmt.format(o.createdAt)}</span><span>{o.status}</span><span>{formatMoney(o.totalMinor, locale)}</span></li>))}</ul></div>);
}
