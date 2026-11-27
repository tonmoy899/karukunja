"use client";
import { useCallback, useEffect, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { formatMoney } from "@/lib/money";
type Item = { id: string; variantId: string; slug: string; titleEn: string; titleBn: string; color: string | null; size: string | null; quantity: number; unitPriceMinor: number; lineTotalMinor: number; available: number };
type Cart = { items: Item[]; couponCode: string | null; couponError: string | null; warnings: { variantId: string; code: string }[]; subtotalMinor: number; discountMinor: number; shippingMinor: number; freeShipping: boolean; totalMinor: number };
export function CartView() {
  const t = useTranslations("cart"), te = useTranslations("errors"), locale = useLocale();
  const [cart, setCart] = useState<Cart | null>(null); const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => { const j = await (await fetch("/api/cart")).json(); if (j.ok) setCart(j.data); }, []);
  useEffect(() => { load(); }, [load]);
  async function call(url: string, method: string, body?: object) {
    setErr(null); const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json(); if (!j.ok) setErr(te.has(j.error.code) ? te(j.error.code) : j.error.message); await load(); return j;
  }
  if (!cart) return <p>…</p>;
  if (!cart.items.length) return <div className="py-16 text-center"><p>{t("empty")}</p><Link href="/shop" className="btn btn-primary mt-6">{t("continue")}</Link></div>;
  const blocked = cart.warnings.some((w) => w.code !== "LOW_STOCK") || cart.items.some((i) => i.available < i.quantity);
  return (<div className="grid gap-10 md:grid-cols-[1fr_340px]">
    <div><h1 className="text-4xl">{t("title")}</h1>
      <ul className="mt-6 divide-y divide-ink/10">{cart.items.map((i) => (<li key={i.id} className="flex items-center justify-between gap-4 py-4">
        <div><Link href={`/products/${i.slug}` as never} className="text-lg">{locale === "bn" ? i.titleBn : i.titleEn}</Link><p className="text-sm opacity-70">{[i.color, i.size].filter(Boolean).join(" / ")}</p>
          {i.available < i.quantity && <p role="alert" className="text-sm text-red-700">{te("OUT_OF_STOCK")}</p>}</div>
        <div className="flex items-center gap-3"><input aria-label="Quantity" type="number" min={1} max={20} defaultValue={i.quantity} className="input !w-20" onBlur={(e) => Number(e.target.value) !== i.quantity && call(`/api/cart/items/${i.id}`, "PATCH", { quantity: Number(e.target.value) })} />
          <span className="w-24 text-right">{formatMoney(i.lineTotalMinor, locale)}</span><button className="text-sm underline" onClick={() => call(`/api/cart/items/${i.id}`, "DELETE")}>{t("remove")}</button></div></li>))}</ul></div>
    <aside className="h-fit rounded-2xl bg-stone p-6"><form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); const code = String(new FormData(e.currentTarget).get("code") ?? ""); call("/api/cart/coupon", "POST", { code: code || null }); }}>
      <input name="code" defaultValue={cart.couponCode ?? ""} placeholder={t("coupon")} aria-label={t("coupon")} className="input" /><button className="btn btn-ghost">{t("apply")}</button></form>
      {cart.couponError && <p role="alert" className="mt-2 text-sm text-red-700">{te(cart.couponError)}</p>}
      <dl className="mt-6 space-y-2 text-sm"><div className="flex justify-between"><dt>{t("subtotal")}</dt><dd>{formatMoney(cart.subtotalMinor, locale)}</dd></div>
        {cart.discountMinor > 0 && <div className="flex justify-between"><dt>{t("discount")}</dt><dd>−{formatMoney(cart.discountMinor, locale)}</dd></div>}
        <div className="flex justify-between"><dt>{t("delivery")}</dt><dd>{cart.freeShipping ? t("free") : formatMoney(cart.shippingMinor, locale)}</dd></div>
        <div className="flex justify-between border-t border-ink/20 pt-3 text-lg"><dt>{t("total")}</dt><dd>{formatMoney(cart.totalMinor, locale)}</dd></div></dl>
      {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
      <Link href="/checkout" aria-disabled={blocked} className={`btn btn-primary mt-6 w-full ${blocked ? "pointer-events-none opacity-50" : ""}`}>{t("checkout")}</Link></aside></div>);
}
