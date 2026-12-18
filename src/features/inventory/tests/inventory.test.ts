import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveMockPermissions } from "../../auth/authorization/mock-roles";
import type { AdminIdentity } from "../../auth/types";
import { createProductServices } from "../../products/service";
import { availability, type StockCount, stockStatus, totals } from "../model";
import { createInventoryService } from "../service";
import { inventoryStorageKey } from "../storage";

const staff: AdminIdentity = {
  id: "staff",
  identifier: "staff",
  displayName: "آزمایشی",
  displayRole: "انبار",
  accountStatus: "active",
  roleIds: ["inventory_manager"],
  permissions: resolveMockPermissions(["inventory_manager"]),
};
const owner = {
  ...staff,
  id: "owner",
  roleIds: ["owner"],
  permissions: resolveMockPermissions(["owner"]),
};
const catalogManager = {
  ...staff,
  permissions: resolveMockPermissions(["catalog_manager"]),
};
const a = "moonrise-black-S";
const b = "moonrise-black-M";
const c = "moonrise-black-L";
const receipt = {
  amount: 2,
  version: 1,
  commandId: "receive-1",
  note: "",
  reference: "dock",
};
const adjustment = {
  amount: 1,
  version: 1,
  commandId: "adjust-1",
  note: "",
  reference: "",
  direction: "decrease",
  reason: "correction",
  confirmed: true,
} as const;

function setup(enabled = true) {
  const values = new Map<string, string>();
  let touched = false;
  let fail = false;
  const runtime = {
    enabled,
    now: () => new Date("2026-12-16T08:00:00Z"),
    getStorage: () => {
      touched = true;
      return {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => {
          if (fail) throw new Error("quota");
          values.set(key, value);
        },
      };
    },
  };
  return {
    api: createInventoryService(runtime),
    runtime,
    values,
    failWrites: () => {
      fail = true;
    },
    touched: () => touched,
  };
}

test("quantities reject negative, fractional, unsafe and reserved overflow", () => {
  assert.equal(availability(7, 3), 4);
  for (const [onHand, reserved] of [
    [-1, 0],
    [1.1, 0],
    [Infinity, 0],
    [Number.MAX_SAFE_INTEGER + 1, 0],
    [4, -1],
    [1, 2],
  ]) {
    assert.throws(() => availability(onHand, reserved), {
      code: "INCONSISTENT",
    });
  }
});
test("threshold distinguishes unknown and out of stock from low", () => {
  assert.equal(stockStatus(null, 10), "unknown");
  assert.equal(stockStatus(0, 10), "out");
  assert.equal(stockStatus(2, 2), "low");
  assert.equal(stockStatus(1, null), "in-stock");
  assert.equal(stockStatus(1, 0), "in-stock");
});

test("stock receiving updates the ledger, preserves held units and replays exactly once", async () => {
  const { api, runtime } = setup();
  const opening = await api.get(staff, a);
  assert.equal(opening.record?.onHand, 3);
  assert.equal(opening.record?.reserved, 1);
  assert.equal(opening.available, 2);
  const added = await api.receive(staff, a, receipt);
  assert.equal(added.onHand, 5);
  assert.equal(added.reserved, 1);
  assert.deepEqual(
    await createInventoryService(runtime).receive(staff, a, receipt),
    added,
  );
  await assert.rejects(api.receive(staff, a, { ...receipt, amount: 3 }), {
    code: "DUPLICATE",
  });
  await assert.rejects(
    api.receive(staff, a, { ...receipt, commandId: "different" }),
    { code: "STALE" },
  );
  const result = await api.movements(staff, { variantId: a, type: "received" });
  assert.equal(result.total, 1);
  assert.deepEqual(
    result.items.map(
      ({
        beforeOnHand,
        afterOnHand,
        onHandDelta,
        beforeReserved,
        afterReserved,
      }) => [
        beforeOnHand,
        afterOnHand,
        onHandDelta,
        beforeReserved,
        afterReserved,
      ],
    ),
    [[3, 5, 2, 1, 1]],
  );
});

test("positive/negative adjustment validates reason, reduction confirmation and reserved floor", async () => {
  const { api } = setup();
  const plus = await api.adjust(staff, a, {
    ...adjustment,
    direction: "increase",
  });
  const next = { ...adjustment, version: plus.version, commandId: "minus" };
  await assert.rejects(api.adjust(staff, a, { ...next, reason: "other" }), {
    code: "INVALID",
  });
  await assert.rejects(api.adjust(staff, a, { ...next, confirmed: false }), {
    code: "INVALID",
  });
  await assert.rejects(
    api.adjust(staff, a, { ...next, direction: "target", amount: 0 }),
    { code: "RESERVED" },
  );
  await assert.rejects(api.adjust(staff, a, { ...next, amount: 0 }), {
    code: "INVALID",
  });
  await assert.rejects(api.receive(staff, a, { ...receipt, amount: 0 }), {
    code: "INVALID",
  });
  const minus = await api.adjust(staff, a, next);
  assert.equal(minus.onHand, 3);
  assert.equal(
    (await api.movements(staff, { variantId: a, type: "decrease" })).total,
    1,
  );
});

test("threshold preserves ledger and clears to null; corruption blocks unsafe mutations", async () => {
  const { api, values } = setup();
  const saved = await api.threshold(staff, a, {
    version: 1,
    threshold: null,
    commandId: "threshold",
  });
  assert.equal(saved.threshold, null);
  assert.equal((await api.movements(staff, { variantId: a })).total, 1);
  await assert.rejects(
    api.threshold(staff, a, { version: 2, threshold: -1, commandId: "bad" }),
    { code: "INVALID" },
  );
  const snapshot = JSON.parse(values.get(inventoryStorageKey) ?? "{}");
  snapshot.records[a].reserved = 0;
  values.set(inventoryStorageKey, JSON.stringify(snapshot));
  assert.equal((await api.get(staff, a)).inconsistent, true);
  await assert.rejects(api.receive(staff, a, { ...receipt, version: 2 }), {
    code: "INCONSISTENT",
  });
});

test("reservations are read-only and both active and committed allocations hold stock", async () => {
  const { api } = setup();
  assert.equal(
    (await api.reservations(staff, { expiration: "past", status: "active" }))
      .total,
    1,
  );
  assert.equal((await api.get(staff, a)).record?.reserved, 1);
  assert.equal((await api.get(staff, b)).record?.reserved, 1);
  assert.equal((await api.get(staff, c)).record?.reserved, 0);
  assert.equal(
    (await api.reservations(staff, { status: "released" })).total,
    1,
  );
  assert.equal((await api.reservations(staff, { status: "expired" })).total, 1);
  await assert.rejects(
    createProductServices(setup().runtime).archive(owner, "moonrise", 1),
    { code: "LINKED_PRODUCTS" },
  );
});

async function readyCount(
  api: ReturnType<typeof createInventoryService>,
  amounts: [number, number],
  id = "count",
) {
  const draft = await api.createCount(staff, {
    commandId: id,
    variants: [a, b],
    notes: "",
  });
  return api.updateCount(staff, draft.id, {
    commandId: `${id}-update`,
    version: draft.version,
    notes: "",
    lines: draft.lines.map((line, i) => ({
      variantId: line.variantId,
      counted: amounts[i],
      reason: "physical_count",
      note: "",
    })),
  });
}

test("count draft is read-only for stock, validates duplicate variants and applies atomically", async () => {
  const { api } = setup();
  await assert.rejects(
    api.createCount(staff, {
      commandId: "duplicate",
      variants: [a, a],
      notes: "",
    }),
    { code: "INVALID" },
  );
  const count = await readyCount(api, [4, 6]);
  assert.equal((await api.get(staff, a)).record?.onHand, 3);
  const command = { commandId: "apply", version: count.version };
  const applied = await api.applyCount(staff, count.id, command);
  assert.equal(applied.status, "applied");
  assert.equal((await api.get(staff, a)).record?.onHand, 4);
  assert.equal((await api.movements(staff, { type: "reconciled" })).total, 1);
  assert.deepEqual(await api.applyCount(staff, count.id, command), applied);
  await assert.rejects(
    api.applyCount(staff, count.id, {
      ...command,
      version: applied.version,
      commandId: "again",
    }),
    { code: "STATE" },
  );
  await assert.rejects(
    api.cancelCount(staff, count.id, {
      version: applied.version,
      commandId: "cancel",
    }),
    { code: "STATE" },
  );
});

test("count failure on one line leaves all stock and ledger rows unchanged", async () => {
  const { api } = setup();
  const count = await readyCount(api, [4, 0]);
  await assert.rejects(
    api.applyCount(staff, count.id, {
      version: count.version,
      commandId: "apply",
    }),
    { code: "RESERVED" },
  );
  assert.equal((await api.get(staff, a)).record?.onHand, 3);
  assert.equal((await api.movements(staff, { type: "reconciled" })).total, 0);
  assert.equal((await api.count(staff, count.id)).status, "draft");
  await api.receive(staff, b, receipt);
  await assert.rejects(
    api.applyCount(staff, count.id, {
      version: count.version,
      commandId: "stale",
    }),
    { code: "STALE" },
  );
});

test("count values, permissions and cancellation are protected", async () => {
  const { api } = setup();
  const draft = await api.createCount(staff, {
    commandId: "count",
    variants: [a],
    notes: "",
  });
  const attempt = { version: draft.version, commandId: "apply" };
  const adjustOnly = {
    ...staff,
    permissions: staff.permissions.filter(
      (permission) => permission !== "inventory.counts.apply",
    ),
  };
  await assert.rejects(api.applyCount(adjustOnly, draft.id, attempt), {
    code: "FORBIDDEN",
  });
  await assert.rejects(api.applyCount(staff, draft.id, attempt), {
    code: "INVALID",
  });
  await assert.rejects(
    api.updateCount(staff, draft.id, {
      ...attempt,
      notes: "",
      lines: [{ variantId: a, counted: 1.5, reason: null, note: "" }],
    }),
    { code: "INVALID" },
  );
  const result: StockCount = await api.cancelCount(staff, draft.id, {
    ...attempt,
    commandId: "cancel",
  });
  assert.equal(result.status, "cancelled");
  assert.equal((await api.get(staff, a)).record?.version, 1);
});

test("new catalog variant starts unknown, then receiving initializes it, and archive preserves history", async () => {
  const { api, runtime } = setup();
  const catalog = createProductServices(runtime);
  const draft = await catalog.create(owner, {
    name: "نمونه موجودی",
    slug: "inventory-example",
    categoryId: "tees",
    collectionIds: [],
    sizeGuideId: null,
  });
  const updated = await catalog.generateVariants(
    owner,
    draft.id,
    draft.revision,
    [{ colorId: "black", sizeId: "S", sku: "INVENTORY-LOCAL" }],
  );
  const id = updated.variants[0].id;
  assert.equal((await api.get(staff, id)).stockStatus, "unknown");
  const row = await api.receive(staff, id, { ...receipt, version: 0 });
  assert.equal(row.onHand, 2);
  assert.equal(totals(await api.productStocks(staff, [draft.id])).available, 2);
  await catalog.archive(owner, draft.id, updated.revision);
  assert.equal((await api.get(staff, id)).sellable, false);
  assert.equal((await api.movements(staff, { variantId: id })).total, 1);
  await assert.rejects(
    api.receive(staff, id, {
      ...receipt,
      version: row.version,
      commandId: "after-archive",
    }),
    { code: "STATE" },
  );
});

test("persistence failure is atomic and unauthorized/production access never touches storage", async () => {
  const denied = setup();
  await assert.rejects(denied.api.receive(catalogManager, a, receipt), {
    code: "FORBIDDEN",
  });
  await assert.rejects(denied.api.adjust(catalogManager, a, adjustment), {
    code: "FORBIDDEN",
  });
  assert.equal(denied.touched(), false);
  const production = setup(false);
  await assert.rejects(production.api.list(staff), { code: "UNAVAILABLE" });
  assert.equal(production.touched(), false);
  const { api, failWrites } = setup();
  failWrites();
  await assert.rejects(api.receive(staff, a, receipt), { code: "UNAVAILABLE" });
  assert.equal((await api.get(staff, a)).record?.onHand, 3);
  assert.equal(
    (await api.movements(staff, { variantId: a, type: "received" })).total,
    0,
  );
});

test("proposed backend hold lifecycle prevents over-reservation, duplicate release and double deduction", async () => {
  const { proposeHold, proposeHoldTransition } = await import(
    "../reservation-policy"
  );
  const opening = { onHand: 4, reserved: 1 };
  assert.throws(() => proposeHold(opening, 4), { code: "RESERVED" });
  assert.throws(() => proposeHold(opening, 0), { code: "INVALID" });
  const held = proposeHold(opening, 2);
  assert.throws(() => proposeHoldTransition(held.stock, held.hold, "ship"), {
    code: "STATE",
  });
  const committed = proposeHoldTransition(held.stock, held.hold, "commit");
  assert.deepEqual(committed.stock, { onHand: 4, reserved: 3 });
  assert.throws(
    () => proposeHoldTransition(committed.stock, committed.hold, "expire"),
    { code: "STATE" },
  );
  const shipped = proposeHoldTransition(
    committed.stock,
    committed.hold,
    "ship",
  );
  assert.deepEqual(shipped.stock, { onHand: 2, reserved: 1 });
  assert.deepEqual(
    proposeHoldTransition(shipped.stock, shipped.hold, "ship"),
    shipped,
  );
  for (const action of ["release", "expire"] as const) {
    const ended = proposeHoldTransition(held.stock, held.hold, action);
    assert.deepEqual(ended.stock, opening);
    assert.deepEqual(
      proposeHoldTransition(ended.stock, ended.hold, action),
      ended,
    );
  }
});
