"use client";
import { useState } from "react";
export function PayNowButton({ orderId, k, label }: { orderId: string; k: string; label: string }) {
  const [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false);
  async function go() { setBusy(true); const r = await fetch("/api/payments/initiate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId, key: k }) }); const j = await r.json(); setBusy(false); if (j.ok) window.location.href = j.data.redirectUrl; else setErr(j.error.message); }
  return <div className="mt-6"><button disabled={busy} onClick={go} className="btn btn-primary">{label}</button>{err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}</div>;
}
