import { loadOrderStore } from "../orders/repository";
import { financeFixtures } from "./mock/fixtures";
import {
  FinanceError,
  type FinanceState,
  financeSchema,
  type OrderEvidence,
} from "./model";

export const financeStorageKey = "kaia-admin:finance:v1";
export type StoragePort = Pick<Storage, "getItem" | "setItem">;

export function readFinance(storage: StoragePort) {
  if (process.env.NODE_ENV === "production")
    throw new FinanceError("UNAVAILABLE");
  try {
    const saved = storage.getItem(financeStorageKey);
    return financeSchema.parse(
      saved === null ? financeFixtures() : JSON.parse(saved),
    );
  } catch {
    throw new FinanceError("UNAVAILABLE");
  }
}
export function persistFinance(storage: StoragePort, state: FinanceState) {
  try {
    const accepted = financeSchema.parse(state);
    storage.setItem(financeStorageKey, JSON.stringify(accepted));
  } catch {
    throw new FinanceError("UNAVAILABLE");
  }
}
export function readOrderEvidence(storage: StoragePort): OrderEvidence[] {
  try {
    return loadOrderStore(storage).orders.map((order) => ({
      id: order.id,
      number: order.number,
      customerName: order.customer?.displayName ?? null,
      payable: order.finance.total,
      recordedPaid: order.finance.paid,
      paid: order.paymentStatus === "paid",
      status: order.orderStatus,
      followUp: Boolean(
        order.cancellation?.status === "executed" &&
          order.cancellation.financialFollowUp,
      ),
      at: order.cancelledAt ?? order.updatedAt,
    }));
  } catch {
    throw new FinanceError("UNAVAILABLE");
  }
}
