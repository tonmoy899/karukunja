import { route, ok } from "@/lib/api";
import { requireStaff } from "@/lib/guards";
import { dashboard } from "@/services/admin";
export const GET = route(async () => { await requireStaff(); const d = await dashboard(); return ok({ salesByDay: d.salesByDay, bestSellers: d.bestSellers }); });
