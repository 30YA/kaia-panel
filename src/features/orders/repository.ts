import { OrderError, orderSchema, storeSchema } from "./model";
import seed from "./seed.json";

export const orderStorageKey = "kaia-admin:orders:v1";

// Separate synthetic orders support Finance exception and execution fixtures.
function financeScenarios() {
  const template = orderSchema.parse(
    seed.find(({ id }) => id === "demo-fulfillment-2"),
  );
  return ["duplicate", "mismatch", "retry", "unknown", "history", "cancelled"]
    .map((scenario) => {
      const id = `demo-finance-order-${scenario}`;
      const cancelled = scenario === "cancelled";
      return {
        ...template,
        id,
        number: `KA-FIN-${scenario.toUpperCase()}`,
        items: template.items.map((row) => ({ ...row, id: `${id}:item:1` })),
        customer: null,
        address: null,
        stage: "unfulfilled",
        orderStatus: cancelled ? "cancelled" : "completed",
        cancelledAt: cancelled ? "2026-12-16T08:30:00.000Z" : null,
        cancellation: cancelled
          ? {
              status: "executed",
              at: "2026-12-16T08:30:00.000Z",
              actor: "demo-owner",
              reason: "customer",
              note: "",
              financialFollowUp: true,
            }
          : null,
        inventoryEvidence: "unknown",
        finance: { ...template.finance, paid: 809000 },
        payment: {
          method: "mock-online",
          reference: `demo-finance-${scenario}`,
          verifiedAt: "2026-12-15T08:30:00.000Z",
        },
        events: [],
      };
    })
    .map((row) => orderSchema.parse(row));
}

export function loadOrderStore(storage: Pick<Storage, "getItem">) {
  if (process.env.NODE_ENV === "production")
    throw new OrderError("UNAVAILABLE");
  try {
    const current = storage.getItem(orderStorageKey);
    const store = storeSchema.parse(
      current === null ? { orders: seed, receipts: [] } : JSON.parse(current),
    );
    // Merge only new fixture IDs. Preserve earlier order revisions and receipts.
    const existing = new Set(store.orders.map(({ id }) => id));
    store.orders.push(
      ...financeScenarios().filter(({ id }) => !existing.has(id)),
    );
    return store;
  } catch {
    throw new OrderError("UNAVAILABLE");
  }
}
