import { db } from "@/lib/db";
import { lowStock } from "./inventory";
import { bestSellerIds } from "./catalog";

/** All numbers come live from the database. Revenue counts only PAID payments. */
export async function dashboard() {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [rev, orders, pending, customers, products, recent, low, ids, daily] = await Promise.all([
    db.payment.aggregate({ where: { status: "PAID" }, _sum: { amountMinor: true } }),
    db.order.count(), db.order.count({ where: { status: "PENDING" } }),
    db.user.count({ where: { role: "CUSTOMER", deletedAt: null } }),
    db.product.count({ where: { deletedAt: null } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { payments: true } }),
    lowStock(), bestSellerIds(5),
    db.$queryRaw<{ day: Date; revenue: bigint; orders: bigint }[]>`
      SELECT date_trunc('day', o."createdAt") AS day, COALESCE(SUM(o."totalMinor"),0) AS revenue, COUNT(*) AS orders
      FROM "Order" o WHERE o."createdAt" >= ${since} AND o.status <> 'CANCELLED' GROUP BY 1 ORDER BY 1`,
  ]);
  const best = await db.product.findMany({ where: { id: { in: ids } }, select: { id: true, titleEn: true, titleBn: true, slug: true } });
  return {
    revenueMinor: rev._sum.amountMinor ?? 0, orders, pending, customers, products, recent, lowStock: low,
    bestSellers: ids.map((i) => best.find((b) => b.id === i)).filter(Boolean),
    salesByDay: daily.map((d) => ({ day: d.day.toISOString().slice(0, 10), revenueMinor: Number(d.revenue), orders: Number(d.orders) })),
  };
}
