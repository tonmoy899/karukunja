import { NextResponse } from "next/server";
import type { PaymentMethod } from "@prisma/client";
import { handleCallback } from "@/services/payment";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { orderAccessKey } from "@/services/order";
const MAP: Record<string, PaymentMethod> = { bkash: "BKASH", nagad: "NAGAD", sslcommerz: "SSLCOMMERZ" };
async function handle(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const method = MAP[(await params).provider]; const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  if (!method) return NextResponse.json({ ok: false }, { status: 404 });
  const url = new URL(req.url);
  const p: Record<string, string> = Object.fromEntries(url.searchParams);
  if (req.method === "POST") {
    const ct = req.headers.get("content-type") ?? "";
    if (ct.includes("json")) Object.assign(p, await req.json().catch(() => ({})));
    else Object.assign(p, Object.fromEntries([...(await req.formData().catch(() => new FormData())).entries()].map(([k, v]) => [k, String(v)])));
  }
  try {
    const r = await handleCallback(method, p);
    const pay = "payment" in r && r.payment ? await db.payment.findUnique({ where: { id: r.payment.id }, include: { order: true } }) : null;
    if (!pay) return NextResponse.json({ ok: true });
    // The redirect only *shows* the result page; the page reads status from the DB, not from URL params.
    return NextResponse.redirect(`${site}/${pay.order.locale}/orders/${pay.orderId}?k=${orderAccessKey(pay.orderId)}`, 303);
  } catch (e) {
    logger.error("payment callback failed", { method, err: String(e) });
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
export { handle as GET, handle as POST };
