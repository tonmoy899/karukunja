import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { db } from "@/lib/db";
import { whatsappLink } from "@/services/notification";
import { NewsletterForm } from "./NewsletterForm";
export async function Footer() {
  const t = await getTranslations("footer"); const h = await getTranslations("home");
  const s = await db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} });
  return (
    <footer className="mt-24 bg-peacock text-porcelain">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-3">
        <div><p className="font-display text-2xl">{s.brandName}</p>{s.address && <p className="mt-3 text-sm opacity-80">{s.address}</p>}
          <div className="mt-4 flex gap-4 text-sm">{s.facebookUrl && <a href={s.facebookUrl} rel="noopener noreferrer">Facebook</a>}{s.instagramUrl && <a href={s.instagramUrl} rel="noopener noreferrer">Instagram</a>}
            {s.whatsappNumber && <a href={whatsappLink(s.whatsappNumber, "Hello!")} rel="noopener noreferrer">WhatsApp</a>}</div></div>
        <div><p className="font-medium">{t("service")}</p><ul className="mt-3 space-y-2 text-sm opacity-90"><li><Link href="/contact">Contact</Link></li><li><Link href="/account">Orders</Link></li>
          {s.contactPhone && <li>{s.contactPhone}</li>}{s.contactEmail && <li>{s.contactEmail}</li>}</ul>
          <p className="mt-6 font-medium">{t("policies")}</p><ul className="mt-3 space-y-2 text-sm opacity-90"><li><Link href="/about">Delivery &amp; returns</Link></li></ul></div>
        <div><p className="font-medium">{h("newsletter")}</p><NewsletterForm label={h("subscribe")} placeholder={h("emailPh")} done={h("subscribed")} /></div>
      </div>
      <p className="border-t border-white/10 py-4 text-center text-xs opacity-70">© {new Date().getFullYear()} {s.brandName}. {t("rights")}</p>
    </footer>
  );
}
