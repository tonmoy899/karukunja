import { route, ok } from "@/lib/api";
import { expireUnpaidOrders } from "@/services/order";
import { processOutbox } from "@/services/notification";
import { safeEqual } from "@/lib/security/crypto";
import { forbidden } from "@/lib/errors";
// Call every minute (Vercel Cron / system cron) with `Authorization: Bearer $CRON_SECRET`.
export const GET = route(async (req: Request) => {
  const t = (req.headers.get("authorization") ?? "").replace("Bearer ", "");
  if (!process.env.CRON_SECRET || !safeEqual(t, process.env.CRON_SECRET)) throw forbidden();
  return ok({ expiredOrders: await expireUnpaidOrders(), outbox: await processOutbox() });
});
