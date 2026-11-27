"use client";
import { useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
const DISTRICTS = ["Dhaka", "Chattogram", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh", "Gazipur", "Narayanganj", "Cumilla", "Cox's Bazar", "Bogura", "Jashore", "Other"];
type Summary = { subtotalMinor: number; discountMinor: number; shippingMinor: number; totalMinor: number; deliveryEstimate: string; items: { id: string }[] };
export function CheckoutForm({ methods, defaults }: { methods: string[]; defaults: { name?: string; email?: string; phone?: string } }) {
  const tc = useTranslations("cart"), t = useTranslations("checkout"), te = useTranslations("errors"), locale = useLocale(), router = useRouter();
  const key = useMemo(() => crypto.randomUUID(), []); // one idempotency key per form instance: double-clicks cannot create two orders
  const [district, setDistrict] = useState("Dhaka"), [sum, setSum] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [fields, setFields] = useState<Record<string, string[]>>({});
  useEffect(() => { fetch(`/api/cart?district=${encodeURIComponent(district)}`).then((r) => r.json()).then((j) => j.ok && setSum(j.data)); }, [district]);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); if (busy) return; setBusy(true); setErr(null); setFields({});
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const r = await fetch("/api/orders", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...f, idempotencyKey: key, locale }) });
    const j = await r.json();
    if (!j.ok) { setBusy(false); setErr(te.has(j.error.code) ? te(j.error.code) : j.error.message); setFields(j.error.fields ?? {}); return; }
    if (j.data.redirectUrl) window.location.href = j.data.redirectUrl; else router.push(`/orders/${j.data.id}?k=${j.data.key}` as never);
  }
  const fe = (n: string) => fields[n]?.[0] ? <p role="alert" className="mt-1 text-xs text-red-700">{te.has(fields[n][0]) ? te(fields[n][0]) : te("VALIDATION")}</p> : null;
  if (sum && sum.items.length === 0) return <p>{tc("empty")}</p>;
  return (<form onSubmit={submit} className="grid gap-10 md:grid-cols-[1fr_340px]" noValidate>
    <div className="space-y-4"><h1 className="text-4xl">{t("title")}</h1>
      <div><input name="customerName" required defaultValue={defaults.name} placeholder={t("name")} aria-label={t("name")} className="input" />{fe("customerName")}</div>
      <div><input name="phone" required inputMode="tel" defaultValue={defaults.phone} placeholder={t("phone")} aria-label={t("phone")} className="input" />{fe("phone")}</div>
      <div><input name="email" type="email" defaultValue={defaults.email} placeholder={t("email")} aria-label={t("email")} className="input" />{fe("email")}</div>
      <div className="grid grid-cols-2 gap-3"><select name="district" value={district} onChange={(e) => setDistrict(e.target.value)} aria-label={t("district")} className="input">{DISTRICTS.map((d) => <option key={d}>{d}</option>)}</select>
        <div><input name="area" required placeholder={t("area")} aria-label={t("area")} className="input" />{fe("area")}</div></div>
      <div><textarea name="addressLine" required rows={3} placeholder={t("address")} aria-label={t("address")} className="input" />{fe("addressLine")}</div>
      <fieldset><legend className="mb-2 text-sm">{t("payment")}</legend>{methods.map((m, i) => <label key={m} className="mb-2 flex items-center gap-3 rounded-xl border border-ink/15 p-3"><input type="radio" name="paymentMethod" value={m} defaultChecked={i === 0} />{t(m.toLowerCase() as "cod")}</label>)}</fieldset></div>
    <aside className="h-fit rounded-2xl bg-stone p-6"><h2 className="text-xl">{t("summary")}</h2>
      {sum && <dl className="mt-4 space-y-2 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{formatMoney(sum.subtotalMinor, locale)}</dd></div>
        {sum.discountMinor > 0 && <div className="flex justify-between"><dt>−</dt><dd>{formatMoney(sum.discountMinor, locale)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd>{formatMoney(sum.shippingMinor, locale)}</dd></div>
        <div className="flex justify-between border-t border-ink/20 pt-3 text-lg"><dt>Total</dt><dd>{formatMoney(sum.totalMinor, locale)}</dd></div>
        <p className="text-xs opacity-70">{t("estimate", { days: sum.deliveryEstimate })}</p></dl>}
      {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
      <button disabled={busy} className="btn btn-primary mt-6 w-full">{busy ? t("placing") : t("place")}</button></aside></form>);
}
