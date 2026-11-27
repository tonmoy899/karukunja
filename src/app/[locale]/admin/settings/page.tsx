import { setRequestLocale } from "next-intl/server";
import { db } from "@/lib/db";
import { getShippingSettings } from "@/services/shipping";
import { SettingsForm } from "@/components/admin/Forms";
import { currentUser } from "@/lib/guards";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale); const u = await currentUser();
  const [s, sh] = await Promise.all([db.storeSettings.upsert({ where: { id: 1 }, create: {}, update: {} }), getShippingSettings()]);
  if (u?.role !== "ADMIN") return <p>Only administrators can change settings.</p>;
  return <div><h1 className="text-4xl">Settings</h1><SettingsForm s={s} sh={{ ...sh, districtOverrides: sh.districtOverrides }} /></div>;
}
