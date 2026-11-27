import type { PaymentAdapter } from "./types";
import { NotConfiguredError } from "./types";
/**
 * NAGAD LIVE INTEGRATION IS NOT IMPLEMENTED.
 * Nagad's merchant API needs RSA encryption/signing with merchant + gateway keys and onboarding
 * with Nagad. This adapter only works in sandbox (simulator) mode. In live mode it fails closed.
 * Implement initiate/verify here once you hold Nagad merchant credentials and docs.
 */
export const nagad: PaymentAdapter = {
  method: "NAGAD",
  locate: () => ({}),
  async initiate() { throw new NotConfiguredError("Nagad live integration is not implemented"); },
  async verify() { throw new NotConfiguredError("Nagad live integration is not implemented"); },
};
