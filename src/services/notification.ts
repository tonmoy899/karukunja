import { db, type Tx } from "@/lib/db";
import { logger } from "@/lib/logger";
import { stripTags } from "@/lib/security/sanitize";
import { formatMoney } from "@/lib/money";

export type OutboxKind = "ORDER_CONFIRMATION" | "PAYMENT_CONFIRMATION" | "ORDER_STATUS" | "PASSWORD_RESET" | "ADMIN_NEW_ORDER";
/** Outbox pattern: the event row is written inside the same DB transaction as the business change,
 *  so a crash can never lose a notification. A worker (cron endpoint) delivers them with retries. */
export const enqueue = (tx: Tx | typeof db, kind: OutboxKind, payload: Record<string, unknown>) =>
  tx.outboxEvent.create({ data: { kind, payload: payload as object } });

type Mail = { to: string; subject: string; html: string };
async function send(m: Mail) {
  const provider = process.env.EMAIL_PROVIDER ?? "console";
  if (provider === "console") { logger.info("email(console)", { to: m.to, subject: m.subject }); return; }
  const res = await fetch(process.env.EMAIL_API_URL!, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${process.env.EMAIL_API_KEY}` },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: m.to, subject: m.subject, html: m.html }),
  });
  if (!res.ok) throw new Error(`email provider ${res.status}`);
}
const T = {
  en: { ORDER_CONFIRMATION: "Order confirmed", PAYMENT_CONFIRMATION: "Payment received", ORDER_STATUS: "Order update", PASSWORD_RESET: "Reset your password", ADMIN_NEW_ORDER: "New order" },
  bn: { ORDER_CONFIRMATION: "অর্ডার নিশ্চিত হয়েছে", PAYMENT_CONFIRMATION: "পেমেন্ট গৃহীত হয়েছে", ORDER_STATUS: "অর্ডার আপডেট", PASSWORD_RESET: "পাসওয়ার্ড রিসেট করুন", ADMIN_NEW_ORDER: "নতুন অর্ডার" },
} as const;

function render(kind: OutboxKind, p: Record<string, any>): Mail | null {
  const loc: "en" | "bn" = p.locale === "bn" ? "bn" : "en";
  const subject = `${T[loc][kind]}${p.number ? ` ${p.number}` : ""}`;
  const to = kind === "ADMIN_NEW_ORDER" ? process.env.ADMIN_NOTIFY_EMAIL : p.email;
  if (!to) return null;
  const lines = [`<h2>${stripTags(subject)}</h2>`];
  if (p.totalMinor != null) lines.push(`<p>${formatMoney(p.totalMinor, loc)}</p>`);
  if (p.status) lines.push(`<p>${stripTags(String(p.status))}</p>`);
  if (p.resetUrl) lines.push(`<p><a href="${encodeURI(p.resetUrl)}">${encodeURI(p.resetUrl)}</a></p>`);
  return { to, subject, html: lines.join("") };
}
export async function processOutbox(batch = 25) {
  const events = await db.outboxEvent.findMany({ where: { status: "PENDING", attempts: { lt: 5 } }, orderBy: { createdAt: "asc" }, take: batch });
  let sent = 0;
  for (const e of events) {
    try {
      const mail = render(e.kind as OutboxKind, e.payload as Record<string, unknown>);
      if (mail) await send(mail);
      await db.outboxEvent.update({ where: { id: e.id }, data: { status: "SENT", sentAt: new Date(), attempts: { increment: 1 } } });
      sent++;
    } catch (err) {
      await db.outboxEvent.update({ where: { id: e.id }, data: { attempts: { increment: 1 }, lastError: String(err).slice(0, 300), status: e.attempts + 1 >= 5 ? "FAILED" : "PENDING" } });
    }
  }
  return { processed: events.length, sent };
}
/** WhatsApp: click-to-chat link only. No automated messaging is implemented. */
export const whatsappLink = (number: string, text: string) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
