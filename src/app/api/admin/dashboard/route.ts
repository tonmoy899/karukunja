import { route, ok } from "@/lib/api";
import { requireStaff } from "@/lib/guards";
import { dashboard } from "@/services/admin";
export const GET = route(async () => { await requireStaff(); return ok(await dashboard()); });
