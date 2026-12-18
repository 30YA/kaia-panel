import { availability, InventoryError, quantity } from "./model";

// Executable proposals for the future backend. Admin has no reservation commands.
export type ProposedHold = {
  quantity: number;
  status: "active" | "committed" | "released" | "expired" | "fulfilled";
};
export type ProposedStock = { onHand: number; reserved: number };
export function proposeHold(stock: ProposedStock, amount: number) {
  if (!quantity.safeParse(amount).success || amount === 0)
    throw new InventoryError("INVALID");
  if (amount > availability(stock.onHand, stock.reserved))
    throw new InventoryError("RESERVED");
  return {
    stock: { ...stock, reserved: stock.reserved + amount },
    hold: { quantity: amount, status: "active" } satisfies ProposedHold,
  };
}

export function proposeHoldTransition(
  stock: ProposedStock,
  hold: ProposedHold,
  action: "commit" | "release" | "expire" | "ship",
) {
  availability(stock.onHand, stock.reserved);
  if (!quantity.safeParse(hold.quantity).success || hold.quantity === 0)
    throw new InventoryError("INVALID");
  const terminal = {
    release: "released",
    expire: "expired",
    ship: "fulfilled",
  } as const;
  if (action === "commit") {
    if (hold.status === "committed") return { stock, hold };
    if (hold.status !== "active" || hold.quantity > stock.reserved)
      throw new InventoryError("STATE");
    return {
      stock,
      hold: { ...hold, status: "committed" } satisfies ProposedHold,
    };
  }
  if (hold.status === terminal[action]) return { stock, hold };
  if (
    hold.quantity > stock.reserved ||
    (action === "ship" ? hold.status !== "committed" : hold.status !== "active")
  )
    throw new InventoryError("STATE");
  return {
    stock: {
      onHand: stock.onHand - (action === "ship" ? hold.quantity : 0),
      reserved: stock.reserved - hold.quantity,
    },
    hold: { ...hold, status: terminal[action] },
  };
}
