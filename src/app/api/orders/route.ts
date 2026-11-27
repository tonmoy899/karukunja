import { route, ok, clientIp } from "@/lib/api";
import { cartCtx } from "@/lib/cart-ctx";
import { currentUser, requireUser } from "@/lib/guards";
import { createOrder, orderAccessKey } from "@/services/order";
import { checkoutSchema } from "@/lib/validation/schemas";
import { rateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin";
import { initiatePayment } from "@/services/payment";
import { db } from "@/lib/db";
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); await rateLimit(`order:${clientIp(req)}`, 15, 3600);
  const input = checkoutSchema.parse(await req.json());
  const ctx = await cartCtx();
  if (!ctx.userId && !input.email) { /* guests may check out without email; confirmation email is then skipped */ }
  const { order, duplicate } = await createOrder(input, ctx);
  let redirectUrl: string | null = null;
  const pay = order.payments[0];
  if (pay && pay.method !== "COD" && pay.status !== "PAID") {
    try { redirectUrl = (await initiatePayment(order.id)).redirectUrl; } catch { /* order exists; customer can retry payment from the confirmation page */ }
  }
  return ok({ id: order.id, number: order.number, key: orderAccessKey(order.id), totalMinor: order.totalMinor, paymentMethod: pay?.method, redirectUrl, duplicate }, duplicate ? 200 : 201);
});
export const GET = route(async () => {
  const u = await requireUser();
  return ok(await db.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { items: true, payments: true } }));
});
