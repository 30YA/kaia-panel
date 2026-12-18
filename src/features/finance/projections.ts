import { normalizePersianSearch } from "../../core/utils/persian";
import { hasPermission } from "../auth/authorization/access";
import { permissions as p } from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import { encodeFinancialCsv } from "./csv";
import type {
  FinanceState,
  Issue,
  OrderEvidence,
  Payment,
  Refund,
  Settlement,
} from "./model";
import { reserving, sum } from "./policy";
import { dayInTehran, inPeriod, type Range, shiftDay } from "./reporting";

export const resourceGrants = {
  payments: p.paymentsRead,
  refunds: p.refundsRead,
  issues: p.reconciliationRead,
  settlements: p.settlementsRead,
} as const;
export type Resource = keyof typeof resourceGrants;
export type Query = Range & {
  search?: string;
  status?: string;
  type?: string;
  method?: string;
  provider?: string;
  reconciliation?: string;
  minimum?: number;
  maximum?: number;
  oldest?: boolean;
  page?: number;
  pageSize?: number;
};
export type Row = {
  id: string;
  at: string;
  status: string;
  orderId?: string;
  orderNumber?: string;
  customer?: string;
  amount: number | null;
  provider?: string;
  method?: string;
  reference?: string;
  paymentId?: string;
  type?: string;
  reconciliation?: string;
  reason?: string;
  requester?: string;
  approver?: string;
  succeededAt?: string | null;
  expected?: number | null;
  difference?: number | null;
  severity?: string;
};

export function relatedOrder(
  actor: AdminIdentity,
  order: OrderEvidence | undefined,
) {
  return order
    ? {
        id: order.id,
        number: order.number,
        payable: order.payable,
        status: order.status,
        customer: hasPermission(actor, p.ordersCustomerDetailsRead)
          ? order.customerName
          : null,
        link: hasPermission(actor, p.ordersRead),
      }
    : null;
}

function orderFields(actor: AdminIdentity, order: OrderEvidence | undefined) {
  return {
    orderId: order?.id,
    orderNumber: order?.number,
    customer: hasPermission(actor, p.ordersCustomerDetailsRead)
      ? (order?.customerName ?? undefined)
      : undefined,
  };
}

export function projections(
  actor: AdminIdentity,
  state: FinanceState,
  orders: OrderEvidence[],
  resource: Resource,
): Row[] {
  const reference = hasPermission(actor, p.paymentsSensitiveRead);
  const fields = (id: string | null | undefined) =>
    orderFields(
      actor,
      orders.find((order) => order.id === id),
    );
  switch (resource) {
    case "payments":
      return state.payments.map((row) => {
        const capture = state.captures.find(
          ({ attemptId }) => attemptId === row.id,
        );
        const issues = state.issues.filter(
          (issue) =>
            (issue.paymentId === row.id ||
              (row.orderId && issue.orderId === row.orderId)) &&
            issue.state !== "resolved" &&
            issue.state !== "dismissed",
        );
        return {
          id: row.id,
          ...fields(row.orderId),
          status: row.state,
          at: capture?.confirmedAt ?? row.initiatedAt,
          amount: capture?.amount ?? null,
          expected: row.requested,
          provider: row.provider,
          method: row.method,
          reconciliation: issues.length ? "review" : "clear",
          reference: reference ? (capture?.reference ?? undefined) : undefined,
        };
      });
    case "refunds":
      return state.refunds.map((row: Refund) => {
        const payment = state.payments.find(({ id }) => id === row.paymentId);
        return {
          id: row.id,
          ...fields(payment?.orderId),
          paymentId: row.paymentId,
          at: row.requestedAt,
          status: row.state,
          succeededAt: row.succeededAt,
          amount: row.amount,
          type: row.type,
          reason: row.reason,
          requester: row.requesterName,
          approver: row.approverId ?? undefined,
        };
      });
    case "issues":
      return state.issues.map((row: Issue) => ({
        id: row.id,
        ...fields(row.orderId),
        paymentId: row.paymentId ?? undefined,
        type: row.type,
        status: row.state,
        severity: row.severity,
        at: row.detectedAt,
        amount: row.actual,
        expected: row.expected,
        difference: difference(row.actual, row.expected),
      }));
    case "settlements":
      return state.settlements.map((row: Settlement) => ({
        id: row.id,
        provider: row.provider,
        reference: reference ? (row.reference ?? undefined) : undefined,
        status: row.state,
        at: row.settledAt ?? row.to,
        amount: row.settled,
        expected: row.expected,
        difference: difference(row.settled, row.expected),
      }));
  }
}
export const difference = (actual: number | null, expected: number | null) =>
  actual !== null && expected !== null ? actual - expected : null;

export function filterRows(rows: Row[], query: Query) {
  const term = normalizePersianSearch((query.search ?? "").slice(0, 100));
  return rows
    .filter((row) => {
      const amount =
        row.amount ??
        (row.status !== "confirmed" && row.method ? row.expected : null);
      return (
        (!term ||
          [
            row.id,
            row.orderNumber,
            row.reference,
            row.customer,
            row.paymentId,
            row.type,
            row.provider,
          ].some(
            (value) => value && normalizePersianSearch(value).includes(term),
          )) &&
        (!query.status ||
          query.status === row.status ||
          (query.status === "approval" &&
            ["requested", "review"].includes(row.status)) ||
          (query.status === "active" &&
            (row.succeededAt !== undefined
              ? [
                  "requested",
                  "review",
                  "approved",
                  "processing",
                  "unknown",
                ].includes(row.status)
              : ["open", "review"].includes(row.status)))) &&
        (!query.type || query.type === row.type) &&
        (!query.method || query.method === row.method) &&
        (!query.provider || query.provider === row.provider) &&
        (!query.reconciliation ||
          query.reconciliation === row.reconciliation) &&
        (query.minimum === undefined ||
          (amount != null && amount >= query.minimum)) &&
        (query.maximum === undefined ||
          (amount != null && amount <= query.maximum)) &&
        inPeriod(
          query.status === "succeeded" && row.succeededAt
            ? row.succeededAt
            : row.at,
          query,
        )
      );
    })
    .sort(
      (a, b) =>
        (query.oldest ? 1 : -1) * (Date.parse(a.at) - Date.parse(b.at)) ||
        a.id.localeCompare(b.id),
    );
}

export function csv(rows: Row[], resource: Resource) {
  const base = ["شناسه", "وضعیت", "تاریخ (UTC)"];
  const numeric = (row: Row) => [
    row.amount,
    row.expected ?? null,
    row.difference ?? null,
  ];
  const data = rows.map((row) => {
    const identity = [row.id, row.status, row.at];
    switch (resource) {
      case "payments":
        return [
          ...identity,
          row.orderNumber ?? null,
          row.provider ?? null,
          row.method ?? null,
          row.amount,
          row.expected ?? null,
          row.reconciliation ?? null,
        ];
      case "refunds":
        return [
          ...identity,
          row.orderNumber ?? null,
          row.paymentId ?? null,
          row.type ?? null,
          row.reason ?? null,
          row.amount,
        ];
      case "issues":
        return [
          ...identity,
          row.type ?? null,
          row.severity ?? null,
          ...numeric(row),
        ];
      case "settlements":
        return [...identity, row.provider ?? null, ...numeric(row)];
    }
    throw new Error("Unsupported export resource");
  });
  const columns = {
    payments: [
      "سفارش",
      "درگاه",
      "روش",
      "مبلغ تأییدشده (تومان)",
      "مبلغ درخواست (تومان)",
      "تطبیق",
    ],
    refunds: ["سفارش", "پرداخت", "نوع", "دلیل", "مبلغ (تومان)"],
    issues: [
      "نوع",
      "اهمیت",
      "مبلغ واقعی (تومان)",
      "مبلغ مورد انتظار (تومان)",
      "اختلاف (تومان)",
    ],
    settlements: [
      "درگاه",
      "مبلغ تسویه (تومان)",
      "مبلغ مورد انتظار (تومان)",
      "اختلاف (تومان)",
    ],
  };
  return encodeFinancialCsv([...base, ...columns[resource]], data);
}

export function report(state: FinanceState, range: Range) {
  const captures = state.captures.filter((row) =>
    inPeriod(row.confirmedAt, range),
  );
  const refunds = state.refunds.filter(
    (row) => row.state === "succeeded" && inPeriod(row.succeededAt, range),
  );
  const pending = state.refunds.filter(
    (row) => reserving(row.state) && inPeriod(row.requestedAt, range),
  );
  const attempts = state.payments.filter((row) =>
    inPeriod(row.initiatedAt, range),
  );
  const issues = state.issues.filter(
    (row) =>
      (row.state === "open" || row.state === "review") &&
      inPeriod(row.detectedAt, range),
  );
  const confirmed = sum(captures.map(({ amount }) => amount));
  const refunded = sum(refunds.map(({ amount }) => amount));
  const net =
    confirmed !== null &&
    refunded !== null &&
    Number.isSafeInteger(confirmed - refunded)
      ? confirmed - refunded
      : null;
  const trendDays = new Set([
    ...captures.map((row) => dayInTehran(row.confirmedAt)),
    ...refunds.flatMap((row) =>
      row.succeededAt ? [dayInTehran(row.succeededAt)] : [],
    ),
  ]);
  if (
    range.from &&
    range.to &&
    /^\d{4}-\d{2}-\d{2}$/.test(range.from) &&
    Number.isFinite(Date.parse(range.from)) &&
    Date.parse(range.to) - Date.parse(range.from) <= 90 * 86_400_000
  ) {
    for (let day = range.from; day <= range.to; day = shiftDay(day, 1))
      trendDays.add(day);
  }
  const trend = [...trendDays].sort().map((day) => ({
    day,
    paid: sum(
      captures
        .filter((row) => dayInTehran(row.confirmedAt) === day)
        .map(({ amount }) => amount),
    ),
    refunded: sum(
      refunds
        .filter(
          (row) => row.succeededAt && dayInTehran(row.succeededAt) === day,
        )
        .map(({ amount }) => amount),
    ),
  }));
  const outcomes = attempts.reduce<Partial<Record<Payment["state"], number>>>(
    (result, row) => {
      result[row.state] = (result[row.state] ?? 0) + 1;
      return result;
    },
    {},
  );
  const linkedOrders = new Set(
    state.payments
      .filter(
        (row) =>
          row.orderId && captures.some(({ attemptId }) => attemptId === row.id),
      )
      .map(({ orderId }) => orderId),
  );
  const pendingSettlements = state.settlements.filter(
    (row) => row.state === "pending" && inPeriod(row.to, range),
  );
  return {
    confirmed,
    refunded,
    net,
    pending: sum(pending.map(({ amount }) => amount)),
    pendingCount: pending.length,
    paymentReview: state.payments.filter(
      (payment) =>
        inPeriod(
          state.captures.find(({ attemptId }) => attemptId === payment.id)
            ?.confirmedAt ?? payment.initiatedAt,
          range,
        ) &&
        state.issues.some(
          (issue) =>
            (issue.state === "open" || issue.state === "review") &&
            (issue.paymentId === payment.id ||
              (payment.orderId && issue.orderId === payment.orderId)),
        ),
    ).length,
    issues: issues.length,
    pendingSettlement: sum(pendingSettlements.map(({ expected }) => expected)),
    orderCount: linkedOrders.size,
    transactionCount: captures.length,
    attemptCount: attempts.length,
    trend,
    outcomes,
  };
}

export function orderAmounts(state: FinanceState, order: OrderEvidence) {
  const attempts = state.payments.filter((row) => row.orderId === order.id);
  const ids = new Set(attempts.map(({ id }) => id));
  const captures = state.captures.filter((row) => ids.has(row.attemptId));
  const refunds = state.refunds.filter((row) => ids.has(row.paymentId));
  const confirmed = captures.length
    ? sum(captures.map(({ amount }) => amount))
    : order.recordedPaid;
  const refunded = captures.length
    ? sum(
        refunds
          .filter((row) => row.state === "succeeded")
          .map(({ amount }) => amount),
      )
    : null;
  const pending = captures.length
    ? sum(
        refunds
          .filter((row) => reserving(row.state))
          .map(({ amount }) => amount),
      )
    : null;
  const net =
    confirmed !== null && refunded !== null && refunded <= confirmed
      ? confirmed - refunded
      : null;
  return {
    confirmed,
    refunded,
    pending,
    net,
    followUp:
      order.followUp &&
      (net !== 0 ||
        state.issues.some(
          (row) =>
            row.orderId === order.id &&
            [
              "multiple",
              "amount",
              "refund_capacity",
              "unknown_refund",
            ].includes(row.type) &&
            row.state !== "resolved",
        )),
    attempts,
    captures,
    refunds,
  };
}
