"use client";
import { useMemo, useState } from "react";
import { useRouter } from "@/i18n/routing";
import { Heart } from "lucide-react";
import { formatMoney } from "@/lib/money";
type V = { id: string; color: string | null; size: string | null; priceMinor: number; available: number };
export function BuyBox({ productId, variants, locale, labels }: { productId: string; variants: V[]; locale: string; labels: Record<string, string> }) {
  const router = useRouter();
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color).filter(Boolean))] as string[], [variants]);
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size).filter(Boolean))] as string[], [variants]);
  const [color, setColor] = useState(colors[0] ?? null), [size, setSize] = useState(sizes[0] ?? null), [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const v = variants.find((x) => (x.color ?? null) === color && (x.size ?? null) === size) ?? variants.find((x) => (x.color ?? null) === color);
  const max = Math.min(20, v?.available ?? 0);
  async function add(thenCheckout: boolean) {
    if (!v) return; setBusy(true); setMsg(null);
    const r = await fetch("/api/cart/items", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ variantId: v.id, quantity: qty }) });
    setBusy(false);
    if (!r.ok) { const j = await r.json(); setMsg(j.error?.message ?? "Error"); return; }
    if (thenCheckout) router.push("/checkout"); else { setMsg(labels.added); router.refresh(); }
  }
  async function wish() { const r = await fetch("/api/wishlist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId }) }); if (r.status === 401) router.push("/login"); else setMsg(labels.save + " ✓"); }
  return (<div className="mt-6 space-y-4">
    {colors.length > 0 && <fieldset><legend className="text-sm">{labels.color}</legend><div className="mt-2 flex flex-wrap gap-2">{colors.map((c) => <button key={c} type="button" aria-pressed={color === c} onClick={() => setColor(c)} className={`rounded-full border px-4 py-1 text-sm ${color === c ? "border-peacock bg-peacock text-porcelain" : "border-ink/20"}`}>{c}</button>)}</div></fieldset>}
    {sizes.length > 0 && <fieldset><legend className="text-sm">{labels.size}</legend><div className="mt-2 flex flex-wrap gap-2">{sizes.map((s) => <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={`rounded-full border px-4 py-1 text-sm ${size === s ? "border-peacock bg-peacock text-porcelain" : "border-ink/20"}`}>{s}</button>)}</div></fieldset>}
    <p className="text-sm" role="status">{!v || v.available <= 0 ? labels.out : v.available <= 3 ? labels.low.replace("{n}", String(v.available)) : labels.inStock}{v && ` · ${formatMoney(v.priceMinor, locale)}`}</p>
    <div className="flex items-center gap-3"><label className="text-sm" htmlFor="qty">{labels.qty}</label>
      <input id="qty" type="number" min={1} max={Math.max(1, max)} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(max || 1, Number(e.target.value) || 1)))} className="input !w-20" /></div>
    <div className="flex flex-wrap gap-3"><button disabled={busy || max < 1} onClick={() => add(false)} className="btn btn-primary">{labels.add}</button>
      <button disabled={busy || max < 1} onClick={() => add(true)} className="btn btn-ghost">{labels.buy}</button>
      <button onClick={wish} aria-label={labels.save} className="btn btn-ghost"><Heart className="h-4 w-4" /></button></div>
    {msg && <p role="status" className="text-sm">{msg}</p>}
  </div>);
}
