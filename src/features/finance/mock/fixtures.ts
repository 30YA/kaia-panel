import type { Capture, FinanceState, Payment, Refund } from "../model";

const at = (day: number, clock = "08:30:00") =>
  `2026-12-${String(day).padStart(2, "0")}T${clock}.000Z`;
const first = "demo-fulfillment-1";
const second = "demo-fulfillment-2";
const scenario = (key: string) => `demo-finance-order-${key}`;
const provider = "mock-a";
const amount = 809000;

export function financeFixtures(): FinanceState {
  const payments: Payment[] = [];
  const captures: Capture[] = [];
  const refunds: Refund[] = [];
  function payment(
    id: string,
    orderId: string | null,
    state: Payment["state"],
    day: number,
    captured = amount,
    ref = `SIM-${id}`,
    settlementId: string | null = null,
  ) {
    const ended = state === "failed" || state === "expired";
    payments.push({
      id,
      orderId,
      provider,
      method: "online",
      requested: amount,
      state,
      initiatedAt: at(day, "08:00:00"),
      updatedAt: at(day),
      failedAt: ended ? at(day) : null,
      failure:
        state === "failed"
          ? "declined"
          : state === "expired"
            ? "expired"
            : state === "unknown"
              ? "unverified"
              : null,
      version: 1,
    });
    if (state === "confirmed")
      captures.push({
        id: `CAP-${id}`,
        attemptId: id,
        amount: captured,
        currency: "TOMAN",
        reference: ref,
        maskedIdentifier: "•••• 0042",
        confirmedAt: at(day),
        settlementId,
      });
  }
  payment("PAY-F01", first, "confirmed", 8, amount, "demo-payment-1");
  payment("PAY-F02", second, "confirmed", 8, amount, "demo-payment-2");
  payment("PAY-F01-OLD", first, "failed", 8);
  payment("PAY-F01-LATER", first, "failed", 17);
  payment("PAY-F02-PENDING", second, "pending", 17);
  payment("PAY-EXPIRED", null, "expired", 14);
  payment("PAY-VERIFY", null, "unknown", 17);
  payment("PAY-INITIATED", null, "initiated", 17);
  payment("PAY-VERIFYING", null, "verifying", 17);
  payment("PAY-CANCELLED", null, "cancelled", 11);
  payment(
    "PAY-DUP-A",
    scenario("duplicate"),
    "confirmed",
    15,
    amount,
    "SIM-DUP",
  );
  payment(
    "PAY-DUP-B",
    scenario("duplicate"),
    "confirmed",
    16,
    amount,
    "SIM-DUP",
  );
  payment("PAY-MISMATCH", scenario("mismatch"), "confirmed", 15, 800000);
  payment("PAY-UNMATCHED", null, "confirmed", 17, 420000, "SIM-UNMATCHED");
  payment(
    "PAY-RETRY",
    scenario("retry"),
    "confirmed",
    15,
    amount,
    "demo-finance-retry",
    "SET-SUCCESS",
  );
  payment(
    "PAY-UNKNOWN",
    scenario("unknown"),
    "confirmed",
    15,
    amount,
    "demo-finance-unknown",
  );
  payment(
    "PAY-HISTORY",
    scenario("history"),
    "confirmed",
    15,
    amount,
    "demo-finance-history",
    "SET-DIFFERENCE",
  );
  payment(
    "PAY-CANCEL",
    scenario("cancelled"),
    "confirmed",
    15,
    amount,
    "demo-finance-cancelled",
  );

  function refund(
    id: string,
    paymentId: string,
    value: number,
    state: Refund["state"],
    day: number,
    type: Refund["type"] = "partial",
  ) {
    const attempted =
      state === "succeeded" ||
      state === "failed" ||
      state === "unknown" ||
      state === "processing";
    refunds.push({
      id,
      paymentId,
      amount: value,
      type,
      reason: "agreement",
      explanation: "نمونهٔ ساختگی برای تمرین",
      state,
      requesterId: "demo-finance",
      requesterName: "کارشناس مالی آزمایشی",
      reviewerId: attempted ? "demo-finance-reviewer" : null,
      approverId: attempted ? "demo-finance-reviewer" : null,
      approvedAt: attempted ? at(day, "08:00:00") : null,
      requestedAt: at(day, "07:00:00"),
      updatedAt: at(day),
      succeededAt: state === "succeeded" ? at(day) : null,
      version: 1,
      attempts: attempted
        ? [
            {
              id: `${id}-X1`,
              startedAt: at(day, "08:00:00"),
              finishedAt: state === "processing" ? null : at(day),
              state,
              reference: state === "succeeded" ? `SIM-${id}` : null,
              actorId: "demo-owner",
            },
          ]
        : [],
    });
  }
  refund("REF-PARTIAL-1", "PAY-HISTORY", 80000, "succeeded", 16);
  refund("REF-PARTIAL-2", "PAY-HISTORY", 90000, "succeeded", 17);
  refund("REF-FULL", "PAY-MISMATCH", 800000, "succeeded", 16, "full");
  refund("REF-REVIEW", "PAY-HISTORY", 40000, "requested", 17);
  refund("REF-REJECTED", "PAY-HISTORY", 50000, "rejected", 16);
  refund("REF-FAILED", "PAY-RETRY", 60000, "failed", 16);
  refund("REF-UNKNOWN", "PAY-UNKNOWN", 70000, "unknown", 17);
  refund("REF-PROCESSING", "PAY-UNKNOWN", 90000, "processing", 17);
  const settlements = [
    {
      id: "SET-SUCCESS",
      provider,
      reference: "SIM-ST-1",
      from: at(14),
      to: at(16),
      expected: amount,
      settled: amount,
      fees: null,
      state: "settled" as const,
      settledAt: at(17),
      captureIds: ["CAP-PAY-RETRY"],
    },
    {
      id: "SET-DIFFERENCE",
      provider,
      reference: "SIM-ST-2",
      from: at(14),
      to: at(16),
      expected: amount,
      settled: 800000,
      fees: null,
      state: "review" as const,
      settledAt: at(17),
      captureIds: ["CAP-PAY-HISTORY"],
    },
    {
      id: "SET-PENDING",
      provider,
      reference: null,
      from: at(16),
      to: at(17),
      expected: null,
      settled: null,
      fees: null,
      state: "pending" as const,
      settledAt: null,
      captureIds: [],
    },
  ];
  const events = [
    ...payments.map((row) => ({
      id: `source-init-${row.id}`,
      targetId: row.id,
      kind: "initiated",
      at: row.initiatedAt,
      after: "initiated",
    })),
    ...payments
      .filter((row) => row.state !== "initiated")
      .map((row) => ({
        id: `source-update-${row.id}`,
        targetId: row.id,
        kind: row.state,
        at: row.updatedAt,
        after: row.state,
      })),
    ...refunds.map((row) => ({
      id: `source-refund-${row.id}`,
      targetId: row.id,
      kind: row.state,
      at: row.updatedAt,
      after: row.state,
    })),
    ...settlements
      .filter((row) => row.settledAt)
      .map((row) => ({
        id: `source-settlement-${row.id}`,
        targetId: row.id,
        kind: "settlement",
        at: row.settledAt ?? row.to,
        after: row.state,
      })),
  ].map((event) => ({
    ...event,
    actorId: null,
    actorName: null,
    before: null,
    reason: null,
    commandId: null,
  }));
  return {
    schema: 1,
    payments,
    captures,
    refunds,
    settlements,
    events,
    issues: [],
    notes: [],
    receipts: [],
  };
}
