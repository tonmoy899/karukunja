"use client";
import { useRouter } from "next/navigation";
import { useApi } from "./useApi";
const minor = (s: string) => Math.round(Number(s) * 100);
function Shell({ onSubmit, children, error, busy, label }: { onSubmit: (f: Record<string, string>) => Promise<void>; children: React.ReactNode; error: string | null; busy: boolean; label: string }) {
  return <form className="mt-6 grid max-w-2xl gap-3 md:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); await onSubmit(Object.fromEntries(fd) as Record<string, string>); }}>{children}{error && <p role="alert" className="text-sm text-red-700 md:col-span-2">{error}</p>}<button disabled={busy} className="btn btn-primary md:col-span-2">{label}</button></form>;
}
const I = ({ n, l, t = "text", req = false, d }: { n: string; l: string; t?: string; req?: boolean; d?: string | number | null }) => <label className="text-sm">{l}<input name={n} type={t} required={req} defaultValue={d ?? ""} step={t === "number" ? "any" : undefined} className="input mt-1" /></label>;

export function CategoryForm() {
  const { call, error, busy } = useApi(), r = useRouter();
  return <Shell label="Add category" error={error} busy={busy} onSubmit={async (f) => { if (await call("/api/categories", "POST", { slug: f.slug, nameEn: f.nameEn, nameBn: f.nameBn, sortOrder: Number(f.sortOrder || 0), isActive: true })) r.refresh(); }}>
    <I n="slug" l="Slug (a-z, 0-9, -)" req /><I n="sortOrder" l="Sort order" t="number" /><I n="nameEn" l="Name (English)" req /><I n="nameBn" l="নাম (বাংলা)" req /></Shell>;
}
export function CouponForm() {
  const { call, error, busy } = useApi(), r = useRouter();
  return <Shell label="Create coupon" error={error} busy={busy} onSubmit={async (f) => {
    const fixed = f.type === "FIXED";
    if (await call("/api/admin/coupons", "POST", { code: f.code, type: f.type, value: fixed ? minor(f.value) : Number(f.value), minOrderMinor: f.min ? minor(f.min) : 0, maxDiscountMinor: f.max ? minor(f.max) : null,
      expiresAt: f.expires || null, usageLimit: f.limit ? Number(f.limit) : null, perCustomerLimit: f.per ? Number(f.per) : null })) r.refresh(); }}>
    <I n="code" l="Code" req /><label className="text-sm">Type<select name="type" className="input mt-1"><option value="PERCENT">Percent (%)</option><option value="FIXED">Fixed (৳)</option></select></label>
    <I n="value" l="Value (% or ৳)" t="number" req /><I n="min" l="Minimum order (৳)" t="number" /><I n="max" l="Max discount (৳)" t="number" /><I n="expires" l="Expires" t="date" /><I n="limit" l="Total usage limit" t="number" /><I n="per" l="Per-customer limit" t="number" /></Shell>;
}
export function CouponToggle({ id, active }: { id: string; active: boolean }) {
  const { call } = useApi(), r = useRouter();
  return <button className="underline" onClick={async () => { if (await call(`/api/admin/coupons/${id}`, "PATCH", { isActive: !active })) r.refresh(); }}>{active ? "Disable" : "Enable"}</button>;
}
export function CustomerToggle({ id, status }: { id: string; status: string }) {
  const { call, error } = useApi(), r = useRouter();
  return <><button className="underline" onClick={async () => { if (await call("/api/admin/customers", "PATCH", { userId: id, status: status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" })) r.refresh(); }}>{status === "ACTIVE" ? "Suspend" : "Reactivate"}</button>{error && <span className="text-xs text-red-700"> {error}</span>}</>;
}
export function SettingsForm({ s, sh }: { s: any; sh: any }) {
  const { call, error, busy } = useApi(), r = useRouter();
  const pm = ["COD", "BKASH", "NAGAD", "SSLCOMMERZ"];
  return <Shell label="Save settings" error={error} busy={busy} onSubmit={async (f) => {
    const payments = pm.filter((m) => f["pay_" + m]);
    if (await call("/api/admin/settings", "PATCH", { store: { brandName: f.brandName, contactEmail: f.contactEmail || null, contactPhone: f.contactPhone || null, whatsappNumber: f.whatsapp || null, address: f.address || null, facebookUrl: f.fb || null, instagramUrl: f.ig || null, seoTitle: f.seoTitle || null, seoDescription: f.seoDesc || null, enabledPayments: payments.length ? payments : ["COD"] },
      shipping: { insideDhakaMinor: minor(f.inside), outsideDhakaMinor: minor(f.outside), freeThresholdMinor: f.free ? minor(f.free) : null, estimateInsideDhaka: f.estIn, estimateOutsideDhaka: f.estOut, reservationMinutes: Number(f.resv), districtOverrides: f.overrides ? Object.fromEntries(f.overrides.split(",").map((p) => p.split(":")).map(([k, v]) => [k.trim(), minor(v)])) : null } })) r.refresh(); }}>
    <I n="brandName" l="Brand name" req d={s.brandName} /><I n="contactEmail" l="Contact email" d={s.contactEmail} /><I n="contactPhone" l="Contact phone" d={s.contactPhone} /><I n="whatsapp" l="WhatsApp number (click-to-chat)" d={s.whatsappNumber} />
    <I n="address" l="Address" d={s.address} /><I n="fb" l="Facebook URL" d={s.facebookUrl} /><I n="ig" l="Instagram URL" d={s.instagramUrl} /><I n="seoTitle" l="SEO title" d={s.seoTitle} /><I n="seoDesc" l="SEO description" d={s.seoDescription} />
    <fieldset className="md:col-span-2"><legend className="text-sm">Enabled payment methods</legend>{pm.map((m) => <label key={m} className="mr-4 text-sm"><input type="checkbox" name={"pay_" + m} defaultChecked={s.enabledPayments.includes(m)} /> {m}</label>)}<p className="text-xs opacity-60">Gateway credentials are set in environment variables, never here.</p></fieldset>
    <I n="inside" l="Inside Dhaka (৳)" t="number" d={sh.insideDhakaMinor / 100} /><I n="outside" l="Outside Dhaka (৳)" t="number" d={sh.outsideDhakaMinor / 100} /><I n="free" l="Free shipping from (৳)" t="number" d={sh.freeThresholdMinor != null ? sh.freeThresholdMinor / 100 : ""} />
    <I n="overrides" l="District overrides (Sylhet:150, Khulna:140)" d={sh.districtOverrides ? Object.entries(sh.districtOverrides).map(([k, v]) => `${k}:${(v as number) / 100}`).join(", ") : ""} /><I n="estIn" l="Estimate inside Dhaka" req d={sh.estimateInsideDhaka} /><I n="estOut" l="Estimate outside Dhaka" req d={sh.estimateOutsideDhaka} /><I n="resv" l="Online-payment hold (minutes)" t="number" req d={sh.reservationMinutes} /></Shell>;
}
export function SectionForm({ k, s }: { k: string; s?: any }) {
  const { call, error, busy } = useApi(), r = useRouter();
  return <Shell label={`Save “${k}”`} error={error} busy={busy} onSubmit={async (f) => { if (await call("/api/admin/content", "PUT", { type: "section", data: { key: k, titleEn: f.tEn, titleBn: f.tBn, bodyEn: f.bEn, bodyBn: f.bBn, imageUrl: f.img || null, isActive: true } })) r.refresh(); }}>
    <I n="tEn" l="Title (EN)" d={s?.titleEn} /><I n="tBn" l="শিরোনাম (BN)" d={s?.titleBn} /><I n="bEn" l="Body (EN)" d={s?.bodyEn} /><I n="bBn" l="বিবরণ (BN)" d={s?.bodyBn} /><I n="img" l="Image URL" d={s?.imageUrl} /></Shell>;
}
export function ArticleForm() {
  const { call, error, busy } = useApi(), r = useRouter();
  return <Shell label="Save article" error={error} busy={busy} onSubmit={async (f) => { if (await call("/api/admin/content", "PUT", { type: "article", data: { slug: f.slug, titleEn: f.tEn, titleBn: f.tBn, excerptEn: f.eEn, excerptBn: f.eBn, bodyEn: f.bEn, bodyBn: f.bBn, publish: !!f.pub } })) r.refresh(); }}>
    <I n="slug" l="Slug" req /><I n="tEn" l="Title (EN)" req /><I n="tBn" l="শিরোনাম (BN)" req /><I n="eEn" l="Excerpt (EN)" /><I n="eBn" l="সারাংশ (BN)" /><I n="bEn" l="Body (EN)" req /><I n="bBn" l="মূল লেখা (BN)" req /><label className="text-sm"><input type="checkbox" name="pub" /> Publish</label></Shell>;
}
