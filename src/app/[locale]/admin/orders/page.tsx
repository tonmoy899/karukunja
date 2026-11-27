import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { OrderActions } from "@/components/admin/OrderActions";
import { Link } from "@/i18n/routing";
export const dynamic = "force-dynamic";
export default async function Orders({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string; status?: string }> }) {
  const { locale } = await params; setRequestLocale(locale); const sp = await searchParams;
  const orders = await db.order.findMany({ where: { ...(sp.status ? { status: sp.status as never } : {}), ...(sp.q ? { OR: [{ number: { contains: sp.q, mode: "insensitive" } }, { phone: { contains: sp.q } }, { customerName: { contains: sp.q, mode: "insensitive" } }] } : {}) }, orderBy: { createdAt: "desc" }, take: 50, include: { payments: true } });
  return (<div><h1 className="text-4xl">Orders</h1>
    <form className="mt-4 flex gap-2"><input name="q" defaultValue={sp.q} placeholder="Order no., phone, name" className="input max-w-xs" /><select name="status" defaultValue={sp.status ?? ""} className="input max-w-[10rem]"><option value="">All</option>{["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"].map((s) => <option key={s}>{s}</option>)}</select><button className="btn btn-ghost">Filter</button></form>
    <div className="mt-6 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="py-2">Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {orders.map((o) => (<tr key={o.id} className="border-t border-ink/10 align-top"><td className="py-3"><Link href={`/orders/${o.id}` as never} className="underline">{o.number}</Link></td><td>{o.customerName}<br />{o.phone}</td><td>{formatMoney(o.totalMinor, locale)}</td><td>{o.payments[0]?.method} / {o.payments[0]?.status}</td><td>{o.status}</td><td><OrderActions id={o.id} status={o.status} /></td></tr>))}</tbody></table></div></div>);
}
