import { hasPermission } from "../auth/authorization/access";
import { permissions as p } from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import {
  type Action,
  financialMismatch,
  type Order,
  type OrderError,
} from "./model";

export type Commitment = "unknown" | "linked" | "blocked" | "mock_pre_settled";
export const actionPermissions = {
  start: p.ordersProcess,
  pick: p.ordersPick,
  pack: p.ordersPack,
  ship: p.ordersShip,
  updateShipment: p.shipmentsUpdate,
  deliver: p.shipmentsDeliveryConfirm,
  requestCancel: p.ordersCancelRequest,
  cancel: p.ordersCancel,
  note: p.ordersNotesCreate,
  issue: p.ordersProcess,
  resolveIssue: p.ordersProcess,
};
const actions = Object.keys(actionPermissions) as Action[];

export function actionBlock(
  actor: AdminIdentity | null,
  order: Order,
  action: Action,
  commitment: Commitment,
): OrderError["code"] | null {
  if (
    !hasPermission(actor, p.ordersRead) ||
    !hasPermission(actor, actionPermissions[action])
  )
    return "FORBIDDEN";
  if (action === "note") return null;
  if (order.orderStatus !== "confirmed") return "STATE";
  const dispatched =
    order.stage === "shipped" ||
    order.stage === "delivered" ||
    Boolean(order.shipment);
  if (action === "requestCancel" || action === "cancel") {
    if (dispatched || (action === "requestCancel" && order.cancellation))
      return "STATE";
    if (
      action === "cancel" &&
      (!order.cancellation || commitment !== "mock_pre_settled")
    )
      return order.cancellation ? "COMMITMENT" : "STATE";
    return null;
  }
  if (action === "issue" || action === "resolveIssue") return null;
  if (action === "deliver" || action === "updateShipment")
    return order.shipment?.status === "shipped" && order.stage === "shipped"
      ? null
      : "STATE";
  if (
    order.cancellation ||
    (order.issues.some((issue) => issue.resolvedAt === null) &&
      (action === "pack" || action === "ship"))
  )
    return "BLOCKED";
  if (order.paymentStatus !== "paid") return "PAYMENT";
  if (financialMismatch(order)) return "BLOCKED";
  if (
    commitment === "unknown" ||
    commitment === "blocked" ||
    (action === "ship" && commitment !== "mock_pre_settled")
  )
    return "COMMITMENT";
  if (action === "start") return order.stage === "unfulfilled" ? null : "STATE";
  if (action === "pick")
    return order.stage === "processing" || order.stage === "picking"
      ? null
      : "STATE";
  if (action === "pack") {
    if (order.stage !== "picking") return "STATE";
    return order.address?.recipient.trim() &&
      order.address.address.trim() &&
      order.address.city.trim() &&
      order.address.province.trim() &&
      order.shipping &&
      order.items.every((item) => order.picked[item.id] === item.quantity)
      ? null
      : "BLOCKED";
  }
  return order.stage === "packed" && !dispatched ? null : "STATE";
}

export function allowedActions(
  actor: AdminIdentity | null,
  order: Order,
  commitment: Commitment,
) {
  return actions.filter(
    (action) => actionBlock(actor, order, action, commitment) === null,
  );
}

export type QueueStage = "ready" | "preparing" | "pack" | "ship" | "blocked";

export function queueStage(
  order: Order,
  commitment: Commitment,
): QueueStage | null {
  if (
    order.stage === "shipped" ||
    order.stage === "delivered" ||
    order.orderStatus !== "confirmed"
  )
    return null;
  if (
    order.paymentStatus !== "paid" ||
    financialMismatch(order) ||
    order.cancellation ||
    order.issues.some((issue) => !issue.resolvedAt) ||
    commitment === "unknown" ||
    commitment === "blocked" ||
    (order.stage === "packed" && commitment !== "mock_pre_settled")
  )
    return "blocked";
  if (order.stage === "unfulfilled") return "ready";
  if (order.stage === "packed") return "ship";
  return order.stage === "picking" &&
    order.items.every((item) => order.picked[item.id] === item.quantity)
    ? "pack"
    : "preparing";
}
