import { db, type Tx } from "@/lib/db";
import { AppError } from "@/lib/errors";

/**
 * STOCK POLICY
 *  - available = onHand - reserved
 *  - Reserve on order placement (atomic conditional UPDATE; DB CHECK constraints are a second guard).
 *  - COD: reservation has no expiry; held until the order is cancelled (release) or SHIPPED (commit).
 *  - Online payment: reservation expires after ShippingSettings.reservationMinutes. If unpaid by then,
 *    the order is cancelled and stock is released (see expireUnpaidOrders). A successful payment clears expiry.
 *  - Commit (stock physically leaves): when the order moves to SHIPPED -> onHand -= q, reserved -= q.
 *  - Cancel before SHIPPED: release reservation. Cancelling after SHIPPED is not allowed (returns are manual).
 */
export async function reserveStock(tx: Tx, orderId: string, lines: { variantId: string; quantity: number }[], expiresAt: Date | null) {
  // Lock order is sorted by variantId to avoid deadlocks between concurrent orders.
  for (const l of [...lines].sort((a, b) => a.variantId.localeCompare(b.variantId))) {
    const inv = await tx.inventory.findUnique({ where: { variantId: l.variantId } });
    if (!inv) throw new AppError("OUT_OF_STOCK", "Item is not stocked", 409, { variantId: l.variantId });
    const n = await tx.$executeRaw`UPDATE "Inventory" SET "reserved" = "reserved" + ${l.quantity}, "updatedAt" = now()
      WHERE "id" = ${inv.id} AND ("onHand" - "reserved") >= ${l.quantity}`;
    if (n !== 1) throw new AppError("OUT_OF_STOCK", "Not enough stock for one of the items", 409, { variantId: l.variantId });
    await tx.stockReservation.create({ data: { inventoryId: inv.id, orderId, quantity: l.quantity, expiresAt } });
  }
}
export async function releaseReservations(tx: Tx, orderId: string) {
  const rs = await tx.stockReservation.findMany({ where: { orderId, status: "RESERVED" } });
  for (const r of rs) {
    // status guard makes this idempotent
    const u = await tx.stockReservation.updateMany({ where: { id: r.id, status: "RESERVED" }, data: { status: "RELEASED" } });
    if (u.count === 1) await tx.$executeRaw`UPDATE "Inventory" SET "reserved" = "reserved" - ${r.quantity} WHERE "id" = ${r.inventoryId}`;
  }
}
export async function commitReservations(tx: Tx, orderId: string) {
  const rs = await tx.stockReservation.findMany({ where: { orderId, status: "RESERVED" } });
  for (const r of rs) {
    const u = await tx.stockReservation.updateMany({ where: { id: r.id, status: "RESERVED" }, data: { status: "COMMITTED" } });
    if (u.count === 1) await tx.$executeRaw`UPDATE "Inventory" SET "onHand" = "onHand" - ${r.quantity}, "reserved" = "reserved" - ${r.quantity} WHERE "id" = ${r.inventoryId}`;
  }
}
export async function clearReservationExpiry(tx: Tx, orderId: string) {
  await tx.stockReservation.updateMany({ where: { orderId, status: "RESERVED" }, data: { expiresAt: null } });
}
export const lowStock = () => db.$queryRaw<{ variantId: string; sku: string; available: number }[]>`
  SELECT i."variantId", v."sku", (i."onHand" - i."reserved")::int AS available
  FROM "Inventory" i JOIN "ProductVariant" v ON v.id = i."variantId"
  WHERE v."isActive" AND (i."onHand" - i."reserved") <= i."lowStockAt" ORDER BY available ASC LIMIT 50`;
