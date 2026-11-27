import { notFound } from "next/navigation";
import { SandboxPay } from "@/components/SandboxPay";
import { isLive } from "@/services/payment/types";
export default async function Page({ searchParams }: { searchParams: Promise<{ ref?: string; m?: string }> }) {
  if (isLive()) notFound(); const { ref, m } = await searchParams; if (!ref || !m) notFound();
  return (<div className="mx-auto max-w-md rounded-2xl border-2 border-dashed border-brass p-8 text-center"><h1 className="text-3xl">Payment simulator</h1>
    <p className="mt-2 text-sm">Sandbox mode. No real money moves. Method: {m}</p><SandboxPay refId={ref} method={m} /></div>);
}
