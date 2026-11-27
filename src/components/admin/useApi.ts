"use client";
import { useState } from "react";
export function useApi() {
  const [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(false);
  async function call<T = unknown>(url: string, method: string, body?: unknown): Promise<T | null> {
    setBusy(true); setError(null);
    const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({ ok: false, error: { message: "Bad response" } })); setBusy(false);
    if (!j.ok) { setError(j.error?.fields ? `${j.error.message}: ${Object.keys(j.error.fields).join(", ")}` : j.error?.message ?? "Error"); return null; }
    return j.data as T;
  }
  return { call, error, busy };
}
