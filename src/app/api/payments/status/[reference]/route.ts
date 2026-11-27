import { route, ok } from "@/lib/api";
import { getPaymentStatus } from "@/services/payment";
import { notFound } from "@/lib/errors";
// Read-only. The browser can poll this, but it can never *set* payment state; only verified callbacks do.
export const GET = route(async (_r: Request, { params }: { params: Promise<{ reference: string }> }) => {
  const s = await getPaymentStatus((await params).reference); if (!s) throw notFound("Payment"); return ok(s);
});
