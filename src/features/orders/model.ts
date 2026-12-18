import { z } from "zod";

export const units = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const positive = units.min(1);
const money = units.nullable();
const text = z.string();
const id = z.string().trim().min(1).max(200);
const time = z.iso.datetime();
const noteText = z.string().trim().min(1).max(500);
export const orderStatuses = ["confirmed", "cancelled", "completed"] as const;
export const paymentStatuses = [
  "paid",
  "cancelled",
  "failed",
  "pending",
  "unpaid",
] as const;
export const stages = [
  "unfulfilled",
  "processing",
  "picking",
  "packed",
  "shipped",
  "delivered",
] as const;
export const cancellationReasons = [
  "customer",
  "inventory",
  "invalid_information",
  "operations",
  "other",
] as const;
export const issueReasons = [
  "unavailable",
  "sku_mismatch",
  "quantity",
  "damaged",
  "address",
  "shipment",
] as const;

export const itemSchema = z.strictObject({
  id,
  productId: id.nullable(),
  variantId: id.nullable(),
  name: text,
  sku: text.nullable(),
  color: text.nullable(),
  size: text.nullable(),
  image: z.object({ src: text, alt: text }).nullable(),
  quantity: positive,
  unitPrice: money,
  lineTotal: money,
  discount: money,
});
export const financeSchema = z.strictObject({
  currency: z.literal("TOMAN"),
  subtotal: money,
  productDiscount: money,
  couponDiscount: money,
  shipping: money,
  total: money,
  paid: money,
  refunded: money,
});
export const shippingAddressSchema = z.strictObject({
  recipient: text,
  phone: text.nullable(),
  province: text,
  city: text,
  postalCode: text.nullable(),
  address: text,
  instructions: text.nullable(),
});
export const trackingSchema = z
  .string()
  .trim()
  .min(1)
  .max(100)
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} ._/-]*$/u);
export const shipmentSchema = z.strictObject({
  id,
  orderId: id,
  number: text,
  carrier: text.nullable(),
  method: text.nullable(),
  tracking: trackingSchema.nullable(),
  status: z.enum(["shipped", "delivered"]),
  shippedAt: time,
  deliveredAt: time.nullable(),
  createdAt: time.nullable(),
  updatedAt: time.nullable(),
  version: positive,
});
const cancellationSchema = z.strictObject({
  status: z.enum(["requested", "executed"]),
  reason: z.enum(cancellationReasons),
  note: text,
  actor: id,
  at: time,
  financialFollowUp: z.boolean(),
});
export const eventSchema = z.strictObject({
  id,
  kind: text,
  orderId: id,
  actorType: z.enum(["source", "staff"]),
  actorId: id.nullable(),
  at: time,
  before: text.nullable(),
  after: text.nullable(),
  reason: text.nullable(),
  referenceId: id.nullable(),
  correlationId: id.nullable(),
});
const noteSchema = z.strictObject({
  id,
  content: noteText,
  authorId: id,
  createdAt: time,
});
const issueSchema = z.strictObject({
  id,
  itemId: id.nullable(),
  reason: z.enum(issueReasons),
  note: noteText,
  createdAt: time,
  createdBy: id,
  resolvedAt: time.nullable(),
  resolvedBy: id.nullable(),
  resolution: noteText.nullable(),
});
export const orderSchema = z.strictObject({
  id,
  number: text,
  customerId: id.nullable(),
  customer: z.object({ displayName: text, phone: text.nullable() }).nullable(),
  address: shippingAddressSchema.nullable(),
  items: z.array(itemSchema).min(1),
  orderStatus: z.enum(orderStatuses),
  paymentStatus: z.enum(paymentStatuses),
  stage: z.enum(stages),
  sourceStatus: text,
  inventoryEvidence: z.enum(["unknown", "mock_pre_settled"]),
  finance: financeSchema,
  payment: z.object({
    method: text.nullable(),
    reference: text.nullable(),
    verifiedAt: time.nullable(),
  }),
  shipping: z.object({ id, title: text, eta: text.nullable() }).nullable(),
  shipment: shipmentSchema.nullable(),
  cancellation: cancellationSchema.nullable(),
  picked: z.record(z.string(), units),
  packing: z.object({ packages: positive, actor: id, at: time }).nullable(),
  events: z.array(eventSchema),
  notes: z.array(noteSchema),
  issues: z.array(issueSchema),
  createdAt: time,
  updatedAt: time,
  confirmedAt: time.nullable(),
  cancelledAt: time.nullable(),
  version: positive,
});
const base = { version: positive, commandId: id };
const reason = {
  reason: z.enum(cancellationReasons),
  note: z.string().trim().max(500),
};
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({ ...base, type: z.literal("start") }),
  z.strictObject({
    ...base,
    type: z.literal("pick"),
    picked: z.array(z.strictObject({ itemId: id, quantity: units })).max(200),
  }),
  z.strictObject({
    ...base,
    type: z.literal("pack"),
    packages: positive.max(100),
  }),
  z.strictObject({
    ...base,
    type: z.literal("ship"),
    carrier: z.string().trim().min(1).max(120),
    tracking: trackingSchema,
    dispatchedAt: time,
  }),
  z.strictObject({
    ...base,
    type: z.literal("updateShipment"),
    carrier: z.string().trim().min(1).max(120),
    tracking: trackingSchema,
  }),
  z.strictObject({ ...base, type: z.literal("deliver"), source: noteText }),
  z.strictObject({ ...base, ...reason, type: z.literal("requestCancel") }),
  z.strictObject({ ...base, ...reason, type: z.literal("cancel") }),
  z.strictObject({ ...base, type: z.literal("note"), content: noteText }),
  z.strictObject({
    ...base,
    type: z.literal("issue"),
    itemId: id.nullable(),
    reason: z.enum(issueReasons),
    note: noteText,
  }),
  z.strictObject({
    ...base,
    type: z.literal("resolveIssue"),
    issueId: id,
    resolution: noteText,
  }),
]);
export type Order = z.infer<typeof orderSchema>;
export type OrderCommand = z.infer<typeof commandSchema>;
export type Action = OrderCommand["type"];
export type Shipment = z.infer<typeof shipmentSchema>;
export const storeSchema = z.strictObject({
  orders: z.array(orderSchema),
  receipts: z.array(
    z.object({ key: text, fingerprint: text, result: orderSchema }),
  ),
});

export class OrderError extends Error {
  constructor(
    public readonly code:
      | "INVALID"
      | "UNAVAILABLE"
      | "NOT_FOUND"
      | "FORBIDDEN"
      | "STATE"
      | "STALE"
      | "DUPLICATE"
      | "COMMITMENT"
      | "PAYMENT"
      | "BLOCKED",
  ) {
    super(code);
    this.name = "OrderError";
  }
}
export function financialMismatch(order: Pick<Order, "finance" | "items">) {
  const sums = order.items.reduce(
    (sum, item) => (item.lineTotal === null ? sum : sum + item.lineTotal),
    0,
  );
  const { subtotal, couponDiscount, shipping, total, paid, refunded } =
    order.finance;
  const calculated =
    subtotal !== null && couponDiscount !== null && shipping !== null
      ? subtotal - couponDiscount + shipping
      : null;
  return (
    order.items.some(
      (item) =>
        item.unitPrice !== null &&
        item.lineTotal !== null &&
        item.discount === null &&
        (!Number.isSafeInteger(item.quantity * item.unitPrice) ||
          item.quantity * item.unitPrice !== item.lineTotal),
    ) ||
    (order.items.every(({ lineTotal }) => lineTotal !== null) &&
      subtotal !== null &&
      (!Number.isSafeInteger(sums) || sums !== subtotal)) ||
    (calculated !== null &&
      total !== null &&
      (!Number.isSafeInteger(calculated) || calculated !== total)) ||
    (paid !== null && total !== null && paid > total) ||
    (refunded !== null && paid !== null && refunded > paid)
  );
}
