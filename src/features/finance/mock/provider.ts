import type { Refund } from "../model";

// Synthetic adapter. No external traffic or selectable outcome.
export function simulateRefund(refund: Refund, attemptId: string) {
  const state =
    refund.paymentId === "PAY-UNKNOWN"
      ? "unknown"
      : refund.paymentId === "PAY-RETRY" && !refund.attempts.length
        ? "failed"
        : "succeeded";
  const evidence = {
    state,
    reference: state === "succeeded" ? `SIM-${attemptId}` : null,
  } as const;
  return refund.paymentId === "PAY-HISTORY" ? [evidence, evidence] : [evidence];
}
