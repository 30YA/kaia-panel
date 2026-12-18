import { z } from "zod";

export const quantity = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const positive = quantity.min(1);
const id = z.string().trim().min(1).max(200);
const date = z.iso.datetime();
export const reasonCodes = [
  "opening",
  "receiving",
  "physical_count",
  "damaged",
  "lost",
  "correction",
  "other",
] as const;
export const adjustmentReasons = [
  "physical_count",
  "damaged",
  "lost",
  "correction",
  "other",
] as const;
export const movementTypes = [
  "opening",
  "received",
  "increase",
  "decrease",
  "reconciled",
] as const;
export const reservationStatuses = [
  "active",
  "committed",
  "released",
  "expired",
] as const;
export const recordSchema = z
  .strictObject({
    id,
    variantId: id,
    onHand: quantity,
    reserved: quantity,
    threshold: quantity.nullable(),
    version: positive,
    updatedAt: date,
  })
  .refine((row) => row.reserved <= row.onHand);
export const reservationSchema = z.strictObject({
  id,
  variantId: id,
  quantity: positive,
  referenceType: z.enum(["checkout", "allocation"]),
  referenceId: id,
  status: z.enum(reservationStatuses),
  createdAt: date,
  expiresAt: date.nullable(),
  releasedAt: date.nullable(),
  committedAt: date.nullable(),
});
export const movementSchema = z.strictObject({
  id,
  inventoryId: id,
  variantId: id,
  type: z.enum(movementTypes),
  onHandDelta: z
    .number()
    .int()
    .min(-Number.MAX_SAFE_INTEGER)
    .max(Number.MAX_SAFE_INTEGER),
  reservedDelta: z.literal(0),
  beforeOnHand: quantity,
  afterOnHand: quantity,
  beforeReserved: quantity,
  afterReserved: quantity,
  reason: z.enum(reasonCodes),
  note: z.string(),
  reference: z.string(),
  referenceType: z.enum(["opening", "manual", "count"]),
  actorId: id,
  occurredAt: date,
  correlationId: id,
  version: positive,
});
const countLineSchema = z.strictObject({
  variantId: id,
  expectedOnHand: quantity,
  expectedVersion: quantity,
  counted: quantity.nullable(),
  reason: z.enum(adjustmentReasons).nullable(),
  note: z.string().max(500),
});
export const countSchema = z.strictObject({
  id,
  status: z.enum(["draft", "applied", "cancelled"]),
  createdBy: id,
  createdAt: date,
  completedAt: date.nullable(),
  completedBy: id.nullable(),
  notes: z.string().max(500),
  version: positive,
  lines: z.array(countLineSchema).min(1).max(100),
});
const receiptSchema = z.strictObject({
  key: z.string().min(1),
  fingerprint: z.string(),
  result: z.union([recordSchema, countSchema]),
});
export const snapshotSchema = z.strictObject({
  records: z.record(z.string(), recordSchema),
  reservations: z.array(reservationSchema),
  movements: z.array(movementSchema),
  counts: z.array(countSchema),
  receipts: z.array(receiptSchema),
});
const command = { commandId: id, version: quantity };
const notes = {
  note: z.string().trim().max(500),
  reference: z.string().trim().max(128),
};
export const receiveSchema = z.strictObject({
  ...command,
  ...notes,
  amount: positive,
});
export const adjustSchema = z
  .strictObject({
    ...command,
    ...notes,
    amount: quantity,
    direction: z.enum(["increase", "decrease", "target"]),
    reason: z.enum(adjustmentReasons),
    confirmed: z.boolean(),
  })
  .refine(({ reason, note }) => reason !== "other" || Boolean(note));
export const thresholdSchema = z.strictObject({
  ...command,
  threshold: quantity.nullable(),
});
export const countCreateSchema = z.strictObject({
  commandId: id,
  variants: z.array(id).min(1).max(100),
  notes: z.string().trim().max(500),
});
export const countUpdateSchema = z.strictObject({
  ...command,
  notes: z.string().trim().max(500),
  lines: z
    .array(
      countLineSchema.pick({
        variantId: true,
        counted: true,
        reason: true,
        note: true,
      }),
    )
    .min(1)
    .max(100),
});
export const commandSchema = z.strictObject(command);

export type InventoryRecord = z.infer<typeof recordSchema>;
export type Reservation = z.infer<typeof reservationSchema>;
export type Movement = z.infer<typeof movementSchema>;
export type StockCount = z.infer<typeof countSchema>;
export type InventorySnapshot = z.infer<typeof snapshotSchema>;
export type StockStatus = "in-stock" | "low" | "out" | "unknown";

export class InventoryError extends Error {
  constructor(
    public readonly code:
      | "INVALID"
      | "UNAVAILABLE"
      | "FORBIDDEN"
      | "NOT_FOUND"
      | "STALE"
      | "DUPLICATE"
      | "STATE"
      | "RESERVED"
      | "INCONSISTENT",
  ) {
    super(code);
    this.name = "InventoryError";
  }
}
export function availability(onHand: number, reserved: number) {
  if (
    !quantity.safeParse(onHand).success ||
    !quantity.safeParse(reserved).success ||
    reserved > onHand
  ) {
    throw new InventoryError("INCONSISTENT");
  }
  return onHand - reserved;
}
export function stockStatus(
  available: number | null,
  threshold: number | null,
): StockStatus {
  if (available === null) return "unknown";
  if (available === 0) return "out";
  return threshold !== null && available <= threshold ? "low" : "in-stock";
}
export const holdsStock = (row: Reservation) =>
  row.status === "active" || row.status === "committed";
export function totals(
  rows: readonly {
    available: number | null;
    record: InventoryRecord | null;
    stockStatus: StockStatus;
  }[],
) {
  const sums = {
    tracked: 0,
    unknown: 0,
    low: 0,
    out: 0,
    available: 0,
    onHand: 0,
    reserved: 0,
  };
  for (const row of rows) {
    if (row.available === null || !row.record) {
      sums.unknown++;
      continue;
    }
    sums.tracked++;
    sums.available += row.available;
    sums.onHand += row.record.onHand;
    sums.reserved += row.record.reserved;
    if (row.stockStatus === "low") sums.low++;
    if (row.stockStatus === "out") sums.out++;
  }
  return {
    ...sums,
    available: Number.isSafeInteger(sums.available) ? sums.available : null,
    onHand: Number.isSafeInteger(sums.onHand) ? sums.onHand : null,
    reserved: Number.isSafeInteger(sums.reserved) ? sums.reserved : null,
  };
}
