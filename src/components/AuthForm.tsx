"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const t = useTranslations("auth"), te = useTranslations("errors"), router = useRouter();
  const [err, setErr] = useState<string | null>(null), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr(null);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (mode === "register") {
      const r = await fetch("/api/auth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
      const j = await r.json(); if (!j.ok) { setBusy(false); setErr(j.error.code === "CONFLICT" ? j.error.message : te(j.error.code in { VALIDATION: 1, RATE_LIMITED: 1 } ? j.error.code : "INTERNAL")); return; }
    }
    const res = await signIn("credentials", { email: f.email, password: f.password, redirect: false });
    setBusy(false); if (res?.error) setErr(t("invalid")); else { router.push("/account"); router.refresh(); }
  }
  return (<form onSubmit={submit} className="mx-auto mt-10 max-w-sm space-y-4"><h1 className="text-4xl">{mode === "login" ? t("login") : t("register")}</h1>
    {mode === "register" && <input name="name" required minLength={2} placeholder={t("name")} aria-label={t("name")} className="input" />}
    <input name="email" type="email" required placeholder={t("email")} aria-label={t("email")} className="input" autoComplete="email" />
    <input name="password" type="password" required minLength={8} placeholder={t("password")} aria-label={t("password")} className="input" autoComplete={mode === "login" ? "current-password" : "new-password"} />
    {err && <p role="alert" className="text-sm text-red-700">{err}</p>}<button disabled={busy} className="btn btn-primary w-full">{mode === "login" ? t("login") : t("register")}</button>
    <p className="text-sm">{mode === "login" ? <>{t("noAccount")} <Link href="/register" className="underline">{t("register")}</Link></> : <>{t("haveAccount")} <Link href="/login" className="underline">{t("login")}</Link></>}</p></form>);
}
