import { permissions as p } from "../auth/authorization/permissions";
import {
  type Command,
  FinanceError,
  type FinanceState,
  type Issue,
  type Refund,
} from "./model";

export const commandPermissions = {
  request: p.refundsRequest,
  reviewRefund: p.refundsReview,
  approve: p.refundsApprove,
  reject: p.refundsReject,
  cancel: p.refundsCancel,
  execute: p.refundsExecute,
  retry: p.refundsRetry,
  reconcile: p.paymentsReconcile,
  reviewIssue: p.reconciliationReview,
  resolveIssue: p.reconciliationResolve,
  dismissIssue: p.reconciliationResolve,
  note: p.financeNotesCreate,
} satisfies Record<Command["type"], string>;

export const reserving = (state: Refund["state"]) =>
  state === "requested" ||
  state === "review" ||
  state === "approved" ||
  state === "processing" ||
  state === "unknown";

export function sum(values: readonly (number | null)[]): number | null {
  let total = 0;
  for (const value of values) {
    if (value === null || !Number.isSafeInteger(value + total)) return null;
    total += value;
  }
  return total;
}

export function capacity(
  state: FinanceState,
  paymentId: string,
  exclude?: string,
) {
  const captures = state.captures.filter(
    ({ attemptId }) => attemptId === paymentId,
  );
  const confirmed = captures.length === 1 ? captures[0].amount : null;
  const refunds = state.refunds.filter(
    (row) => row.paymentId === paymentId && row.id !== exclude,
  );
  const refunded = sum(
    refunds
      .filter((row) => row.state === "succeeded")
      .map(({ amount }) => amount),
  );
  const pending = sum(
    refunds.filter((row) => reserving(row.state)).map(({ amount }) => amount),
  );
  const remaining =
    confirmed !== null && refunded !== null && pending !== null
      ? confirmed - refunded - pending
      : null;
  const inconsistent =
    captures.length > 1 ||
    refunded === null ||
    pending === null ||
    (remaining !== null && remaining < 0);
  return {
    confirmed,
    refunded,
    pending,
    remaining: inconsistent ? null : remaining,
    net:
      confirmed !== null && refunded !== null && refunded <= confirmed
        ? confirmed - refunded
        : null,
    inconsistent,
  };
}

const refundTransitions = {
  reviewRefund: { from: ["requested"], to: "review" },
  approve: { from: ["review"], to: "approved" },
  reject: { from: ["requested", "review"], to: "rejected" },
  cancel: { from: ["requested", "review", "approved"], to: "cancelled" },
  execute: { from: ["approved"], to: "processing" },
  retry: { from: ["failed"], to: "processing" },
} satisfies Record<string, { from: Refund["state"][]; to: Refund["state"] }>;
export type RefundAction = keyof typeof refundTransitions;
export function isRefundAction(type: Command["type"]): type is RefundAction {
  return Object.hasOwn(refundTransitions, type);
}
export function refundTransition(
  row: Refund,
  type: RefundAction,
  actor: string,
): Refund["state"] {
  const transition = refundTransitions[type];
  if (!(transition.from as Refund["state"][]).includes(row.state))
    throw new FinanceError(row.state === "unknown" ? "UNKNOWN" : "STATE");
  if (type === "approve" && row.requesterId === actor)
    throw new FinanceError("SELF");
  return transition.to;
}
export function reviewTransition(
  issue: Issue,
  type: "reviewIssue" | "resolveIssue" | "dismissIssue",
): Issue["state"] {
  if (type === "reviewIssue" && issue.state === "open") return "review";
  if (type === "resolveIssue" && issue.state === "review") return "resolved";
  if (
    type === "dismissIssue" &&
    (issue.state === "review" || issue.state === "open")
  )
    return "dismissed";
  throw new FinanceError("STATE");
}

export function nextVersion(version: number) {
  if (!Number.isSafeInteger(version + 1))
    throw new FinanceError("INCONSISTENT");
  return version + 1;
}
