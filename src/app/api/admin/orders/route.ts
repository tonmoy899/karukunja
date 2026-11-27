import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireStaff } from "@/lib/guards";
export const GET = route(async (req: Request) => {
  await requireStaff(); const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim(), status = sp.get("status"), pay = sp.get("payment");
  const page = Math.max(1, Number(sp.get("page") ?? 1)), size = 20;
  const where: Prisma.OrderWhereInput = {
    ...(status ? { status: status as never } : {}), ...(pay ? { payments: { some: { status: pay as never } } } : {}),
    ...(q ? { OR: [{ number: { contains: q, mode: "insensitive" } }, { phone: { contains: q } }, { customerName: { contains: q, mode: "insensitive" } }, { email: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [total, items] = await db.$transaction([db.order.count({ where }), db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * size, take: size, include: { payments: true, items: true } })]);
  return ok({ total, page, items });
});
