import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveMockPermissions } from "../../auth/authorization/mock-roles";
import { permissions } from "../../auth/authorization/permissions";
import type { AdminIdentity } from "../../auth/types";
import { inventoryStorageKey, readInventory } from "../../inventory/storage";
import { catalogStorageKey, readSnapshot } from "../../products/snapshot";
import { financialMismatch, type OrderCommand, orderSchema } from "../model";
import seed from "../seed.json";
import {
  createOrderService,
  orderCommitment,
  orderStorageKey,
} from "../service";

function actor(role: string): AdminIdentity {
  return {
    id: role,
    identifier: role,
    displayName: role,
    displayRole: role,
    accountStatus: "active",
    roleIds: [role],
    permissions: resolveMockPermissions([role]),
  };
}
const owner = actor("owner");
const fulfillment = actor("fulfillment_operator");
const support = actor("support_agent");
const finance = actor("finance_operator");
const catalog = actor("catalog_manager");
const demo = "demo-fulfillment-1";
const otherDemo = "demo-fulfillment-2";
const at = "2026-12-16T08:00:00.000Z";

function setup(enabled = true) {
  const values = new Map<string, string>();
  let touched = false;
  let fail = false;
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (fail) throw new Error("quota");
      values.set(key, value);
    },
  };
  return {
    api: createOrderService({
      enabled,
      now: () => new Date(at),
      getStorage: () => {
        touched = true;
        return storage;
      },
    }),
    values,
    storage,
    touched: () => touched,
    failWrites: () => {
      fail = true;
    },
  };
}

function reject(result: Promise<unknown>, code: string) {
  return assert.rejects(result, { code });
}

const start: OrderCommand = { type: "start", commandId: "start", version: 1 };

test("historical fixtures match their stored snapshots and preserve unknown values", async () => {
  const { api, values } = setup();
  const list = await api.list(owner);
  assert.equal(list.total, 13);
  const old = seed[0];
  const order = await api.get(owner, old.id);
  assert.deepEqual(order.items, orderSchema.parse(old).items);
  assert.equal(order.finance.paid, null);
  assert.equal(order.address, null);
  assert.equal(order.evidence.state, "unknown");
  assert.notEqual(order.finance.total, null);
  assert.equal(values.size, 0);
});

test("restricted lookups, projections, and print fail at the service boundary", async () => {
  const { api } = setup();
  await reject(api.get(catalog, demo), "FORBIDDEN");
  await reject(api.list(finance, { queue: true }), "FORBIDDEN");
  await reject(api.shipments(support), "FORBIDDEN");
  await reject(api.command(finance, demo, start), "FORBIDDEN");
  const full = await api.get(owner, demo);
  const term = full.customer?.displayName ?? "";
  assert.ok(term);
  assert.equal((await api.list(owner, { search: term })).total, 1);
  assert.equal((await api.list(finance, { search: term })).total, 0);
  await api.command(owner, demo, {
    type: "note",
    content: "restricted",
    version: 1,
    commandId: "note",
  });
  const result = await api.get(finance, demo);
  assert.equal(result.address, null);
  assert.equal(result.customerId, null);
  assert.equal(result.shipment, null);
  assert.deepEqual(result.notes, []);
  assert.ok(result.events.every(({ kind }) => kind !== "note"));
  const printOnly = {
    ...finance,
    permissions: [...finance.permissions, permissions.ordersPrint],
  };
  await reject(api.print(printOnly, demo, "packing"), "FORBIDDEN");
  const picking = await api.print(printOnly, demo, "picking");
  assert.equal(picking.address, null);
  assert.equal("finance" in picking, false);
  assert.equal("notes" in picking, false);
  const packing = await api.print(fulfillment, demo, "packing");
  assert.equal(packing.address?.recipient, full.address?.recipient);
  await reject(api.print(owner, seed[0].id, "packing"), "BLOCKED");
});

test("queue keeps ambiguous imported orders and permits synthetic preparation", async () => {
  const { api } = setup();
  const queue = await api.list(fulfillment, { queue: true });
  assert.equal(queue.stats.ready, 2);
  assert.ok(queue.stats.blocked > 0);
  assert.ok(
    queue.items.every(
      (order) => order.stage !== "shipped" && order.stage !== "delivered",
    ),
  );
  const history = seed.find((row) => row.stage === "processing");
  assert.ok(history);
  await reject(
    api.command(fulfillment, history.id, {
      type: "pick",
      commandId: "history-pick",
      version: 1,
      picked: [],
    }),
    "COMMITMENT",
  );
});

test("picking, issues, packing, shipment and delivery preserve payment and inventory", async () => {
  const { api, values, storage } = setup();
  storage.setItem(inventoryStorageKey, JSON.stringify(readInventory(storage)));
  const inventory = values.get(inventoryStorageKey);
  const original = await api.get(owner, demo);
  const itemId = original.items[0].id;
  let row = await api.command(fulfillment, demo, start);
  assert.equal(row.stage, "processing");
  await reject(
    api.command(fulfillment, demo, {
      type: "pick",
      commandId: "excess",
      version: 2,
      picked: [{ itemId, quantity: 2 }],
    }),
    "INVALID",
  );
  row = await api.command(fulfillment, demo, {
    type: "pick",
    commandId: "some",
    version: 2,
    picked: [{ itemId, quantity: 0 }],
  });
  await reject(
    api.command(fulfillment, demo, {
      type: "pack",
      commandId: "premature",
      version: 3,
      packages: 1,
    }),
    "BLOCKED",
  );
  row = await api.command(fulfillment, demo, {
    type: "pick",
    commandId: "all",
    version: 3,
    picked: [{ itemId, quantity: 1 }],
  });
  row = await api.command(fulfillment, demo, {
    type: "issue",
    commandId: "issue",
    version: 4,
    itemId,
    reason: "damaged",
    note: "inspection",
  });
  const pack = {
    type: "pack",
    commandId: "pack",
    version: 6,
    packages: 1,
  } as const;
  await reject(
    api.command(fulfillment, demo, { ...pack, version: 5 }),
    "BLOCKED",
  );
  await api.command(fulfillment, demo, {
    type: "resolveIssue",
    commandId: "resolve",
    version: 5,
    issueId: row.issues[0].id,
    resolution: "checked",
  });
  await api.command(fulfillment, demo, pack);
  const ship = {
    type: "ship",
    commandId: "dispatch",
    version: 7,
    tracking: "SYN-121",
    carrier: "Mock",
    dispatchedAt: at,
  } as const;
  const shipped = await api.command(fulfillment, demo, ship);
  assert.deepEqual(await api.command(fulfillment, demo, ship), shipped);
  await reject(
    api.command(fulfillment, demo, { ...ship, tracking: "SYN-122" }),
    "DUPLICATE",
  );
  await reject(
    api.command(fulfillment, demo, { ...ship, commandId: "second" }),
    "STALE",
  );
  await reject(
    api.command(owner, demo, {
      type: "requestCancel",
      reason: "customer",
      note: "",
      version: 8,
      commandId: "too-late",
    }),
    "STATE",
  );
  await api.command(fulfillment, demo, {
    type: "updateShipment",
    tracking: "SYN-122",
    carrier: "Mock",
    version: 8,
    commandId: "correction",
  });
  const delivery = {
    type: "deliver",
    source: "mock evidence",
    commandId: "deliver",
    version: 9,
  } as const;
  await reject(api.command(fulfillment, demo, delivery), "FORBIDDEN");
  row = await api.command(owner, demo, delivery);
  assert.equal(row.stage, "delivered");
  assert.equal(row.orderStatus, "completed");
  assert.equal(row.shipment?.version, 3);
  assert.equal(row.paymentStatus, original.paymentStatus);
  assert.deepEqual(row.finance, original.finance);
  assert.deepEqual(row.items, original.items);
  assert.deepEqual(row.address, original.address);
  assert.equal((await api.shipments(owner, { search: "SYN-122" })).total, 1);
  assert.equal(values.get(inventoryStorageKey), inventory);
});

test("cancellation requires distinct authorization and leaves paid amount intact", async () => {
  const { api, values } = setup();
  const before = await api.get(owner, otherDemo);
  const request = {
    type: "requestCancel",
    version: 1,
    commandId: "request",
    reason: "customer",
    note: "Requested",
  } as const;
  const pending = await api.command(support, otherDemo, request);
  assert.equal(pending.orderStatus, "confirmed");
  await reject(api.command(fulfillment, otherDemo, start), "STALE");
  await reject(
    api.command(fulfillment, otherDemo, { ...start, version: 2 }),
    "BLOCKED",
  );
  const execute = {
    ...request,
    type: "cancel",
    version: 2,
    commandId: "execute",
  } as const;
  await reject(api.command(support, otherDemo, execute), "FORBIDDEN");
  const result = await api.command(owner, otherDemo, execute);
  assert.deepEqual(await api.command(owner, otherDemo, execute), result);
  assert.equal(result.cancellation?.financialFollowUp, true);
  assert.equal(result.orderStatus, "cancelled");
  assert.equal(result.paymentStatus, "paid");
  assert.deepEqual(result.finance, before.finance);
  assert.deepEqual([...values.keys()], [orderStorageKey]);
});

test("disabled runtime and storage failure never report a successful command", async () => {
  const disabled = setup(false);
  await reject(disabled.api.get(owner, demo), "UNAVAILABLE");
  assert.equal(disabled.touched(), false);
  const { api, failWrites, values } = setup();
  const before = await api.get(owner, demo);
  failWrites();
  await reject(api.command(owner, demo, start), "UNAVAILABLE");
  assert.deepEqual(await api.get(owner, demo), before);
  assert.equal(values.size, 0);
});

test("linked inventory uses exact order and variant references with matching ledger totals", () => {
  const { storage } = setup();
  const inventory = readInventory(storage);
  const source = orderSchema.parse(seed.find(({ id }) => id === demo));
  const variant = source.items[0].variantId;
  assert.ok(variant);
  const existing = inventory.reservations.find(
    (row) => row.variantId === variant,
  );
  assert.ok(existing);
  assert.equal(orderCommitment(source, inventory).state, "mock_pre_settled");
  const linked = structuredClone(inventory);
  linked.reservations.push({
    ...existing,
    id: "exact",
    referenceId: demo,
    quantity: 1,
    status: "active",
  });
  linked.records[variant].reserved += 1;
  assert.equal(orderCommitment(source, linked).state, "linked");
  linked.records[variant].reserved += 1;
  assert.equal(orderCommitment(source, linked).state, "blocked");
  assert.equal(orderCommitment(source, null).state, "unknown");
});

test("list pagination, sort, filter ranges and missing order behavior", async () => {
  const { api, storage } = setup();
  const original = orderSchema.parse(seed[0]);
  const duplicates = Array.from({ length: 11 }, (_, i) => ({
    ...original,
    id: `scenario-${String(i).padStart(2, "0")}`,
    number: `SCENARIO-${i}`,
  }));
  storage.setItem(
    orderStorageKey,
    JSON.stringify({ orders: [...seed, ...duplicates], receipts: [] }),
  );
  const first = await api.list(owner, {
    search: "SCENARIO",
    oldest: true,
    page: 1,
    pageSize: 10,
  });
  const last = await api.list(owner, {
    search: "SCENARIO",
    oldest: true,
    page: 2,
    pageSize: 10,
  });
  assert.equal(first.total, 11);
  assert.equal(first.items.length, 10);
  assert.equal(last.items[0].id, "scenario-10");
  assert.equal(
    (await api.list(owner, { from: "2099-01-01T00:00:00Z" })).total,
    0,
  );
  assert.equal((await api.list(owner, { status: "cancelled" })).total, 2);
  await reject(api.get(owner, "missing"), "NOT_FOUND");
});

test("archived catalog state and changed catalog prices preserve order snapshots", async () => {
  const { api, storage } = setup();
  const source = seed[0];
  const before = await api.get(owner, source.id);
  const catalog = readSnapshot(storage);
  const product = catalog.products.find(
    ({ id }) => id === before.items[0].productId,
  );
  assert.ok(product);
  product.status = "archived";
  product.name = "renamed after checkout";
  storage.setItem(catalogStorageKey, JSON.stringify(catalog));
  const result = await api.get(owner, source.id);
  assert.deepEqual(result.items, before.items);
  assert.deepEqual(result.finance, before.finance);
  assert.ok(result.existingProducts.includes(product.id));
});

test("TOMAN validation and conflicting financial evidence reject preparation", async () => {
  const { api, storage } = setup();
  const order = orderSchema.parse(seed.find(({ id }) => id === demo));
  for (const invalid of [-1, 0.1, Number.MAX_SAFE_INTEGER + 2]) {
    assert.equal(
      orderSchema.safeParse({
        ...order,
        finance: { ...order.finance, total: invalid },
      }).success,
      false,
    );
  }
  assert.equal(
    orderSchema.safeParse({
      ...order,
      finance: { ...order.finance, currency: "IRR" },
    }).success,
    false,
  );
  const disagreement = {
    ...order,
    finance: { ...order.finance, total: (order.finance.total ?? 0) + 1 },
  };
  assert.equal(financialMismatch(disagreement), true);
  storage.setItem(
    orderStorageKey,
    JSON.stringify({ orders: [disagreement], receipts: [] }),
  );
  await reject(api.command(owner, demo, start), "BLOCKED");
  storage.setItem(
    orderStorageKey,
    JSON.stringify({
      orders: [{ ...order, paymentStatus: "pending" }],
      receipts: [],
    }),
  );
  await reject(api.command(owner, demo, start), "PAYMENT");
  await reject(
    api.command(owner, demo, { ...start, total: 0 } as OrderCommand),
    "INVALID",
  );
});

test("invalid tracking, reused tracking and reason validation leave state untouched", async () => {
  const { api } = setup();
  const before = await api.get(owner, demo);
  await reject(
    api.command(owner, demo, {
      version: 1,
      commandId: "other",
      type: "requestCancel",
      reason: "other",
      note: "",
    }),
    "INVALID",
  );
  assert.deepEqual(await api.get(owner, demo), before);
  const itemId = before.items[0].id;
  await api.command(owner, demo, start);
  await api.command(owner, demo, {
    version: 2,
    type: "pick",
    commandId: "pick",
    picked: [{ itemId, quantity: 1 }],
  });
  await api.command(owner, demo, {
    version: 3,
    type: "pack",
    commandId: "pack",
    packages: 1,
  });
  const existing = (await api.shipments(owner)).items.find(
    ({ tracking }) => tracking,
  );
  assert.ok(existing?.tracking);
  const dispatch = {
    version: 4,
    type: "ship",
    commandId: "invalid-dispatch",
    dispatchedAt: at,
    carrier: "Synthetic",
  } as const;
  await reject(
    api.command(owner, demo, {
      ...dispatch,
      tracking: "https://example.test?data",
    }),
    "INVALID",
  );
  await reject(
    api.command(owner, demo, {
      ...dispatch,
      tracking: existing.tracking.toLowerCase(),
    }),
    "DUPLICATE",
  );
  const after = await api.get(owner, demo);
  assert.equal(after.version, 4);
  assert.equal(after.shipment, null);
  assert.ok(after.events.every(({ kind }) => kind !== "ship"));
});
