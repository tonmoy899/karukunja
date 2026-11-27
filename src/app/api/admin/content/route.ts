import { z } from "zod";
import { db } from "@/lib/db";
import { route, ok } from "@/lib/api";
import { requireStaff, audit } from "@/lib/guards";
import { assertSameOrigin } from "@/lib/security/origin";
import { stripTags } from "@/lib/security/sanitize";
const section = z.object({ key: z.string().regex(/^[a-z_]+$/), titleEn: z.string().nullable().optional(), titleBn: z.string().nullable().optional(), bodyEn: z.string().nullable().optional(), bodyBn: z.string().nullable().optional(), imageUrl: z.string().url().nullable().optional(), isActive: z.boolean().default(true) });
const article = z.object({ slug: z.string().regex(/^[a-z0-9-]+$/), titleEn: z.string().min(2), titleBn: z.string().min(2), excerptEn: z.string().optional(), excerptBn: z.string().optional(), bodyEn: z.string().min(1), bodyBn: z.string().min(1), coverUrl: z.string().url().optional(), publish: z.boolean().default(false) });
const banner = z.object({ placement: z.enum(["hero", "promo"]), titleEn: z.string(), titleBn: z.string(), imageUrl: z.string().url(), href: z.string().optional(), isActive: z.boolean().default(true) });
export const GET = route(async () => { await requireStaff(); const [sections, articles, banners] = await Promise.all([db.homepageSection.findMany(), db.article.findMany(), db.banner.findMany()]); return ok({ sections, articles, banners }); });
export const PUT = route(async (req: Request) => {
  assertSameOrigin(req); const u = await requireStaff(); const b = z.discriminatedUnion("type", [z.object({ type: z.literal("section"), data: section }), z.object({ type: z.literal("article"), data: article }), z.object({ type: z.literal("banner"), data: banner })]).parse(await req.json());
  if (b.type === "section") { const d = { ...b.data, titleEn: b.data.titleEn && stripTags(b.data.titleEn), titleBn: b.data.titleBn && stripTags(b.data.titleBn) }; await db.homepageSection.upsert({ where: { key: d.key }, create: d, update: d }); }
  if (b.type === "article") { const { publish, ...d } = b.data; await db.article.upsert({ where: { slug: d.slug }, create: { ...d, publishedAt: publish ? new Date() : null }, update: { ...d, publishedAt: publish ? new Date() : null } }); }
  if (b.type === "banner") await db.banner.create({ data: b.data });
  await audit(u.id, "CONTENT_" + b.type.toUpperCase(), "Content"); return ok({ saved: true });
});
