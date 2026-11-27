import type { Order, Payment, PaymentMethod } from "@prisma/client";
export type InitiateArgs = { payment: Payment; order: Order; urls: { callback: string; success: string; fail: string; cancel: string; ipn: string } };
export type InitiateResult = { redirectUrl: string; providerTxnId?: string };
export type VerifyResult = { outcome: "PAID" | "FAILED" | "CANCELLED"; providerTxnId?: string; amountMinor?: number; raw: Record<string, unknown> };
export interface PaymentAdapter {
  method: PaymentMethod;
  initiate(a: InitiateArgs): Promise<InitiateResult>;
  /** Must confirm with the provider server-to-server. Never trust browser-supplied status fields. */
  verify(payment: Payment, params: Record<string, string>): Promise<VerifyResult>;
  /** Extract our payment lookup from callback params: reference (our tran id) or providerTxnId. */
  locate(params: Record<string, string>): { reference?: string; providerTxnId?: string };
}
export class NotConfiguredError extends Error {}
export const env = (k: string) => { const v = process.env[k]; if (!v) throw new NotConfiguredError(`${k} is not configured`); return v; };
export const isLive = () => process.env.PAYMENT_MODE === "live";
