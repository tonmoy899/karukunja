import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { whatsappLink } from "@/services/notification";
export default async function Contact({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale); const s = await db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} });
  return (<div className="mx-auto max-w-xl"><h1 className="text-4xl">Contact</h1><ul className="mt-6 space-y-2">{s.contactPhone && <li>{s.contactPhone}</li>}{s.contactEmail && <li>{s.contactEmail}</li>}{s.address && <li>{s.address}</li>}
    {s.whatsappNumber && <li><a className="underline" rel="noopener noreferrer" href={whatsappLink(s.whatsappNumber, "Hello, I have a question.")}>WhatsApp (click-to-chat)</a></li>}</ul></div>);
}
