import type { Metadata } from "next";
import { Newsreader, Hind_Siliguri } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Analytics } from "@/components/Analytics";
import { db } from "@/lib/db";
import "../globals.css";

const display = Newsreader({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const bn = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600"], variable: "--font-bn", display: "swap" });
export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export async function generateMetadata(): Promise<Metadata> {
  const s = await db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} });
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return { metadataBase: new URL(base), title: { default: s.seoTitle ?? s.brandName, template: `%s | ${s.brandName}` }, description: s.seoDescription ?? undefined, openGraph: { siteName: s.brandName, type: "website" } };
}
export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as "en" | "bn")) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();
  return (
    <html lang={locale} className={`${display.variable} ${bn.variable}`}>
      <body>
        <NextIntlClientProvider messages={messages} locale={locale}>
          <Header /><main id="main" className="mx-auto min-h-[60vh] max-w-7xl px-4 py-8">{children}</main><Footer />
          <Analytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
