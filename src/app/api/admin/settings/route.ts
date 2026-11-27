import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireAdmin, requireStaff, audit } from "@/lib/guards";
import { settingsSchema } from "@/lib/validation/schemas";
import { assertSameOrigin } from "@/lib/security/origin";
import { getShippingSettings } from "@/services/shipping";
// Payment credentials are never stored in or returned from settings; they live in environment variables.
export const GET = route(async () => { await requireStaff(); const store = await db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} }); return ok({ store, shipping: await getShippingSettings() }); });
export const PATCH = route(async (req: Request) => {
  assertSameOrigin(req); const u = await requireAdmin(); const d = settingsSchema.parse(await req.json());
  if (d.store) await db.storeSettings.upsert({ where: { id: 1 }, create: d.store, update: d.store });
  if (d.shipping) await db.shippingSettings.upsert({ where: { id: 1 }, create: d.shipping as never, update: d.shipping as never });
  await audit(u.id, "SETTINGS_UPDATE", "Settings", "1", { keys: Object.keys(d) }); return ok({ updated: true });
});
