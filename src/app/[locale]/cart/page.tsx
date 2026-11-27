import { setRequestLocale } from "next-intl/server";
import { CartView } from "@/components/CartView";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <CartView />; }
