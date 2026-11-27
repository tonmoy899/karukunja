import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/guards";
import { assertOrderAccess, orderAccessKey } from "@/services/order";
import { formatMoney } from "@/lib/money";
import { PayNowButton } from "@/components/PayNowButton";
export const dynamic = "force-dynamic";
export default async function OrderPage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ k?: string }> }) {
  const { locale, id } = await params; const { k } = await searchParams; setRequestLocale(locale);
  const o = await db.order.findUnique({ where: { id }, include: { items: true, payments: true } }); if (!o) notFound();
  const u = await currentUser();
  try { assertOrderAccess(o, { id: u?.id, staff: u?.role === "ADMIN" || u?.role === "STAFF" }, k); } catch { notFound(); }
  const t = await getTranslations("order"); const pay = o.payments[0];
  const canPay = pay && pay.method !== "COD" && o.status === "PENDING" && pay.status !== "PAID";
  return (<div className="mx-auto max-w-2xl"><h1 className="text-4xl">{t("thanks", { number: o.number })}</h1>
    <p className="mt-3 text-sm">{t("status")}: <b>{o.status}</b> · {t("payment")}: <b>{pay?.method} / {pay?.status}</b></p>
    <ul className="mt-6 divide-y divide-ink/10">{o.items.map((i) => <li key={i.id} className="flex justify-between py-3"><span>{locale === "bn" ? i.titleBn : i.titleEn} × {i.quantity}</span><span>{formatMoney(i.lineTotalMinor, locale)}</span></li>)}</ul>
    <p className="mt-4 text-right text-xl">{formatMoney(o.totalMinor, locale)}</p>
    {canPay && <PayNowButton orderId={o.id} k={orderAccessKey(o.id)} label={t("payNow")} />}
    <a href="javascript:window.print()" className="mt-6 inline-block text-sm underline print:hidden">Print invoice</a></div>);
}
