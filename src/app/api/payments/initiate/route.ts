import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok, clientIp } from "@/lib/api";
import { currentUser } from "@/lib/guards";
import { assertOrderAccess } from "@/services/order";
import { initiatePayment } from "@/services/payment";
import { rateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin";
import { notFound } from "@/lib/errors";
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); await rateLimit(`payinit:${clientIp(req)}`, 20, 3600);
  const { orderId, key } = z.object({ orderId: z.string(), key: z.string().optional() }).parse(await req.json());
  const o = await db.order.findUnique({ where: { id: orderId } }); if (!o) throw notFound("Order");
  const u = await currentUser(); assertOrderAccess(o, { id: u?.id, staff: u?.role === "ADMIN" }, key);
  return ok(await initiatePayment(orderId));
});
