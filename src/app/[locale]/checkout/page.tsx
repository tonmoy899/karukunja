import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/guards";
import { CheckoutForm } from "@/components/CheckoutForm";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const [s, u] = await Promise.all([db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} }), currentUser()]);
  return <CheckoutForm methods={s.enabledPayments} defaults={{ name: u?.name ?? undefined, email: u?.email, phone: u?.phone ?? undefined }} />;
}
