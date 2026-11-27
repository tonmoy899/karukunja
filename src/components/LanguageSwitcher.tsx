"use client";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import { useSearchParams } from "next/navigation";
export function LanguageSwitcher() {
  const locale = useLocale(), pathname = usePathname(), router = useRouter(), sp = useSearchParams();
  const go = (l: "en" | "bn") => { const qs = sp.toString(); router.replace((qs ? `${pathname}?${qs}` : pathname) as never, { locale: l }); };
  return (
    <div role="group" aria-label="Language" className="flex overflow-hidden rounded-full border border-ink/20 text-xs">
      {(["en", "bn"] as const).map((l) => (
        <button key={l} onClick={() => go(l)} aria-pressed={locale === l} lang={l} className={`px-3 py-1 ${locale === l ? "bg-peacock text-porcelain" : ""}`}>{l === "en" ? "EN" : "বাং"}</button>
      ))}
    </div>
  );
}
