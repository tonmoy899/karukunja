// Integer minor units (poisha). 1 BDT = 100 poisha. No floating point in calculations.
export const toMinor = (taka: string | number): number => {
  const s = String(taka).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) throw new Error(`Invalid amount: ${s}`);
  const [w, f = ""] = s.split(".");
  return Number(w) * 100 + Number(f.padEnd(2, "0"));
};
/** Decimal string for gateways, e.g. 12345 -> "123.45" */
export const toDecimalString = (minor: number): string =>
  `${Math.trunc(minor / 100)}.${String(minor % 100).padStart(2, "0")}`;
/** Whole-percent of an amount, rounded half-up using integers only. */
export const percentOf = (minor: number, percent: number): number =>
  Math.floor((minor * percent + 50) / 100);
export function formatMoney(minor: number, locale: string): string {
  const taka = minor / 100; // display only
  return new Intl.NumberFormat(locale === "bn" ? "bn-BD" : "en-BD", {
    style: "currency", currency: "BDT", currencyDisplay: "narrowSymbol",
    minimumFractionDigits: minor % 100 === 0 ? 0 : 2,
  }).format(taka);
}
