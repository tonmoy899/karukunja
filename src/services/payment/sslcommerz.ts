import { toDecimalString } from "@/lib/money";
import { env, type PaymentAdapter } from "./types";

// Based on SSLCommerz Easy Checkout + Order Validation API. VERIFY against current official docs
// before going live (endpoints/fields can change). Not exercised against a live/sandbox account in this build.
const base = () => process.env.SSLCOMMERZ_BASE_URL ?? "https://sandbox.sslcommerz.com";
export const sslcommerz: PaymentAdapter = {
  method: "SSLCOMMERZ",
  locate: (p) => ({ reference: p.tran_id }),
  async initiate({ payment, order, urls }) {
    const body = new URLSearchParams({
      store_id: env("SSLCOMMERZ_STORE_ID"), store_passwd: env("SSLCOMMERZ_STORE_PASSWORD"),
      total_amount: toDecimalString(payment.amountMinor), currency: "BDT", tran_id: payment.reference,
      success_url: urls.success, fail_url: urls.fail, cancel_url: urls.cancel, ipn_url: urls.ipn,
      cus_name: order.customerName, cus_email: order.email ?? "noreply@example.com", cus_phone: order.phone,
      cus_add1: order.addressLine, cus_city: order.district, cus_country: "Bangladesh",
      shipping_method: "Courier", num_of_item: "1", product_name: `Order ${order.number}`, product_category: "Home decor", product_profile: "physical-goods",
    });
    const r = await fetch(`${base()}/gwprocess/v4/api.php`, { method: "POST", body });
    const j = (await r.json()) as { status?: string; GatewayPageURL?: string; failedreason?: string };
    if (j.status !== "SUCCESS" || !j.GatewayPageURL) throw new Error(`SSLCommerz init failed: ${j.failedreason ?? "unknown"}`);
    return { redirectUrl: j.GatewayPageURL };
  },
  async verify(payment, p) {
    if (p.status && p.status !== "VALID" && p.status !== "VALIDATED" && !p.val_id)
      return { outcome: p.status === "CANCELLED" ? "CANCELLED" : "FAILED", raw: { status: p.status } };
    if (!p.val_id) return { outcome: "FAILED", raw: { reason: "missing val_id" } };
    // Server-to-server validation: the browser/IPN payload alone is never trusted.
    const q = new URLSearchParams({ val_id: p.val_id, store_id: env("SSLCOMMERZ_STORE_ID"), store_passwd: env("SSLCOMMERZ_STORE_PASSWORD"), format: "json" });
    const r = await fetch(`${base()}/validator/api/validationserverAPI.php?${q}`);
    const j = (await r.json()) as { status?: string; tran_id?: string; amount?: string; currency?: string; bank_tran_id?: string };
    const valid = (j.status === "VALID" || j.status === "VALIDATED") && j.tran_id === payment.reference && j.currency === "BDT";
    const amountMinor = j.amount ? Math.round(Number(j.amount) * 100) : undefined; // gateway decimal string -> minor, comparison only
    return { outcome: valid ? "PAID" : "FAILED", providerTxnId: j.bank_tran_id ?? p.val_id, amountMinor, raw: { status: j.status, tran_id: j.tran_id, amount: j.amount } };
  },
};
