import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { CouponForm, CouponToggle } from "@/components/admin/Forms";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale); const cs = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
  return <div><h1 className="text-4xl">Coupons</h1><table className="mt-6 w-full text-left text-sm"><thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Expires</th><th /></tr></thead><tbody>{cs.map((c) => <tr key={c.id} className="border-t border-ink/10"><td className="py-2">{c.code}</td><td>{c.type === "PERCENT" ? `${c.value}%` : formatMoney(c.value, locale)}</td><td>{c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}</td><td>{c.expiresAt?.toISOString().slice(0, 10) ?? "—"}</td><td><CouponToggle id={c.id} active={c.isActive} /></td></tr>)}</tbody></table><CouponForm /></div>;
}
