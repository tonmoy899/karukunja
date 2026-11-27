import { db } from "../db";
import { AppError } from "../errors";
/** DB-backed fixed-window limiter (works across serverless instances). */
export async function rateLimit(key: string, limit: number, windowSec: number) {
  const now = Date.now();
  const windowStart = new Date(Math.floor(now / (windowSec * 1000)) * windowSec * 1000);
  const row = await db.rateLimitHit.upsert({
    where: { key_windowStart: { key, windowStart } },
    create: { key, windowStart, count: 1 }, update: { count: { increment: 1 } },
  });
  if (row.count > limit) throw new AppError("RATE_LIMITED", "Too many requests. Please try again shortly.", 429);
}
