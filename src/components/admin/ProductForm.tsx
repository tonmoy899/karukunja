"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApi } from "./useApi";
type Variant = { id?: string; sku: string; color: string; size: string; onHand: number; priceTaka: string };
type Img = { url: string; publicId?: string; altEn?: string; altBn?: string };
export type ProductFormInitial = { id?: string; slug: string; sku: string; titleEn: string; titleBn: string; descriptionEn: string; descriptionBn: string; materials: string; dimensions: string; careInstructions: string; priceTaka: string; compareTaka: string; status: string; isFeatured: boolean; categoryIds: string[]; images: Img[]; primary: number; variants: Variant[] };
const toMinor = (s: string) => Math.round(Number(s) * 100);
export function ProductForm({ initial, categories }: { initial: ProductFormInitial; categories: { id: string; name: string }[] }) {
  const [f, setF] = useState(initial); const { call, error, busy } = useApi(); const router = useRouter(); const [up, setUp] = useState<string | null>(null);
  const set = <K extends keyof ProductFormInitial>(k: K, v: ProductFormInitial[K]) => setF((p) => ({ ...p, [k]: v }));
  async function upload(file: File) {
    setUp(null); const signed = await call<any>("/api/admin/uploads/sign", "POST"); if (!signed) return;
    if (!signed.allowedMime.includes(file.type) || file.size > signed.maxBytes) { setUp("Use JPG/PNG/WebP under 5 MB"); return; }
    const fd = new FormData(); fd.append("file", file); for (const k of ["api_key:apiKey", "timestamp:timestamp", "signature:signature", "folder:folder", "allowed_formats:allowed_formats"]) { const [a, b] = k.split(":"); fd.append(a, String(signed[b])); }
    const r = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, { method: "POST", body: fd }); const j = await r.json();
    if (j.secure_url) set("images", [...f.images, { url: j.secure_url, publicId: j.public_id }]); else setUp("Upload failed");
  }
  const move = (i: number, d: number) => { const a = [...f.images]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setF((p) => ({ ...p, images: a, primary: p.primary === i ? j : p.primary === j ? i : p.primary })); };
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body = { slug: f.slug, sku: f.sku, titleEn: f.titleEn, titleBn: f.titleBn, descriptionEn: f.descriptionEn, descriptionBn: f.descriptionBn, materials: f.materials || undefined, dimensions: f.dimensions || undefined, careInstructions: f.careInstructions || undefined,
      priceMinor: toMinor(f.priceTaka), compareAtMinor: f.compareTaka ? toMinor(f.compareTaka) : null, status: f.status, isFeatured: f.isFeatured, categoryIds: f.categoryIds, images: f.images, primaryImageIndex: f.primary,
      variants: f.variants.map((v) => ({ id: v.id, sku: v.sku, color: v.color || null, size: v.size || null, onHand: Number(v.onHand), priceMinor: v.priceTaka ? toMinor(v.priceTaka) : null })) };
    if (await call(f.id ? `/api/products/${f.id}` : "/api/products", f.id ? "PATCH" : "POST", body)) router.push(location.pathname.split("/").slice(0, 3).join("/") + "/products");
  }
  const T = (k: keyof ProductFormInitial, label: string, area = false) => <label className="block text-sm">{label}{area ? <textarea className="input mt-1" rows={3} value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} /> : <input className="input mt-1" value={f[k] as string} onChange={(e) => set(k, e.target.value as never)} />}</label>;
  return (<form onSubmit={save} className="space-y-4 max-w-3xl">
    <div className="grid gap-3 md:grid-cols-2">{T("titleEn", "Title (English)")}{T("titleBn", "শিরোনাম (বাংলা)")}{T("descriptionEn", "Description (English)", true)}{T("descriptionBn", "বিবরণ (বাংলা)", true)}{T("slug", "URL slug")}{T("sku", "SKU")}{T("priceTaka", "Price (৳)")}{T("compareTaka", "Compare-at price (৳)")}{T("materials", "Materials")}{T("dimensions", "Dimensions")}</div>
    {T("careInstructions", "Care instructions", true)}
    <fieldset><legend className="text-sm">Categories</legend><div className="mt-1 flex flex-wrap gap-3">{categories.map((c) => <label key={c.id} className="text-sm"><input type="checkbox" checked={f.categoryIds.includes(c.id)} onChange={(e) => set("categoryIds", e.target.checked ? [...f.categoryIds, c.id] : f.categoryIds.filter((x) => x !== c.id))} /> {c.name}</label>)}</div></fieldset>
    <div className="flex gap-4 text-sm"><label>Status <select className="input" value={f.status} onChange={(e) => set("status", e.target.value)}>{["DRAFT", "PUBLISHED", "ARCHIVED"].map((s) => <option key={s}>{s}</option>)}</select></label><label className="self-end"><input type="checkbox" checked={f.isFeatured} onChange={(e) => set("isFeatured", e.target.checked)} /> Featured</label></div>
    <fieldset><legend className="text-sm">Images</legend><ul className="mt-2 space-y-2">{f.images.map((im, i) => <li key={im.url} className="flex items-center gap-3 text-sm"><img src={im.url} alt="" className="h-14 w-14 rounded object-cover" /><button type="button" onClick={() => move(i, -1)}>↑</button><button type="button" onClick={() => move(i, 1)}>↓</button><label><input type="radio" checked={f.primary === i} onChange={() => set("primary", i)} /> primary</label><button type="button" className="underline" onClick={() => setF((p) => ({ ...p, images: p.images.filter((_, j) => j !== i), primary: 0 }))}>remove</button></li>)}</ul>
      <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-2 text-sm" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />{up && <p role="alert" className="text-xs text-red-700">{up}</p>}</fieldset>
    <fieldset><legend className="text-sm">Variants &amp; stock</legend>{f.variants.map((v, i) => <div key={i} className="mt-2 grid grid-cols-5 gap-2">{(["sku", "color", "size", "onHand", "priceTaka"] as const).map((k) => <input key={k} className="input" placeholder={k} value={String(v[k])} onChange={(e) => setF((p) => ({ ...p, variants: p.variants.map((x, j) => j === i ? { ...x, [k]: e.target.value } : x) }))} />)}</div>)}
      <button type="button" className="mt-2 text-sm underline" onClick={() => setF((p) => ({ ...p, variants: [...p.variants, { sku: "", color: "", size: "", onHand: 0, priceTaka: "" }] }))}>+ variant</button></fieldset>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}<button disabled={busy} className="btn btn-primary">Save product</button></form>);
}
