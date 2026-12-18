import { hasPermission } from "../auth/authorization/access";
import {
  type Permission,
  permissions as p,
} from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import { simulateRefund } from "./mock/provider";
import {
  type Command,
  commandSchema,
  type Event,
  FinanceError,
  type FinanceState,
  type OrderEvidence,
  type Payment,
  type Refund,
} from "./model";
import {
  capacity,
  commandPermissions,
  isRefundAction,
  nextVersion,
  type RefundAction,
  refundTransition,
  reviewTransition,
} from "./policy";
import {
  csv,
  filterRows,
  orderAmounts,
  projections,
  type Query,
  type Resource,
  relatedOrder,
  report,
  resourceGrants,
} from "./projections";
import { evidenceBlocksRefund, reconcile } from "./reconciliation";
import { periodRange, type Range } from "./reporting";
import {
  persistFinance,
  readFinance,
  readOrderEvidence,
  type StoragePort,
} from "./repository";

type Actor = AdminIdentity | null;
type Runtime = {
  enabled: boolean;
  getStorage: () => StoragePort;
  now?: () => Date;
};
function get<T extends { id: string }>(rows: T[], id: string) {
  const match = rows.find((row) => row.id === id);
  if (!match) throw new FinanceError("NOT_FOUND");
  return match;
}
function assertVersion(row: { version: number }, version: number) {
  if (row.version !== version) throw new FinanceError("STALE");
}
function checkCapacity(
  state: FinanceState,
  order: OrderEvidence | undefined,
  payment: Payment,
  amount: number,
  exclude?: string,
) {
  const available = capacity(state, payment.id, exclude);
  if (available.inconsistent) throw new FinanceError("INCONSISTENT");
  if (
    payment.state !== "confirmed" ||
    available.confirmed === null ||
    available.remaining === null
  )
    throw new FinanceError("UNKNOWN");
  if (
    evidenceBlocksRefund(state, order, payment.id) ||
    state.refunds.some(
      (refund) =>
        refund.id !== exclude &&
        refund.paymentId === payment.id &&
        (refund.state === "unknown" || refund.state === "processing"),
    )
  )
    throw new FinanceError("EVIDENCE");
  if (amount > available.remaining) throw new FinanceError("CAPACITY");
  return available.remaining;
}
function allowedRefund(actor: AdminIdentity, row: Refund) {
  const actions: RefundAction[] = [
    "reviewRefund",
    "approve",
    "reject",
    "cancel",
    "execute",
    "retry",
  ];
  return actions.filter((type) => {
    if (!hasPermission(actor, commandPermissions[type])) return false;
    try {
      refundTransition(row, type, actor.id);
      return true;
    } catch {
      return false;
    }
  });
}
function eventLog(
  state: FinanceState,
  actor: AdminIdentity,
  commandId: string,
  at: string,
) {
  return (
    targetId: string,
    kind: string,
    before: string | null,
    after: string | null,
    reason: string | null = null,
  ) => {
    state.events.push({
      id: `FIN-E-${state.events.length + 1}`,
      targetId,
      kind,
      before,
      after,
      reason,
      actorId: actor.id,
      actorName: actor.displayName,
      at,
      commandId,
    });
  };
}

function syncIssues(
  state: FinanceState,
  orders: OrderEvidence[],
  at: string,
  event: ReturnType<typeof eventLog>,
) {
  const scanned = reconcile(state, orders, at);
  for (const row of scanned) {
    const prior = state.issues.find(({ id }) => id === row.id);
    // Material evidence changes re-open an acknowledged issue under the same ID.
    if (!prior || prior.evidence !== row.evidence || prior.state !== row.state)
      event(
        row.id,
        !prior || row.state === "open" ? "issueOpened" : "issueCleared",
        prior?.state ?? null,
        row.state,
      );
  }
  state.issues = scanned;
}
function timeline(actor: AdminIdentity, events: Event[], targets: string[]) {
  return events
    .filter(
      (event) =>
        targets.includes(event.targetId) &&
        (event.kind !== "note" || hasPermission(actor, p.financeNotesRead)),
    )
    .map((event) => ({
      ...event,
      reason: hasPermission(actor, p.financeNotesRead) ? event.reason : null,
    }))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

export function createFinanceService(runtime: Runtime) {
  function authorize(actor: Actor, permission: Permission) {
    if (!runtime.enabled || process.env.NODE_ENV === "production")
      throw new FinanceError("UNAVAILABLE");
    if (
      !actor ||
      !hasPermission(actor, p.financeRead) ||
      !hasPermission(actor, permission)
    )
      throw new FinanceError("FORBIDDEN");
    return actor;
  }
  function context() {
    try {
      const storage = runtime.getStorage();
      const state = readFinance(storage);
      const orders = readOrderEvidence(storage);
      const now = runtime.now?.() ?? new Date();
      return { storage, state, orders, now };
    } catch {
      throw new FinanceError("UNAVAILABLE");
    }
  }
  function read() {
    const data = context();
    data.state.issues = reconcile(
      data.state,
      data.orders,
      data.now.toISOString(),
    );
    return data;
  }
  function paymentDetail(
    actor: AdminIdentity,
    state: FinanceState,
    orders: OrderEvidence[],
    row: Payment,
  ) {
    const order = orders.find(({ id }) => id === row.orderId);
    const capture = state.captures.find(
      ({ attemptId }) => attemptId === row.id,
    );
    const settlements = hasPermission(actor, p.settlementsRead);
    const sensitive = hasPermission(actor, p.paymentsSensitiveRead);
    const refunds = hasPermission(actor, p.refundsRead)
      ? state.refunds.filter(({ paymentId }) => paymentId === row.id)
      : [];
    const amounts = capacity(state, row.id);
    const issues = state.issues.filter(
      (issue) =>
        issue.paymentId === row.id ||
        (row.orderId && issue.orderId === row.orderId),
    );
    let eligible = false;
    if (
      hasPermission(actor, p.refundsRequest) &&
      hasPermission(actor, p.refundsRead)
    ) {
      try {
        eligible = checkCapacity(state, order, row, 1) > 0;
      } catch {
        /* Missing evidence is displayed below. */
      }
    }
    const related = state.payments.filter(({ orderId, id }) =>
      orderId ? orderId === row.orderId : id === row.id,
    );
    return {
      payment: row,
      order: relatedOrder(actor, order),
      verification: capture ? "confirmed" : row.state,
      capture: capture
        ? {
            ...capture,
            reference: sensitive ? capture.reference : null,
            maskedIdentifier: sensitive ? capture.maskedIdentifier : null,
            settlementId: settlements ? capture.settlementId : null,
          }
        : null,
      settlement: settlements
        ? (state.settlements.find(({ id }) => id === capture?.settlementId)
            ?.id ?? null)
        : null,
      amounts,
      eligible,
      related,
      refunds: refunds.map(({ id, amount, state }) => ({ id, amount, state })),
      issues: hasPermission(actor, p.reconciliationRead)
        ? issues.map(({ id, type, state }) => ({ id, type, state }))
        : [],
      events: timeline(actor, state.events, [
        row.id,
        ...refunds.map(({ id }) => id),
        ...(hasPermission(actor, p.reconciliationRead)
          ? issues.map(({ id }) => id)
          : []),
        ...(settlements && capture?.settlementId ? [capture.settlementId] : []),
      ]),
      notes: hasPermission(actor, p.financeNotesRead)
        ? state.notes.filter(({ paymentId }) => paymentId === row.id)
        : [],
    };
  }
  return {
    async list(actor: Actor, resource: Resource, query: Query = {}) {
      const staff = authorize(actor, resourceGrants[resource]);
      const { state, orders } = read();
      const full = projections(staff, state, orders, resource);
      const rows = filterRows(full, query);
      const pageSize = [10, 20, 50, 100].includes(query.pageSize ?? 0)
        ? (query.pageSize ?? 10)
        : 10;
      const page = Math.max(
        1,
        Math.min(
          Number.isSafeInteger(query.page) ? (query.page ?? 1) : 1,
          Math.ceil(rows.length / pageSize),
        ),
      );
      return {
        items: rows.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        total: rows.length,
        providers: [
          ...new Set(
            full.flatMap((row) => (row.provider ? [row.provider] : [])),
          ),
        ],
      };
    },
    async export(actor: Actor, resource: Resource, query: Query = {}) {
      const staff = authorize(actor, p.financeExport);
      authorize(staff, resourceGrants[resource]);
      const { state, orders } = read();
      return csv(
        filterRows(projections(staff, state, orders, resource), query),
        resource,
      );
    },
    async overview(actor: Actor, query?: Range) {
      const staff = authorize(actor, p.financeSummaryRead);
      const { state, orders, now } = read();
      const range = query ?? periodRange("month", now);
      const queue = (resource: Resource, query: Query) =>
        hasPermission(staff, resourceGrants[resource])
          ? filterRows(
              projections(staff, state, orders, resource),
              query,
            ).slice(0, 5)
          : [];
      return {
        ...report(state, range),
        recent: queue("payments", range),
        review: queue("refunds", { ...range, status: "approval" }),
        open: queue("issues", { ...range, status: "active" }),
      };
    },
    async payment(actor: Actor, id: string) {
      const staff = authorize(actor, p.paymentsRead);
      const { state, orders } = read();
      return paymentDetail(staff, state, orders, get(state.payments, id));
    },
    async refund(actor: Actor, id: string) {
      const staff = authorize(actor, p.refundsRead);
      const { state, orders } = read();
      const row = get(state.refunds, id);
      const payment = get(state.payments, row.paymentId);
      const order = orders.find(({ id }) => id === payment.orderId);
      const sensitive = hasPermission(staff, p.paymentsSensitiveRead);
      return {
        refund: {
          ...row,
          explanation: hasPermission(staff, p.financeNotesRead)
            ? row.explanation
            : "",
          attempts: row.attempts.map((attempt) => ({
            ...attempt,
            reference: sensitive ? attempt.reference : null,
          })),
        },
        order: relatedOrder(staff, order),
        amounts: capacity(state, payment.id),
        allowed: allowedRefund(staff, row),
        paymentLink: hasPermission(staff, p.paymentsRead),
        events: timeline(staff, state.events, [row.id]),
      };
    },
    async issue(actor: Actor, id: string) {
      const staff = authorize(actor, p.reconciliationRead);
      const { state, orders } = read();
      const { evidence: _evidence, ...issue } = get(state.issues, id);
      return {
        issue,
        order: relatedOrder(
          staff,
          orders.find((row) => row.id === issue.orderId),
        ),
        paymentLink: hasPermission(staff, p.paymentsRead),
        events: timeline(staff, state.events, [id]),
      };
    },
    async settlement(actor: Actor, id: string) {
      const staff = authorize(actor, p.settlementsRead);
      const { state } = read();
      const row = get(state.settlements, id);
      return {
        ...row,
        reference: hasPermission(staff, p.paymentsSensitiveRead)
          ? row.reference
          : null,
        captures: state.captures
          .filter(({ id }) => row.captureIds.includes(id))
          .map(({ id, attemptId, amount }) => ({ id, attemptId, amount })),
        paymentLink: hasPermission(staff, p.paymentsRead),
      };
    },
    async order(actor: Actor, id: string) {
      const staff = authorize(actor, p.ordersRead);
      authorize(staff, p.financeSummaryRead);
      const { state, orders } = read();
      const order = get(orders, id);
      const { attempts, captures, refunds, ...amounts } = orderAmounts(
        state,
        order,
      );
      return {
        ...amounts,
        payable: order.payable,
        attempts: hasPermission(staff, p.paymentsRead)
          ? attempts.map((payment) => ({
              id: payment.id,
              state: payment.state,
              eligible: paymentDetail(staff, state, orders, payment).eligible,
            }))
          : [],
        captures: hasPermission(staff, p.paymentsRead)
          ? captures.map(({ id, attemptId, amount }) => ({
              id,
              attemptId,
              amount,
            }))
          : [],
        refunds: hasPermission(staff, p.refundsRead)
          ? refunds.map(({ id, state, amount }) => ({ id, state, amount }))
          : [],
        issues: hasPermission(staff, p.reconciliationRead)
          ? state.issues
              .filter((row) => row.orderId === id)
              .map(({ id, type, state }) => ({ id, type, state }))
          : [],
      };
    },
    async command(actor: Actor, input: Command) {
      const staff = authorize(actor, p.financeRead);
      const parsed = commandSchema.safeParse(input);
      if (!parsed.success)
        throw new FinanceError(
          input?.type === "request" ? "AMOUNT" : "INVALID",
        );
      const cmd = parsed.data;
      authorize(staff, commandPermissions[cmd.type]);
      if (cmd.type === "request" || isRefundAction(cmd.type))
        authorize(staff, p.refundsRead);
      if (cmd.type === "request" || cmd.type === "note")
        authorize(staff, p.paymentsRead);
      if (
        cmd.type === "reconcile" ||
        cmd.type === "reviewIssue" ||
        cmd.type === "resolveIssue" ||
        cmd.type === "dismissIssue"
      )
        authorize(staff, p.reconciliationRead);
      const { storage, state, orders, now } = context();
      const key = JSON.stringify([staff.id, cmd.commandId]);
      const fingerprint = JSON.stringify(cmd);
      const receipt = state.receipts.find((row) => row.key === key);
      if (receipt) {
        if (receipt.fingerprint !== fingerprint)
          throw new FinanceError("DUPLICATE");
        return { targetId: receipt.targetId };
      }
      const at = now.toISOString();
      const event = eventLog(state, staff, cmd.commandId, at);
      syncIssues(state, orders, at, event);
      const targetId = apply(state, orders, cmd, staff, at, event);
      syncIssues(state, orders, at, event);
      state.receipts.push({ key, fingerprint, targetId });
      persistFinance(storage, state);
      return { targetId };
    },
  };
}

function apply(
  state: FinanceState,
  orders: OrderEvidence[],
  cmd: Command,
  staff: AdminIdentity,
  at: string,
  event: ReturnType<typeof eventLog>,
) {
  if (cmd.type === "reconcile") return "reconciliation";
  if (cmd.type === "request" || cmd.type === "note") {
    const payment = get(state.payments, cmd.targetId);
    assertVersion(payment, cmd.version);
    if (cmd.type === "note") {
      const id = `FIN-N-${state.notes.length + 1}`;
      state.notes.push({
        id,
        paymentId: payment.id,
        author: staff.displayName,
        at,
        text: cmd.text,
      });
      payment.version = nextVersion(payment.version);
      event(payment.id, "note", null, null);
      return id;
    }
    const available = checkCapacity(
      state,
      orders.find(({ id }) => id === payment.orderId),
      payment,
      cmd.amount,
    );
    const confirmed = capacity(state, payment.id).confirmed;
    if (
      cmd.refundType === "full"
        ? cmd.amount !== available || available !== confirmed
        : cmd.amount >= (confirmed ?? 0)
    )
      throw new FinanceError("AMOUNT");
    if (
      (cmd.reason === "other" || cmd.reason === "agreement") &&
      !cmd.explanation
    )
      throw new FinanceError("INVALID");
    const id = `REF-${payment.id}-${nextVersion(payment.version)}`;
    state.refunds.push({
      id,
      paymentId: payment.id,
      amount: cmd.amount,
      type: cmd.refundType,
      reason: cmd.reason,
      explanation: cmd.explanation,
      requestedAt: at,
      updatedAt: at,
      succeededAt: null,
      state: "requested",
      requesterId: staff.id,
      requesterName: staff.displayName,
      reviewerId: null,
      approverId: null,
      approvedAt: null,
      attempts: [],
      version: 1,
    });
    payment.version = nextVersion(payment.version);
    event(id, "request", null, "requested");
    return id;
  }
  if (
    cmd.type === "reviewIssue" ||
    cmd.type === "resolveIssue" ||
    cmd.type === "dismissIssue"
  ) {
    const issue = get(state.issues, cmd.targetId);
    assertVersion(issue, cmd.version);
    const next = reviewTransition(issue, cmd.type);
    event(issue.id, cmd.type, issue.state, next, cmd.reason);
    issue.state = next;
    issue.reviewerId = staff.id;
    issue.version = nextVersion(issue.version);
    return issue.id;
  }
  const refund = get(state.refunds, cmd.targetId);
  assertVersion(refund, cmd.version);
  const payment = get(state.payments, refund.paymentId);
  const from = refund.state;
  const next = refundTransition(refund, cmd.type, staff.id);
  if (cmd.type === "execute" || cmd.type === "retry") {
    checkCapacity(
      state,
      orders.find(({ id }) => id === payment.orderId),
      payment,
      refund.amount,
      refund.id,
    );
    const attemptId = `${refund.id}-X${refund.attempts.length + 1}`;
    const outcomes = simulateRefund(refund, attemptId);
    refund.attempts.push({
      id: attemptId,
      actorId: staff.id,
      startedAt: at,
      finishedAt: null,
      reference: null,
      state: "processing",
    });
    event(refund.id, cmd.type, from, "processing");
    for (const outcome of outcomes) {
      const attempt = refund.attempts.find(({ id }) => id === attemptId);
      if (!attempt || attempt.state !== "processing") continue;
      Object.assign(attempt, { ...outcome, finishedAt: at });
      refund.state = outcome.state;
      refund.succeededAt = outcome.state === "succeeded" ? at : null;
      event(refund.id, `outcome-${outcome.state}`, "processing", outcome.state);
    }
  } else {
    refund.state = next;
    if (cmd.type === "reviewRefund") refund.reviewerId = staff.id;
    if (cmd.type === "approve") {
      checkCapacity(
        state,
        orders.find(({ id }) => id === payment.orderId),
        payment,
        refund.amount,
        refund.id,
      );
      refund.approverId = staff.id;
      refund.approvedAt = at;
    }
    event(refund.id, cmd.type, from, next, "reason" in cmd ? cmd.reason : null);
  }
  refund.version = nextVersion(refund.version);
  refund.updatedAt = at;
  payment.version = nextVersion(payment.version);
  return refund.id;
}

export const finance = createFinanceService({
  enabled:
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test",
  getStorage: () => window.sessionStorage,
});
export { financeKey } from "./query-keys";
