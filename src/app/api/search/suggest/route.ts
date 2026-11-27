import { route, ok } from "@/lib/api";
import { suggest } from "@/services/catalog";
export const GET = route(async (req: Request) => ok(await suggest(new URL(req.url).searchParams.get("q") ?? "")));
