import { setRequestLocale } from "next-intl/server";
import { redirect, Link } from "@/i18n/routing";
import { currentUser } from "@/lib/guards";
export const dynamic = "force-dynamic";
const nav = ["dashboard", "products", "categories", "orders", "customers", "coupons", "content", "settings"] as const;
// Server-side gate: customers and anonymous visitors never receive any admin markup. API routes re-check on every call.
export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale);
  const u = await currentUser();
  if (!u || (u.role !== "ADMIN" && u.role !== "STAFF")) redirect({ href: u ? "/" : "/login", locale });
  return (<div className="grid gap-8 md:grid-cols-[200px_1fr]"><nav aria-label="Admin" className="flex gap-4 overflow-x-auto text-sm md:flex-col">{nav.map((n) => <Link key={n} href={`/admin/${n}` as never} className="capitalize underline-offset-4 hover:underline">{n}</Link>)}</nav><div>{children}</div></div>);
}
