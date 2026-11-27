"use client";
import { useRouter } from "next/navigation";
import { useApi } from "./useApi";
const NEXT: Record<string, string[]> = { PENDING: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["PROCESSING", "CANCELLED"], PROCESSING: ["SHIPPED", "CANCELLED"], SHIPPED: ["DELIVERED"], DELIVERED: [], CANCELLED: [] };
export function OrderActions({ id, status }: { id: string; status: string }) {
  const { call, error, busy } = useApi(); const router = useRouter();
  async function go(to: string) {
    const cancelReason = to === "CANCELLED" ? prompt("Cancellation reason?") ?? "" : undefined; if (to === "CANCELLED" && !cancelReason) return;
    if (await call(`/api/orders/${id}/status`, "PATCH", { status: to, cancelReason })) router.refresh();
  }
  return <div className="flex flex-wrap items-center gap-2">{NEXT[status].map((s) => <button key={s} disabled={busy} onClick={() => go(s)} className="btn btn-ghost !py-1">{s}</button>)}{error && <span role="alert" className="text-xs text-red-700">{error}</span>}</div>;
}
