"use client";
export function SandboxPay({ refId, method }: { refId: string; method: string }) {
  async function go(outcome: string) { const r = await fetch("/api/payments/sandbox-complete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ref: refId, method, outcome }) }); const j = await r.json(); if (j.ok) window.location.href = j.data.url; }
  return <div className="mt-6 flex justify-center gap-3"><button className="btn btn-primary" onClick={() => go("PAID")}>Simulate success</button><button className="btn btn-ghost" onClick={() => go("FAILED")}>Simulate failure</button><button className="btn btn-ghost" onClick={() => go("CANCELLED")}>Cancel</button></div>;
}
