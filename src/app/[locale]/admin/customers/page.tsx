import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { CustomerToggle } from "@/components/admin/Forms";
import { currentUser } from "@/lib/guards";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> }) {
  const { locale } = await params; setRequestLocale(locale); const q = (await searchParams).q; const me = await currentUser();
  const users = await db.user.findMany({ where: { role: "CUSTOMER", deletedAt: null, ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }] } : {}) }, orderBy: { createdAt: "desc" }, take: 100, include: { orders: { select: { totalMinor: true, status: true } } } });
  return (<div><h1 className="text-4xl">Customers</h1><form className="mt-4"><input name="q" defaultValue={q} placeholder="Search" className="input max-w-xs" /></form>
    <table className="mt-6 w-full text-left text-sm"><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th><th>Status</th><th /></tr></thead><tbody>{users.map((u) => <tr key={u.id} className="border-t border-ink/10"><td className="py-2">{u.name}</td><td>{u.email}</td><td>{u.phone}</td><td>{u.orders.length}</td><td>{formatMoney(u.orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.totalMinor, 0), locale)}</td><td>{u.status}</td><td>{me?.role === "ADMIN" && <CustomerToggle id={u.id} status={u.status} />}</td></tr>)}</tbody></table></div>);
}
