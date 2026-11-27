"use client";
import { useState } from "react";
export function NewsletterForm({ label, placeholder, done }: { label: string; placeholder: string; done: string }) {
  const [state, set] = useState<"idle" | "ok" | "err">("idle");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const email = new FormData(e.currentTarget).get("email");
    const r = await fetch("/api/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
    set(r.ok ? "ok" : "err");
  }
  if (state === "ok") return <p className="mt-3 text-sm" role="status">{done}</p>;
  return (<form onSubmit={submit} className="mt-3 flex gap-2"><input name="email" type="email" required placeholder={placeholder} aria-label={placeholder} className="input !bg-white/10 !text-porcelain placeholder:text-porcelain/60" />
    <button className="btn bg-brass text-ink">{label}</button>{state === "err" && <span role="alert" className="text-xs">!</span>}</form>);
}
