import { db } from "@/lib/db";

export type ShippingConfig = {
  insideDhakaMinor: number; outsideDhakaMinor: number; freeThresholdMinor: number | null;
  districtOverrides: Record<string, number> | null; estimateInsideDhaka: string; estimateOutsideDhaka: string;
};
export const isDhaka = (d: string) => d.trim().toLowerCase() === "dhaka";

/** Pure function: easy to unit test. Server is the only source of truth for delivery charges. */
export function calculateShipping(district: string, subtotalMinor: number, cfg: ShippingConfig) {
  const free = cfg.freeThresholdMinor != null && subtotalMinor >= cfg.freeThresholdMinor;
  const override = cfg.districtOverrides
    ? Object.entries(cfg.districtOverrides).find(([k]) => k.toLowerCase() === district.trim().toLowerCase())?.[1]
    : undefined;
  const base = override ?? (isDhaka(district) ? cfg.insideDhakaMinor : cfg.outsideDhakaMinor);
  return {
    chargeMinor: free ? 0 : base, free,
    estimate: isDhaka(district) ? cfg.estimateInsideDhaka : cfg.estimateOutsideDhaka,
  };
}
export async function getShippingSettings() {
  const s = await db.shippingSettings.upsert({ where: { id: 1 }, create: {}, update: {} });
  return { ...s, districtOverrides: (s.districtOverrides as Record<string, number> | null) ?? null };
}
export async function quoteShipping(district: string, subtotalMinor: number) {
  return calculateShipping(district, subtotalMinor, await getShippingSettings());
}
export interface CourierAdapter { // Prepared interface. No courier is integrated yet.
  name: string; createConsignment(orderId: string): Promise<{ trackingCode: string }>;
  track(trackingCode: string): Promise<{ status: string }>;
}
