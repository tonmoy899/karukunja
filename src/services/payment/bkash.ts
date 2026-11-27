import { toDecimalString } from "@/lib/money";
import { env, type PaymentAdapter } from "./types";

// bKash Tokenized Checkout (grant token -> create -> execute). VERIFY against current official bKash
// merchant docs before going live. Not exercised against a bKash sandbox account in this build.
async function token() {
  const r = await fetch(`${env("BKASH_BASE_URL")}/tokenized/checkout/token/grant`, {
    method: "POST", headers: { "content-type": "application/json", username: env("BKASH_USERNAME"), password: env("BKASH_PASSWORD") },
    body: JSON.stringify({ app_key: env("BKASH_APP_KEY"), app_secret: env("BKASH_APP_SECRET") }),
  });
  const j = (await r.json()) as { id_token?: string };
  if (!j.id_token) throw new Error("bKash token grant failed");
  return j.id_token;
}
const headers = (t: string) => ({ "content-type": "application/json", authorization: t, "x-app-key": env("BKASH_APP_KEY") });
export const bkash: PaymentAdapter = {
  method: "BKASH",
  locate: (p) => ({ providerTxnId: p.paymentID }),
  async initiate({ payment, order, urls }) {
    const r = await fetch(`${env("BKASH_BASE_URL")}/tokenized/checkout/create`, {
      method: "POST", headers: headers(await token()),
      body: JSON.stringify({ mode: "0011", payerReference: order.phone, callbackURL: urls.callback, amount: toDecimalString(payment.amountMinor), currency: "BDT", intent: "sale", merchantInvoiceNumber: payment.reference }),
    });
    const j = (await r.json()) as { bkashURL?: string; paymentID?: string; statusMessage?: string };
    if (!j.bkashURL || !j.paymentID) throw new Error(`bKash create failed: ${j.statusMessage ?? "unknown"}`);
    return { redirectUrl: j.bkashURL, providerTxnId: j.paymentID };
  },
  async verify(payment, p) {
    if (p.status === "cancel") return { outcome: "CANCELLED", raw: { status: p.status } };
    if (p.status === "failure" || !payment.providerTxnId) return { outcome: "FAILED", raw: { status: p.status } };
    // Execute is the authoritative server-side confirmation (never trust ?status=success).
    const r = await fetch(`${env("BKASH_BASE_URL")}/tokenized/checkout/execute`, { method: "POST", headers: headers(await token()), body: JSON.stringify({ paymentID: payment.providerTxnId }) });
    const j = (await r.json()) as { transactionStatus?: string; trxID?: string; amount?: string; merchantInvoiceNumber?: string };
    const ok = j.transactionStatus === "Completed" && j.merchantInvoiceNumber === payment.reference;
    return { outcome: ok ? "PAID" : "FAILED", providerTxnId: payment.providerTxnId, amountMinor: j.amount ? Math.round(Number(j.amount) * 100) : undefined, raw: { transactionStatus: j.transactionStatus, trxID: j.trxID } };
  },
};
