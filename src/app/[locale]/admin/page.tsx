import { redirect } from "@/i18n/routing";
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { redirect({ href: "/admin/dashboard", locale: (await params).locale }); }
