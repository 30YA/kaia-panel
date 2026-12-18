import { normalizePersianSearch } from "../../core/utils/persian";
import { hasPermission } from "../auth/authorization/access";
import {
  type Permission,
  permissions as p,
} from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import { holdsStock, type InventorySnapshot } from "../inventory/model";
import { readInventory } from "../inventory/storage";
import { readSnapshot } from "../products/snapshot";
import {
  type Action,
  commandSchema,
  financialMismatch,
  type Order,
  type OrderCommand,
  OrderError,
} from "./model";
import {
  actionBlock,
  actionPermissions,
  allowedActions,
  type Commitment,
  queueStage,
} from "./policy";
import { loadOrderStore, orderStorageKey } from "./repository";

export { orderStorageKey };

type Actor = AdminIdentity | null;
type Runtime = {
  enabled: boolean;
  getStorage: () => Pick<Storage, "getItem" | "setItem">;
  now?: () => Date;
};
type Store = ReturnType<typeof loadOrderStore>;
type DateRange = { from?: string; to?: string };
type Page = { page?: number; pageSize?: number };
export type OrderQuery = DateRange &
  Page & {
    search?: string;
    status?: Order["orderStatus"];
    payment?: Order["paymentStatus"];
    stage?: Order["stage"];
    shipping?: string;
    oldest?: boolean;
    queue?: boolean;
    lane?: NonNullable<ReturnType<typeof queueStage>>;
  };
export type ShipmentQuery = DateRange &
  Page & {
    search?: string;
    carrier?: string;
    status?: "shipped" | "delivered";
  };
type InventoryEvidence = {
  state: Commitment;
  items: {
    itemId: string;
    variantId: string | null;
    required: number;
    held: number | null;
    references: string[];
  }[];
};

function authorize(runtime: Runtime, actor: Actor, permission: Permission) {
  if (!runtime.enabled || process.env.NODE_ENV === "production")
    throw new OrderError("UNAVAILABLE");
  if (!actor || !hasPermission(actor, permission))
    throw new OrderError("FORBIDDEN");
  return actor;
}

function paginate<T>(rows: T[], query: Page) {
  const size =
    [10, 20, 50, 100].find((value) => value === query.pageSize) ?? 10;
  const page = Math.max(
    1,
    Math.min(
      Number.isSafeInteger(query.page) ? (query.page ?? 1) : 1,
      Math.ceil(rows.length / size),
    ),
  );
  return {
    items: rows.slice((page - 1) * size, page * size),
    total: rows.length,
    page,
    pageSize: size,
  };
}
function searchMatches(
  search: string | undefined,
  values: (string | null | undefined)[],
) {
  const term = normalizePersianSearch((search ?? "").slice(0, 100));
  return (
    !term ||
    values.some(
      (value) => value && normalizePersianSearch(value).includes(term),
    )
  );
}
function inRange(at: string, range: DateRange) {
  const instant = Date.parse(at);
  return (
    (!range.from || instant >= Date.parse(range.from)) &&
    (!range.to || instant <= Date.parse(range.to))
  );
}

export function orderCommitment(
  order: Order,
  inventory: InventorySnapshot | null,
): InventoryEvidence {
  const items = order.items.map((item) => {
    const actual =
      inventory?.reservations.filter(
        (row) =>
          row.variantId === item.variantId &&
          row.referenceId === order.id &&
          holdsStock(row),
      ) ?? [];
    const stock = item.variantId
      ? inventory?.records[item.variantId]
      : undefined;
    const total = inventory?.reservations
      .filter((row) => row.variantId === item.variantId && holdsStock(row))
      .reduce((sum, row) => sum + row.quantity, 0);
    return {
      itemId: item.id,
      variantId: item.variantId,
      required: item.quantity,
      held:
        actual.length && stock?.reserved === total
          ? actual.reduce((sum, row) => sum + row.quantity, 0)
          : null,
      references: actual.map(({ id }) => id),
    };
  });
  const grouped = new Map<string, number>();
  for (const item of items) {
    if (item.variantId)
      grouped.set(
        item.variantId,
        (grouped.get(item.variantId) ?? 0) + item.required,
      );
  }
  const supplied =
    items.some((item) => item.references.length > 0) ||
    Boolean(
      inventory?.reservations.some(
        (row) => row.referenceId === order.id && holdsStock(row),
      ),
    );
  if (order.inventoryEvidence === "mock_pre_settled" && !supplied && inventory)
    return { state: "mock_pre_settled", items };
  if (!supplied) return { state: "unknown", items };
  const exact = inventory?.reservations.every(
    (row) =>
      row.referenceId !== order.id ||
      !holdsStock(row) ||
      grouped.has(row.variantId),
  );
  return {
    state:
      exact &&
      items.every(
        (item) => item.variantId && item.held === grouped.get(item.variantId),
      )
        ? "linked"
        : "blocked",
    items,
  };
}

function listRow(actor: AdminIdentity, order: Order, commitment: Commitment) {
  const units = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return {
    id: order.id,
    number: order.number,
    customer: hasPermission(actor, p.ordersCustomerDetailsRead)
      ? (order.customer?.displayName ?? null)
      : null,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    units: Number.isSafeInteger(units) ? units : null,
    total: order.finance.total,
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    stage: order.stage,
    shipping: order.shipping,
    commitment,
    queue: queueStage(order, commitment),
    allowed: allowedActions(actor, order, commitment),
  };
}
function project(
  actor: AdminIdentity,
  order: Order,
  evidence: InventoryEvidence,
  existingProducts: readonly string[],
) {
  const privateFields = hasPermission(actor, p.ordersCustomerDetailsRead);
  const allowNotes = hasPermission(actor, p.ordersNotesRead);
  const {
    customer,
    customerId,
    address,
    notes,
    shipment,
    payment,
    events,
    cancellation,
    issues,
    items,
    ...publicOrder
  } = order;
  return {
    ...publicOrder,
    items,
    customer: privateFields ? customer : null,
    customerId: privateFields ? customerId : null,
    address: privateFields ? address : null,
    notes: allowNotes ? notes : [],
    issues:
      allowNotes || hasPermission(actor, p.ordersProcess)
        ? issues
        : issues.map((issue) => ({ ...issue, note: "", resolution: null })),
    shipment: hasPermission(actor, p.shipmentsRead) ? shipment : null,
    payment: {
      ...payment,
      reference: hasPermission(actor, p.paymentsSensitiveRead)
        ? payment.reference
        : null,
    },
    events: allowNotes ? events : events.filter(({ kind }) => kind !== "note"),
    cancellation: cancellation
      ? {
          ...cancellation,
          note:
            hasPermission(actor, p.ordersCancel) ||
            hasPermission(actor, p.ordersCancelRequest)
              ? cancellation.note
              : "",
        }
      : null,
    evidence,
    allowed: allowedActions(actor, order, evidence.state),
    inconsistent: financialMismatch(order),
    existingProducts: hasPermission(actor, p.productsRead)
      ? existingProducts
      : [],
  };
}

export function createOrderService(runtime: Runtime) {
  function context(storage: ReturnType<Runtime["getStorage"]>) {
    let inventory: InventorySnapshot | null = null;
    let products: string[] = [];
    try {
      inventory = readInventory(storage);
    } catch {
      /* Missing evidence fails closed. */
    }
    try {
      products = readSnapshot(storage).products.map(({ id }) => id);
    } catch {
      /* Historical snapshots still resolve. */
    }
    return { inventory, products };
  }
  function find(data: Store, id: string) {
    const row = data.orders.find((order) => order.id === id);
    if (!row) throw new OrderError("NOT_FOUND");
    return row;
  }

  return {
    async list(actor: Actor, query: OrderQuery = {}) {
      const staff = authorize(runtime, actor, p.ordersRead);
      if (query.queue) authorize(runtime, actor, p.ordersProcess);
      const storage = runtime.getStorage();
      const { orders } = loadOrderStore(storage);
      const { inventory } = context(storage);
      const rows = orders
        .filter(
          (order) =>
            inRange(order.createdAt, query) &&
            (!query.status || order.orderStatus === query.status) &&
            (!query.payment || order.paymentStatus === query.payment) &&
            (!query.stage || order.stage === query.stage) &&
            (!query.shipping || order.shipping?.id === query.shipping) &&
            searchMatches(query.search, [
              order.id,
              order.number,
              ...order.items.flatMap((item) => [item.name, item.sku]),
              ...(hasPermission(staff, p.ordersCustomerDetailsRead)
                ? [
                    order.customer?.displayName,
                    order.customer?.phone,
                    order.address?.phone,
                  ]
                : []),
              hasPermission(staff, p.shipmentsRead)
                ? order.shipment?.tracking
                : null,
            ]),
        )
        .map((order) =>
          listRow(staff, order, orderCommitment(order, inventory).state),
        )
        .filter(
          (row) =>
            (!query.queue || row.queue !== null) &&
            (!query.lane || query.lane === row.queue),
        );
      rows.sort(
        (a, b) =>
          ((query.oldest ?? query.queue) ? 1 : -1) *
            a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
      );
      return {
        ...paginate(rows, query),
        shippingMethods: [
          ...new Map(
            orders.flatMap(({ shipping }) =>
              shipping ? [[shipping.id, shipping.title]] : [],
            ),
          ).entries(),
        ],
        stats: {
          total: rows.length,
          ready: rows.filter((row) => row.queue === "ready").length,
          preparing: rows.filter(
            (row) => row.queue === "preparing" || row.queue === "pack",
          ).length,
          readyToShip: rows.filter((row) => row.queue === "ship").length,
          shipped: rows.filter((row) => row.stage === "shipped").length,
          cancelled: rows.filter((row) => row.orderStatus === "cancelled")
            .length,
          blocked: rows.filter((row) => row.queue === "blocked").length,
        },
      };
    },
    async get(actor: Actor, id: string) {
      const staff = authorize(runtime, actor, p.ordersRead);
      const storage = runtime.getStorage();
      const row = find(loadOrderStore(storage), id);
      const { inventory, products } = context(storage);
      return project(staff, row, orderCommitment(row, inventory), products);
    },
    async shipments(actor: Actor, query: ShipmentQuery = {}) {
      authorize(runtime, actor, p.ordersRead);
      authorize(runtime, actor, p.shipmentsRead);
      const data = loadOrderStore(runtime.getStorage());
      const rows = data.orders.flatMap((row) =>
        row.shipment ? [{ ...row.shipment, orderNumber: row.number }] : [],
      );
      const items = rows.filter(
        (row) =>
          inRange(row.shippedAt, query) &&
          (!query.carrier || row.carrier === query.carrier) &&
          (!query.status || row.status === query.status) &&
          searchMatches(query.search, [
            row.number,
            row.orderNumber,
            row.tracking,
            row.carrier,
          ]),
      );
      items.sort(
        (a, b) =>
          b.shippedAt.localeCompare(a.shippedAt) || a.id.localeCompare(b.id),
      );
      return {
        ...paginate(items, query),
        carriers: [
          ...new Set(rows.flatMap(({ carrier }) => (carrier ? [carrier] : []))),
        ],
      };
    },
    async print(actor: Actor, id: string, kind: "picking" | "packing") {
      authorize(runtime, actor, p.ordersRead);
      authorize(runtime, actor, p.ordersPrint);
      if (kind === "packing")
        authorize(runtime, actor, p.ordersCustomerDetailsRead);
      const order = find(loadOrderStore(runtime.getStorage()), id);
      if (kind === "packing" && !order.address) throw new OrderError("BLOCKED");
      return {
        number: order.number,
        address: kind === "packing" ? order.address : null,
        items: order.items.map((it) => ({
          id: it.id,
          name: it.name,
          sku: it.sku,
          color: it.color,
          size: it.size,
          quantity: it.quantity,
          picked: kind === "picking" ? (order.picked[it.id] ?? 0) : null,
        })),
      };
    },
    async command(actor: Actor, id: string, input: OrderCommand) {
      const staff = authorize(runtime, actor, p.ordersRead);
      const parsed = commandSchema.safeParse(input);
      if (!parsed.success) throw new OrderError("INVALID");
      const fields = parsed.data;
      authorize(runtime, staff, actionPermissions[fields.type]);
      const storage = runtime.getStorage();
      const data = loadOrderStore(storage);
      const ctx = context(storage);
      const key = JSON.stringify([staff.id, fields.commandId]);
      const fingerprint = JSON.stringify([id, fields]);
      const receipt = data.receipts.find((entry) => entry.key === key);
      if (receipt) {
        if (receipt.fingerprint !== fingerprint)
          throw new OrderError("DUPLICATE");
        return project(
          staff,
          receipt.result,
          orderCommitment(receipt.result, ctx.inventory),
          ctx.products,
        );
      }
      const previous = find(data, id);
      if (previous.version !== fields.version) throw new OrderError("STALE");
      const evidence = orderCommitment(previous, ctx.inventory);
      const blocked = actionBlock(staff, previous, fields.type, evidence.state);
      if (blocked) throw new OrderError(blocked);
      const at = (runtime.now?.() ?? new Date()).toISOString();
      const next = apply(previous, fields, staff.id, at, data.orders);
      data.orders = data.orders.map((order) =>
        order.id === id ? next : order,
      );
      data.receipts.push({ key, fingerprint, result: next });
      try {
        storage.setItem(orderStorageKey, JSON.stringify(data));
      } catch {
        throw new OrderError("UNAVAILABLE");
      }
      return project(staff, next, evidence, ctx.products);
    },
  };
}

function apply(
  order: Order,
  command: OrderCommand,
  staff: string,
  at: string,
  all: Order[],
): Order {
  if (!Number.isSafeInteger(order.version + 1)) throw new OrderError("STATE");
  const next: Order = { ...order, version: order.version + 1, updatedAt: at };
  let referenceId: string | null = null;
  let reason: string | null = null;
  switch (command.type) {
    case "start":
      next.stage = "processing";
      break;
    case "pick": {
      const ids = new Set(command.picked.map(({ itemId }) => itemId));
      if (
        ids.size !== command.picked.length ||
        ids.size !== order.items.length ||
        command.picked.some(
          (line) =>
            !order.items.some(
              (it) => it.id === line.itemId && line.quantity <= it.quantity,
            ),
        )
      )
        throw new OrderError("INVALID");
      next.picked = Object.fromEntries(
        command.picked.map(({ itemId, quantity }) => [itemId, quantity]),
      );
      next.stage = "picking";
      break;
    }
    case "pack":
      next.stage = "packed";
      next.packing = { packages: command.packages, actor: staff, at };
      break;
    case "ship":
    case "updateShipment": {
      const normalized = command.tracking.toUpperCase();
      if (
        all.some(
          (other) =>
            other.id !== order.id &&
            other.shipment?.tracking?.toUpperCase() === normalized,
        )
      )
        throw new OrderError("DUPLICATE");
      if (command.type === "ship") {
        if (
          Date.parse(command.dispatchedAt) <
            Date.parse(order.packing?.at ?? order.createdAt) ||
          Date.parse(command.dispatchedAt) > Date.parse(at)
        )
          throw new OrderError("INVALID");
        next.shipment = {
          id: `shipment:${order.id}`,
          orderId: order.id,
          number: `S-${order.number}`,
          carrier: command.carrier,
          method: order.shipping?.title ?? null,
          tracking: command.tracking,
          status: "shipped",
          shippedAt: new Date(command.dispatchedAt).toISOString(),
          deliveredAt: null,
          createdAt: at,
          updatedAt: at,
          version: 1,
        };
        next.stage = "shipped";
      } else if (order.shipment) {
        next.shipment = {
          ...order.shipment,
          carrier: command.carrier,
          tracking: command.tracking,
          updatedAt: at,
          version: order.shipment.version + 1,
        };
      }
      referenceId = next.shipment?.id ?? null;
      break;
    }
    case "deliver":
      if (!order.shipment || at < order.shipment.shippedAt)
        throw new OrderError("STATE");
      next.shipment = {
        ...order.shipment,
        status: "delivered",
        deliveredAt: at,
        updatedAt: at,
        version: order.shipment.version + 1,
      };
      next.stage = "delivered";
      next.orderStatus = "completed";
      reason = "staff_mock";
      referenceId = order.shipment.id;
      // Preserve source evidence as an internal-only artifact.
      next.notes = [
        ...order.notes,
        {
          id: `${order.id}:delivery:${next.version}`,
          content: command.source,
          authorId: staff,
          createdAt: at,
        },
      ];
      break;
    case "requestCancel":
    case "cancel":
      if (command.reason === "other" && !command.note)
        throw new OrderError("INVALID");
      reason = command.reason;
      next.cancellation = {
        status: command.type === "cancel" ? "executed" : "requested",
        reason: command.reason,
        note: command.note,
        actor: staff,
        at,
        financialFollowUp: order.paymentStatus === "paid",
      };
      if (command.type === "cancel") {
        next.orderStatus = "cancelled";
        next.cancelledAt = at;
      }
      break;
    case "note":
      referenceId = `${order.id}:note:${next.version}`;
      next.notes = [
        ...order.notes,
        {
          id: referenceId,
          content: command.content,
          authorId: staff,
          createdAt: at,
        },
      ];
      break;
    case "issue":
      if (
        command.itemId &&
        !order.items.some((item) => item.id === command.itemId)
      )
        throw new OrderError("INVALID");
      referenceId = `${order.id}:issue:${next.version}`;
      reason = command.reason;
      next.issues = [
        ...order.issues,
        {
          id: referenceId,
          itemId: command.itemId,
          reason: command.reason,
          note: command.note,
          createdAt: at,
          createdBy: staff,
          resolvedAt: null,
          resolvedBy: null,
          resolution: null,
        },
      ];
      break;
    case "resolveIssue": {
      const issue = order.issues.find(({ id }) => id === command.issueId);
      if (!issue || issue.resolvedAt) throw new OrderError("STATE");
      referenceId = issue.id;
      next.issues = order.issues.map((row) =>
        row.id === issue.id
          ? {
              ...row,
              resolvedAt: at,
              resolvedBy: staff,
              resolution: command.resolution,
            }
          : row,
      );
      break;
    }
  }
  next.events = [
    ...order.events,
    {
      id: `${order.id}:event:${next.version}`,
      orderId: order.id,
      kind: command.type,
      actorType: "staff",
      actorId: staff,
      at,
      before: `${order.orderStatus}/${order.stage}`,
      after: `${next.orderStatus}/${next.stage}`,
      reason,
      referenceId,
      correlationId: command.commandId,
    },
  ];
  return next;
}

export type OrderDetail = Awaited<
  ReturnType<ReturnType<typeof createOrderService>["get"]>
>;
export type OrderAction = Action;
export const orders = createOrderService({
  enabled:
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test",
  getStorage: () => window.sessionStorage,
});
