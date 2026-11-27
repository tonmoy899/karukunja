import { z } from "zod";
import { NextResponse } from "next/server";
import { sandboxSig } from "@/services/payment/sandbox";
import { isLive } from "@/services/payment/types";
import { notFound } from "@/lib/errors";
import { route } from "@/lib/api";
// Builds a signed callback URL for the local simulator. Disabled entirely when PAYMENT_MODE=live.
export const POST = route(async (req: Request) => {
  if (isLive()) throw notFound();
  const d = z.object({ ref: z.string(), method: z.enum(["BKASH", "NAGAD", "SSLCOMMERZ"]), outcome: z.enum(["PAID", "FAILED", "CANCELLED"]) }).parse(await req.json());
  const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/api/payments/callback/${d.method.toLowerCase()}?ref=${d.ref}&outcome=${d.outcome}&sig=${sandboxSig(d.ref, d.outcome)}`;
  return NextResponse.json({ ok: true, data: { url } });
});
