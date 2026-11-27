type L = "info" | "warn" | "error";
const SECRET = /(pass|secret|token|key|authorization|card)/i;
const scrub = (v: unknown): unknown =>
  v && typeof v === "object"
    ? Object.fromEntries(Object.entries(v as object).map(([k, x]) => [k, SECRET.test(k) ? "[redacted]" : scrub(x)]))
    : v;
const log = (l: L, msg: string, meta?: unknown) =>
  console[l](JSON.stringify({ t: new Date().toISOString(), l, msg, ...(meta ? { meta: scrub(meta) } : {}) }));
export const logger = { info: (m: string, x?: unknown) => log("info", m, x), warn: (m: string, x?: unknown) => log("warn", m, x), error: (m: string, x?: unknown) => log("error", m, x) };
