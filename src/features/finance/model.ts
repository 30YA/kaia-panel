import { z } from "zod";

export const moneySchema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const positive = moneySchema.min(1);
const time = z.iso.datetime();
const id = z.string().trim().min(1).max(200);
const explanation = z.string().trim().min(1).max(500);
export const paymentStates = [
  "initiated",
  "pending",
  "verifying",
  "confirmed",
  "failed",
  "cancelled",
  "expired",
  "unknown",
] as const;
export const refundStates = [
  "requested",
  "review",
  "approved",
  "rejected",
  "processing",
  "succeeded",
  "failed",
  "cancelled",
  "unknown",
] as const;
export const refundReasons = [
  "cancellation",
  "stock",
  "return",
  "overcharge",
  "duplicate",
  "shipping",
  "agreement",
  "other",
] as const;
export const issueTypes = [
  "unmatched",
  "missing_payment",
  "amount",
  "multiple",
  "verification",
  "duplicate_reference",
  "cancellation",
  "unknown_refund",
  "refund_capacity",
  "settlement_amount",
  "settlement_missing",
] as const;
export const issueStates = ["open", "review", "resolved", "dismissed"] as const;
export const settlementStates = ["pending", "settled", "review"] as const;

export const paymentSchema = z.strictObject({
  id,
  orderId: id.nullable(),
  provider: id,
  method: id,
  requested: moneySchema.nullable(),
  state: z.enum(paymentStates),
  initiatedAt: time,
  updatedAt: time,
  failedAt: time.nullable(),
  failure: z.enum(["declined", "expired", "unverified"]).nullable(),
  version: positive,
});
export const captureSchema = z.strictObject({
  id,
  attemptId: id,
  amount: moneySchema.nullable(),
  currency: z.literal("TOMAN"),
  reference: id.nullable(),
  maskedIdentifier: z
    .string()
    .regex(/^•••• [0-9]{4}$/)
    .nullable(),
  confirmedAt: time,
  settlementId: id.nullable(),
});
const executionSchema = z.strictObject({
  id,
  startedAt: time,
  finishedAt: time.nullable(),
  state: z.enum(["processing", "succeeded", "failed", "unknown"]),
  reference: id.nullable(),
  actorId: id,
});
export const refundSchema = z.strictObject({
  id,
  paymentId: id,
  amount: positive,
  type: z.enum(["full", "partial"]),
  reason: z.enum(refundReasons),
  explanation: z.string().max(500),
  state: z.enum(refundStates),
  requesterId: id,
  requesterName: id,
  reviewerId: id.nullable(),
  approverId: id.nullable(),
  approvedAt: time.nullable(),
  requestedAt: time,
  updatedAt: time,
  succeededAt: time.nullable(),
  attempts: z.array(executionSchema),
  version: positive,
});
export const settlementSchema = z.strictObject({
  id,
  provider: id,
  reference: id.nullable(),
  from: time,
  to: time,
  expected: moneySchema.nullable(),
  settled: moneySchema.nullable(),
  fees: moneySchema.nullable(),
  state: z.enum(settlementStates),
  settledAt: time.nullable(),
  captureIds: z.array(id),
});
export const issueSchema = z.strictObject({
  id,
  type: z.enum(issueTypes),
  kind: z.enum(["missing", "discrepancy", "investigation"]),
  severity: z.enum(["warning", "critical"]),
  orderId: id.nullable(),
  paymentId: id.nullable(),
  evidence: id,
  expected: moneySchema.nullable(),
  actual: moneySchema.nullable(),
  detectedAt: time,
  state: z.enum(issueStates),
  reviewerId: id.nullable(),
  version: positive,
});
export const eventSchema = z.strictObject({
  id,
  targetId: id,
  kind: id,
  actorId: id.nullable(),
  actorName: id.nullable(),
  at: time,
  before: id.nullable(),
  after: id.nullable(),
  reason: z.string().max(500).nullable(),
  commandId: id.nullable(),
});
const noteSchema = z.strictObject({
  id,
  paymentId: id,
  author: id,
  at: time,
  text: explanation,
});
const receiptSchema = z.strictObject({
  key: z.string(),
  fingerprint: z.string(),
  targetId: id,
});
export const financeSchema = z.strictObject({
  schema: z.literal(1),
  payments: z.array(paymentSchema),
  captures: z.array(captureSchema),
  refunds: z.array(refundSchema),
  settlements: z.array(settlementSchema),
  issues: z.array(issueSchema),
  events: z.array(eventSchema),
  notes: z.array(noteSchema),
  receipts: z.array(receiptSchema),
});

const base = { commandId: id, targetId: id, version: positive };
export const commandSchema = z.discriminatedUnion("type", [
  z.strictObject({
    ...base,
    type: z.literal("request"),
    refundType: z.enum(["full", "partial"]),
    amount: positive,
    reason: z.enum(refundReasons),
    explanation: z.string().trim().max(500),
  }),
  z.strictObject({ ...base, type: z.literal("reviewRefund") }),
  z.strictObject({ ...base, type: z.literal("approve") }),
  z.strictObject({ ...base, type: z.literal("reject"), reason: explanation }),
  z.strictObject({ ...base, type: z.literal("cancel"), reason: explanation }),
  z.strictObject({ ...base, type: z.literal("execute") }),
  z.strictObject({ ...base, type: z.literal("retry") }),
  z.strictObject({
    ...base,
    type: z.literal("reviewIssue"),
    reason: explanation,
  }),
  z.strictObject({
    ...base,
    type: z.literal("resolveIssue"),
    reason: explanation,
  }),
  z.strictObject({
    ...base,
    type: z.literal("dismissIssue"),
    reason: explanation,
  }),
  z.strictObject({ ...base, type: z.literal("note"), text: explanation }),
  z.strictObject({ type: z.literal("reconcile"), commandId: id }),
]);

export type FinanceState = z.infer<typeof financeSchema>;
export type Payment = z.infer<typeof paymentSchema>;
export type Capture = z.infer<typeof captureSchema>;
export type Refund = z.infer<typeof refundSchema>;
export type Issue = z.infer<typeof issueSchema>;
export type Settlement = z.infer<typeof settlementSchema>;
export type Command = z.infer<typeof commandSchema>;
export type Event = z.infer<typeof eventSchema>;
export type FinanceErrorCode =
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "INVALID"
  | "AMOUNT"
  | "STATE"
  | "UNKNOWN"
  | "CAPACITY"
  | "DUPLICATE"
  | "STALE"
  | "SELF"
  | "EVIDENCE"
  | "INCONSISTENT"
  | "UNAVAILABLE";
export class FinanceError extends Error {
  constructor(public readonly code: FinanceErrorCode) {
    super(code);
    this.name = "FinanceError";
  }
}
export type OrderEvidence = {
  id: string;
  number: string;
  customerName: string | null;
  payable: number | null;
  recordedPaid: number | null;
  paid: boolean;
  status: string;
  followUp: boolean;
  at: string;
};
