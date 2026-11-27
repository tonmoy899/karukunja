import type { PaymentMethod } from "@prisma/client";
import { hmac, safeEqual } from "@/lib/security/crypto";
import type { PaymentAdapter } from "./types";

/** LOCAL SIMULATOR. Not a real gateway. Used when PAYMENT_MODE=sandbox (default) so the full
 *  order/payment flow can be exercised without merchant credentials. Outcome links are HMAC-signed so
 *  they cannot be forged by editing the URL. */
export const sandboxSig = (ref: string, outcome: string) => hmac(`sandbox:${ref}:${outcome}`);
export function sandboxAdapter(method: PaymentMethod): PaymentAdapter {
  return {
    method,
    async initiate({ payment, order }) {
      const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
      return { redirectUrl: `${site}/${order.locale}/pay/sandbox?ref=${payment.reference}&m=${method}`, providerTxnId: undefined };
    },
    locate: (p) => ({ reference: p.ref }),
    async verify(payment, p) {
      if (!p.outcome || !p.sig || !["PAID", "FAILED", "CANCELLED"].includes(p.outcome) || !safeEqual(p.sig, sandboxSig(payment.reference, p.outcome)))
        throw new Error("Invalid sandbox signature");
      return { outcome: p.outcome as "PAID" | "FAILED" | "CANCELLED", providerTxnId: `SBX-${payment.reference}`, amountMinor: payment.amountMinor, raw: { sandbox: true, outcome: p.outcome } };
    },
  };
}
