import type { FinanceState, Issue, OrderEvidence } from "./model";
import { capacity, nextVersion, sum } from "./policy";

export function reconcile(
  state: FinanceState,
  orders: OrderEvidence[],
  now: string,
) {
  const found = new Map<string, Issue>();
  function add(
    type: Issue["type"],
    key: string,
    detectedAt: string,
    evidence: string,
    orderId: string | null,
    paymentId: string | null,
    expected: number | null,
    actual: number | null,
    kind: Issue["kind"] = "discrepancy",
  ) {
    const id = `${type}:${key}`;
    const existing = state.issues.find((row) => row.id === id);
    if (existing?.evidence === evidence) {
      found.set(id, existing);
      return;
    }
    found.set(id, {
      id,
      type,
      kind,
      evidence,
      detectedAt: existing ? now : detectedAt,
      orderId,
      paymentId,
      expected,
      actual,
      severity:
        kind === "discrepancy" || type === "unknown_refund"
          ? "critical"
          : "warning",
      state: "open",
      reviewerId: null,
      version: existing ? nextVersion(existing.version) : 1,
    });
  }
  for (const order of orders) {
    const attempts = state.payments.filter((row) => row.orderId === order.id);
    const ids = new Set(attempts.map(({ id }) => id));
    const captures = state.captures.filter((row) => ids.has(row.attemptId));
    const total = captures.length
      ? sum(captures.map(({ amount }) => amount))
      : null;
    const refunded = sum(
      state.refunds
        .filter((row) => ids.has(row.paymentId) && row.state === "succeeded")
        .map(({ amount }) => amount),
    );
    if (order.paid && total === null)
      add(
        "missing_payment",
        order.id,
        order.at,
        "missing",
        order.id,
        null,
        order.payable,
        null,
        "missing",
      );
    if (captures.length > 1)
      add(
        "multiple",
        order.id,
        captures.at(-1)?.confirmedAt ?? order.at,
        captures
          .map(({ id }) => id)
          .sort()
          .join("|"),
        order.id,
        null,
        order.payable,
        total,
      );
    if (total !== null && order.payable !== null && total !== order.payable)
      add(
        "amount",
        order.id,
        captures[0].confirmedAt,
        `${order.payable}:${total}`,
        order.id,
        captures[0].attemptId,
        order.payable,
        total,
      );
    if (order.followUp && (total === null || refunded !== total))
      add(
        "cancellation",
        order.id,
        order.at,
        `${total}:${refunded}`,
        order.id,
        captures[0]?.attemptId ?? null,
        total,
        refunded,
        "investigation",
      );
  }
  for (const payment of state.payments) {
    const captures = state.captures.filter(
      (row) => row.attemptId === payment.id,
    );
    for (const capture of captures) {
      if (!orders.some(({ id }) => id === payment.orderId))
        add(
          "unmatched",
          payment.id,
          capture.confirmedAt,
          capture.id,
          null,
          payment.id,
          null,
          capture.amount,
        );
      const duplicates = state.captures.filter(
        (row) =>
          row.reference === capture.reference &&
          state.payments.some(
            (attempt) =>
              attempt.id === row.attemptId &&
              attempt.provider === payment.provider,
          ),
      );
      if (capture.reference && duplicates.length > 1) {
        const ids = duplicates.map(({ id }) => id).sort();
        if (capture.id === ids[0])
          add(
            "duplicate_reference",
            capture.id,
            capture.confirmedAt,
            ids.join("|"),
            payment.orderId,
            payment.id,
            null,
            capture.amount,
          );
      }
    }
    if (payment.state === "unknown")
      add(
        "verification",
        payment.id,
        payment.updatedAt,
        payment.state,
        payment.orderId,
        payment.id,
        payment.requested,
        null,
        "investigation",
      );
    const amounts = capacity(state, payment.id);
    if (amounts.inconsistent)
      add(
        "refund_capacity",
        payment.id,
        payment.updatedAt,
        `${amounts.confirmed}:${amounts.refunded}:${amounts.pending}`,
        payment.orderId,
        payment.id,
        amounts.confirmed,
        sum([amounts.refunded, amounts.pending]),
      );
  }
  for (const refund of state.refunds.filter((row) => row.state === "unknown")) {
    const payment = state.payments.find(({ id }) => id === refund.paymentId);
    add(
      "unknown_refund",
      refund.id,
      refund.updatedAt,
      refund.attempts.at(-1)?.id ?? refund.id,
      payment?.orderId ?? null,
      refund.paymentId,
      refund.amount,
      null,
      "investigation",
    );
  }
  for (const row of state.settlements) {
    if (
      row.settled !== null &&
      row.expected !== null &&
      row.settled !== row.expected
    )
      add(
        "settlement_amount",
        row.id,
        row.settledAt ?? row.to,
        `${row.expected}:${row.settled}`,
        null,
        null,
        row.expected,
        row.settled,
      );
    if (
      row.expected === null ||
      (row.state === "settled" &&
        (row.settled === null || !row.reference || !row.settledAt)) ||
      row.captureIds.some(
        (id) =>
          !state.captures.some(
            (capture) => capture.id === id && capture.settlementId === row.id,
          ),
      )
    )
      add(
        "settlement_missing",
        row.id,
        row.to,
        `${row.expected}:${row.settled}:${row.captureIds.length}`,
        null,
        null,
        row.expected,
        row.settled,
        "missing",
      );
  }
  for (const prior of state.issues) {
    if (found.has(prior.id)) continue;
    found.set(
      prior.id,
      prior.state === "resolved" || prior.state === "dismissed"
        ? prior
        : { ...prior, state: "resolved", version: nextVersion(prior.version) },
    );
  }
  return [...found.values()];
}

export function evidenceBlocksRefund(
  state: FinanceState,
  order: OrderEvidence | undefined,
  paymentId: string,
) {
  const captures = state.captures.filter(
    ({ attemptId }) => attemptId === paymentId,
  );
  if (!order || captures.length !== 1) return true;
  const capture = captures[0];
  const siblings = new Set(
    state.payments
      .filter((row) => row.orderId === order.id)
      .map(({ id }) => id),
  );
  const provider = state.payments.find(({ id }) => id === paymentId)?.provider;
  return (
    order.payable === null ||
    capture.amount !== order.payable ||
    state.captures.filter(({ attemptId }) => siblings.has(attemptId)).length !==
      1 ||
    Boolean(
      capture.reference &&
        state.captures.some(
          (row) =>
            row.id !== capture.id &&
            row.reference === capture.reference &&
            state.payments.some(
              (attempt) =>
                attempt.id === row.attemptId && attempt.provider === provider,
            ),
        ),
    )
  );
}
