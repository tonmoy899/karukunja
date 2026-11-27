import { getTranslations, getLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/guards";
import { Heart, Search, ShoppingBag, User } from "lucide-react";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SignOutButton } from "./SignOutButton";

export async function Header() {
  const t = await getTranslations("nav"); const locale = await getLocale();
  const [store, ann, user] = await Promise.all([
    db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} }),
    db.homepageSection.findUnique({ where: { key: "announcement" } }), currentUser(),
  ]);
  const announcement = ann?.isActive ? (locale === "bn" ? ann.titleBn : ann.titleEn) : null;
  return (
    <header className="sticky top-0 z-40 bg-porcelain/95 backdrop-blur">
      {announcement && <p className="bg-peacock px-4 py-2 text-center text-xs text-porcelain">{announcement}</p>}
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4">
        <Link href="/" className="font-display text-2xl text-peacock">{store.brandName}</Link>
        <nav aria-label="Main" className="ml-6 hidden gap-6 text-sm md:flex">
          <Link href="/shop">{t("shop")}</Link><Link href="/journal">{t("journal")}</Link><Link href="/about">{t("about")}</Link><Link href="/contact">{t("contact")}</Link>
        </nav>
        <form action={`/${locale}/shop`} role="search" className="ml-auto hidden max-w-xs flex-1 md:block">
          <label className="sr-only" htmlFor="q">{t("search")}</label>
          <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-ink/50" aria-hidden />
            <input id="q" name="q" placeholder={t("search")} className="input pl-9" /></div>
        </form>
        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <LanguageSwitcher />
          <Link href="/account/wishlist" aria-label={t("wishlist")}><Heart className="h-5 w-5" /></Link>
          <Link href="/cart" aria-label={t("cart")}><ShoppingBag className="h-5 w-5" /></Link>
          {user ? (<>
            <Link href="/account" aria-label={t("account")}><User className="h-5 w-5" /></Link>
            {(user.role === "ADMIN" || user.role === "STAFF") && <Link href="/admin" className="text-xs underline">{t("admin")}</Link>}
            <SignOutButton label={t("signOut")} />
          </>) : <Link href="/login" className="text-sm">{t("signIn")}</Link>}
        </div>
      </div>
      <nav aria-label="Mobile" className="flex gap-5 overflow-x-auto px-4 pb-3 text-sm md:hidden">
        <Link href="/shop">{t("shop")}</Link><Link href="/journal">{t("journal")}</Link><Link href="/about">{t("about")}</Link><Link href="/contact">{t("contact")}</Link>
        <form action={`/${locale}/shop`} role="search"><input name="q" aria-label={t("search")} placeholder={t("search")} className="input !py-1" /></form>
      </nav>
    </header>
  );
}
