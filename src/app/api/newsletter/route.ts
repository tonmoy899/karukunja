import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok, clientIp } from "@/lib/api";
import { rateLimit } from "@/lib/security/rate-limit";
import { assertSameOrigin } from "@/lib/security/origin";
export const POST = route(async (req: Request) => {
  assertSameOrigin(req); await rateLimit(`news:${clientIp(req)}`, 5, 3600);
  const { email } = z.object({ email: z.string().trim().toLowerCase().email() }).parse(await req.json());
  await db.newsletterSubscriber.upsert({ where: { email }, create: { email }, update: {} }); return ok({ subscribed: true });
});
