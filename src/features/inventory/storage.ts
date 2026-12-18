import {
  holdsStock,
  InventoryError,
  type InventorySnapshot,
  snapshotSchema,
} from "./model";
import openingStock from "./opening-stock.json";

export const inventoryStorageKey = "kaia-admin:inventory:v1";
const openingDate = "2026-12-11T08:00:00.000Z";
const reservationExamples = [
  {
    variantId: "moonrise-black-S",
    status: "active",
    referenceType: "checkout",
  },
  {
    variantId: "moonrise-black-M",
    status: "committed",
    referenceType: "allocation",
  },
  {
    variantId: "moonrise-black-L",
    status: "released",
    referenceType: "checkout",
  },
  {
    variantId: "moonrise-black-XL",
    status: "expired",
    referenceType: "checkout",
  },
] as const;

function seed(): InventorySnapshot {
  const reservations = reservationExamples.map((example, i) => ({
    ...example,
    id: `demo-hold-${i + 1}`,
    quantity: 1,
    referenceId: `demo-reference-${i + 1}`,
    createdAt: openingDate,
    expiresAt:
      example.status === "committed" ? null : "2026-12-11T08:30:00.000Z",
    releasedAt:
      example.status === "released" || example.status === "expired"
        ? "2026-12-11T08:30:00.000Z"
        : null,
    committedAt:
      example.status === "committed" ? "2026-12-11T08:15:00.000Z" : null,
  }));
  const records = Object.fromEntries(
    Object.entries(openingStock).map(([variantId, onHand]) => [
      variantId,
      {
        id: `stock:${variantId}`,
        variantId,
        onHand,
        reserved: reservations.filter(
          (r) => r.variantId === variantId && holdsStock(r),
        ).length,
        threshold: 2,
        version: 1,
        updatedAt: openingDate,
      },
    ]),
  );
  const movements = Object.values(records)
    .filter(({ onHand }) => onHand > 0)
    .map((row, i) => ({
      id: `opening-${i + 1}`,
      inventoryId: row.id,
      variantId: row.variantId,
      type: "opening" as const,
      onHandDelta: row.onHand,
      reservedDelta: 0 as const,
      beforeOnHand: 0,
      afterOnHand: row.onHand,
      beforeReserved: 0,
      afterReserved: 0,
      actorId: "demo-opening",
      reason: "opening" as const,
      note: "مقدار آغازین نمونهٔ Storefront",
      reference: "",
      referenceType: "opening" as const,
      occurredAt: openingDate,
      correlationId: "mock-opening",
      version: 1,
    }));
  return { records, reservations, movements, counts: [], receipts: [] };
}

export function readInventory(
  storage: Pick<Storage, "getItem">,
): InventorySnapshot {
  if (process.env.NODE_ENV === "production")
    throw new InventoryError("UNAVAILABLE");
  try {
    const raw = storage.getItem(inventoryStorageKey);
    return snapshotSchema.parse(raw === null ? seed() : JSON.parse(raw));
  } catch {
    throw new InventoryError("INCONSISTENT");
  }
}

export function assertNoStockCommitments(
  storage: Pick<Storage, "getItem">,
  variantIds: readonly string[],
) {
  const data = readInventory(storage);
  if (
    data.reservations.some(
      (reservation) =>
        variantIds.includes(reservation.variantId) && holdsStock(reservation),
    ) ||
    variantIds.some((id) => (data.records[id]?.reserved ?? 0) > 0)
  )
    throw new InventoryError("RESERVED");
}
