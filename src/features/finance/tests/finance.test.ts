import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import {
  captureSessionCache,
  clearSessionCache,
} from "../../../core/utils/session-cache";
import { resolveMockPermissions } from "../../auth/authorization/mock-roles";
import { permissions } from "../../auth/authorization/permissions";
import type { AdminIdentity } from "../../auth/types";
import { inventoryStorageKey } from "../../inventory/storage";
import { createOrderService, orderStorageKey } from "../../orders/service";
import { encodeFinancialCsv } from "../csv";
import { financeFixtures } from "../mock/fixtures";
import type { Command } from "../model";
import { capacity, sum } from "../policy";
import { dayInTehran, parseMoneyInput, periodRange } from "../reporting";
import { financeStorageKey } from "../repository";
import { createFinanceService, financeKey } from "../service";

const now = "2026-12-17T09:30:00.000Z";
const f01 = "demo-fulfillment-1";
const f02 = "demo-fulfillment-2";
const history = "00000000-0000-4000-8000-000000007104";
function identity(id: string, role: string): AdminIdentity {
  return {
    id,
    identifier: id,
    displayName: id,
    displayRole: role,
    accountStatus: "active",
    roleIds: [role],
    permissions: resolveMockPermissions([role]),
  };
}
const owner = identity("demo-owner", "owner");
const maker = identity("demo-finance", "finance_operator");
const reviewer = identity("demo-finance-reviewer", "finance_reviewer");
const warehouse = identity("demo-staff", "inventory_manager");
function setup(enabled = true) {
  const values = new Map<string, string>();
  let touched = 0;
  let fail = false;
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (fail) throw new Error("quota");
      values.set(key, value);
    },
  };
  const runtime = {
    enabled,
    now: () => new Date(now),
    getStorage: () => {
      touched++;
      return storage;
    },
  };
  return {
    api: createFinanceService(runtime),
    runtime,
    storage,
    values,
    touched: () => touched,
    fail: () => {
      fail = true;
    },
  };
}
const request = (
  targetId = "PAY-F01",
  amount = 100000,
  refundType: "full" | "partial" = "partial",
): Extract<Command, { type: "request" }> => ({
  type: "request",
  commandId: "new",
  targetId,
  version: 1,
  amount,
  refundType,
  reason: "cancellation",
  explanation: "",
});
function command(
  type: "reviewRefund" | "approve" | "execute" | "retry",
  targetId: string,
  version: number,
): Command {
  return { type, targetId, version, commandId: `${type}:${targetId}` };
}
function reject(promise: Promise<unknown>, code: string) {
  return assert.rejects(promise, { code });
}

test("confirmed payments remain verified despite other attempts and historical data stays unknown", async () => {
  const { api } = setup();
  const payment = await api.payment(owner, "PAY-F01");
  assert.equal(payment.amounts.confirmed, 809000);
  assert.equal(
    payment.related.filter(({ state }) => state === "failed").length,
    2,
  );
  assert.equal(payment.capture?.reference, "demo-payment-1");
  assert.equal((await api.order(owner, f01)).confirmed, 809000);
  const old = await api.order(owner, history);
  assert.equal(old.confirmed, null);
  assert.equal(old.refunded, null);
  assert.equal(old.refunds.length, 0);
  assert.ok(old.issues.some(({ type }) => type === "missing_payment"));
  assert.equal(
    (await api.payment(owner, "PAY-VERIFY")).amounts.confirmed,
    null,
  );
  await reject(api.command(maker, request("PAY-VERIFY")), "UNKNOWN");
  await reject(api.payment(owner, "MISSING"), "NOT_FOUND");
});

test("customer, sensitive reference, note and finance permission boundaries apply to search and projections", async () => {
  const { api } = setup();
  await reject(api.list(warehouse, "payments"), "FORBIDDEN");
  await reject(api.overview(warehouse), "FORBIDDEN");
  await reject(api.order(warehouse, f01), "FORBIDDEN");
  assert.equal((await api.payment(maker, "PAY-F01")).capture?.reference, null);
  assert.equal((await api.payment(maker, "PAY-F01")).order?.customer, null);
  assert.equal(
    (await api.list(owner, "payments", { search: "demo-payment-1" })).total,
    1,
  );
  assert.equal(
    (await api.list(maker, "payments", { search: "demo-payment-1" })).total,
    0,
  );
  assert.ok(
    (await api.list(owner, "payments", { search: "مشتری کاملاً آزمایشی ۱" }))
      .total > 0,
  );
  assert.equal(
    (await api.list(maker, "payments", { search: "مشتری کاملاً آزمایشی ۱" }))
      .total,
    0,
  );
  await api.command(maker, {
    type: "note",
    commandId: "finance-note",
    targetId: "PAY-F01",
    version: 1,
    text: "private text",
  });
  const reader = {
    ...maker,
    permissions: maker.permissions.filter(
      (value) => value !== permissions.financeNotesRead,
    ),
  };
  assert.deepEqual((await api.payment(reader, "PAY-F01")).notes, []);
  assert.ok(
    (await api.payment(reader, "PAY-F01")).events.every(
      ({ kind }) => kind !== "note",
    ),
  );
  await reject(api.command(warehouse, request()), "FORBIDDEN");
});

test("partial request, review, maker-checker approval and success preserve order and inventory", async () => {
  const { api, runtime, values } = setup();
  const orderService = createOrderService(runtime);
  const before = await orderService.get(owner, f01);
  const { targetId } = await api.command(maker, request());
  assert.equal((await api.payment(maker, "PAY-F01")).amounts.remaining, 709000);
  assert.equal(
    (await createFinanceService(runtime).refund(maker, targetId)).refund.state,
    "requested",
  );
  await api.command(reviewer, command("reviewRefund", targetId, 1));
  await reject(
    api.command(maker, command("approve", targetId, 2)),
    "FORBIDDEN",
  );
  const self = {
    ...maker,
    permissions: [...maker.permissions, permissions.refundsApprove],
  };
  await reject(api.command(self, command("approve", targetId, 2)), "SELF");
  await api.command(reviewer, command("approve", targetId, 2));
  await reject(
    api.command(reviewer, command("execute", targetId, 3)),
    "FORBIDDEN",
  );
  const execute = command("execute", targetId, 3);
  assert.deepEqual(
    await api.command(owner, execute),
    await api.command(owner, execute),
  );
  const order = await api.order(owner, f01);
  assert.equal(order.refunded, 100000);
  assert.equal(order.pending, 0);
  assert.equal(order.net, 709000);
  assert.equal(order.payable, 809000);
  const after = await orderService.get(owner, f01);
  assert.deepEqual(after, before);
  assert.equal(values.has(inventoryStorageKey), false);
  assert.equal(values.has(orderStorageKey), false);
  assert.equal(
    (await api.refund(owner, targetId)).events.filter(
      ({ kind }) => kind === "outcome-succeeded",
    ).length,
    1,
  );
});

test("competing refund requests, bounds and changed idempotency payloads", async () => {
  const { api } = setup();
  await reject(api.command(maker, request("PAY-F01", 810000)), "CAPACITY");
  await reject(api.command(maker, request("PAY-F01", -3)), "AMOUNT");
  const input = request("PAY-F01", 700000);
  const accepted = await api.command(maker, input);
  assert.deepEqual(await api.command(maker, input), accepted);
  await reject(
    api.command(maker, { ...request(), commandId: "new" }),
    "DUPLICATE",
  );
  await reject(
    api.command(maker, { ...request(), commandId: "competing" }),
    "STALE",
  );
  await reject(
    api.command(maker, {
      ...request("PAY-F01", 120000),
      commandId: "capacity",
      version: 2,
    }),
    "CAPACITY",
  );
  assert.equal((await api.payment(maker, "PAY-F01")).refunds.length, 1);
});

test("rejection and cancellation release capacity while full refunds reserve the confirmed amount", async () => {
  const { api } = setup();
  const full = await api.command(maker, request("PAY-F01", 809000, "full"));
  assert.equal((await api.payment(maker, "PAY-F01")).amounts.remaining, 0);
  await api.command(reviewer, {
    type: "reject",
    commandId: "reject1",
    targetId: full.targetId,
    version: 1,
    reason: "بازبینی مجدد",
  });
  assert.equal((await api.payment(maker, "PAY-F01")).amounts.remaining, 809000);
  const second = await api.command(maker, {
    ...request(),
    commandId: "second",
    version: 3,
  });
  await api.command(maker, {
    type: "cancel",
    commandId: "cancel",
    targetId: second.targetId,
    version: 1,
    reason: "انصراف",
  });
  assert.equal((await api.payment(maker, "PAY-F01")).amounts.remaining, 809000);
  await reject(
    api.command(owner, command("execute", second.targetId, 2)),
    "STATE",
  );
});

test("definitive failure is retryable with attempt history and unknown outcome retains capacity", async () => {
  const { api, runtime, storage } = setup();
  await api.command(owner, command("retry", "REF-FAILED", 1));
  const row = await api.refund(owner, "REF-FAILED");
  assert.deepEqual(
    row.refund.attempts.map(({ state }) => state),
    ["failed", "succeeded"],
  );
  assert.equal(row.amounts.refunded, 60000);
  await reject(
    api.command(owner, command("retry", "REF-UNKNOWN", 1)),
    "UNKNOWN",
  );
  assert.equal(
    (await api.payment(owner, "PAY-UNKNOWN")).amounts.pending,
    160000,
  );
  const mock = financeFixtures();
  mock.refunds = mock.refunds.filter(
    ({ paymentId }) => paymentId !== "PAY-UNKNOWN",
  );
  storage.setItem(financeStorageKey, JSON.stringify(mock));
  const created = await api.command(maker, request("PAY-UNKNOWN", 85000));
  await api.command(reviewer, command("reviewRefund", created.targetId, 1));
  await api.command(reviewer, command("approve", created.targetId, 2));
  await api.command(owner, command("execute", created.targetId, 3));
  assert.equal(
    (await createFinanceService(runtime).refund(owner, created.targetId)).refund
      .state,
    "unknown",
  );
  assert.equal(
    (await api.payment(owner, "PAY-UNKNOWN")).amounts.pending,
    85000,
  );
});

test("multiple partial refunds and repeated provider evidence produce one accepted success", async () => {
  const { api } = setup();
  const before = await api.payment(owner, "PAY-HISTORY");
  assert.equal(before.amounts.refunded, 170000);
  assert.equal(before.amounts.pending, 40000);
  const { targetId } = await api.command(maker, request("PAY-HISTORY", 80000));
  await api.command(reviewer, command("reviewRefund", targetId, 1));
  await api.command(reviewer, command("approve", targetId, 2));
  await api.command(owner, command("execute", targetId, 3));
  const row = await api.refund(owner, targetId);
  assert.equal(row.refund.attempts.length, 1);
  assert.equal(
    row.events.filter(({ kind }) => kind === "outcome-succeeded").length,
    1,
  );
  assert.equal(row.amounts.refunded, 250000);
});

test("cancelled paid order preserves capture and closes derived follow-up after full refund", async () => {
  const { api, runtime, values } = setup();
  const order = createOrderService(runtime);
  const base = {
    version: 1,
    commandId: "order-cancel-request",
    reason: "customer",
    note: "",
  } as const;
  await order.command(owner, f02, { ...base, type: "requestCancel" });
  const cancelled = await order.command(owner, f02, {
    ...base,
    type: "cancel",
    version: 2,
    commandId: "order-cancel",
  });
  assert.equal(cancelled.paymentStatus, "paid");
  assert.equal((await api.order(owner, f02)).followUp, true);
  const before = values.get(orderStorageKey);
  const full = await api.command(maker, request("PAY-F02", 809000, "full"));
  await api.command(reviewer, command("reviewRefund", full.targetId, 1));
  await api.command(reviewer, command("approve", full.targetId, 2));
  await api.command(owner, command("execute", full.targetId, 3));
  const summary = await api.order(owner, f02);
  assert.equal(summary.net, 0);
  assert.equal(summary.followUp, false);
  assert.equal(summary.payable, 809000);
  assert.equal(summary.captures[0].amount, 809000);
  assert.equal(values.get(orderStorageKey), before);
  assert.equal(values.has(inventoryStorageKey), false);
});

test("reconciliation detects the documented cases, acknowledges immutably and reopens on new evidence", async () => {
  const { api, storage } = setup();
  const rows = await api.list(owner, "issues", { pageSize: 100 });
  for (const type of [
    "multiple",
    "unmatched",
    "amount",
    "duplicate_reference",
    "missing_payment",
    "settlement_amount",
    "settlement_missing",
    "unknown_refund",
  ])
    assert.ok(
      rows.items.some((row) => row.type === type),
      type,
    );
  const duplicate = rows.items.find((row) => row.type === "multiple");
  assert.ok(duplicate);
  const before = await api.payment(owner, "PAY-DUP-A");
  const scan = { type: "reconcile", commandId: "scan" } as const;
  assert.deepEqual(
    await api.command(maker, scan),
    await api.command(maker, scan),
  );
  await api.command(maker, {
    type: "reviewIssue",
    version: 1,
    targetId: duplicate.id,
    commandId: "review",
    reason: "بررسی شد",
  });
  await api.command(reviewer, {
    type: "resolveIssue",
    version: 2,
    targetId: duplicate.id,
    commandId: "resolve",
    reason: "ثبت شواهد",
  });
  assert.equal(
    (await api.issue(reviewer, duplicate.id)).issue.state,
    "resolved",
  );
  assert.deepEqual(
    (await api.payment(owner, "PAY-DUP-A")).capture,
    before.capture,
  );
  await reject(api.command(maker, request("PAY-DUP-A")), "EVIDENCE");
  const current = JSON.parse(storage.getItem(financeStorageKey) ?? "");
  current.captures.push({
    ...current.captures.find(
      (row: { attemptId: string }) => row.attemptId === "PAY-DUP-A",
    ),
    id: "CAP-NEW-CHANGED",
  });
  storage.setItem(financeStorageKey, JSON.stringify(current));
  assert.equal((await api.issue(reviewer, duplicate.id)).issue.state, "open");
});

test("report date boundary is Tehran and refund belongs to the success date", async () => {
  const { api } = setup();
  assert.equal(dayInTehran("2026-12-16T20:30:00.000Z"), "2026-12-17");
  assert.equal(dayInTehran("2026-12-16T20:29:59.000Z"), "2026-12-16");
  assert.deepEqual(periodRange("yesterday", new Date(now)), {
    from: "2026-12-16",
    to: "2026-12-16",
  });
  assert.equal(
    (await api.overview(owner, { from: "2026-12-17", to: "2026-12-17" }))
      .refunded,
    90000,
  );
  assert.equal(
    (
      await api.list(owner, "refunds", {
        status: "succeeded",
        from: "2026-12-17",
        to: "2026-12-17",
      })
    ).total,
    1,
  );
  assert.equal(
    (await api.list(owner, "settlements", { status: "review" })).total,
    1,
  );
  assert.equal(sum([Number.MAX_SAFE_INTEGER, 1]), null);
  assert.equal(sum([0, null]), null);
  assert.equal(parseMoneyInput("۸۰۹٬۰۰۰"), 809000);
  assert.equal(parseMoneyInput("8.5"), undefined);
});

test("CSV filters all pages and excludes private fields and spreadsheet formulas", async () => {
  const { api } = setup();
  const list = await api.list(maker, "payments", {
    pageSize: 10,
    search: "PAY",
  });
  assert.ok(list.total > list.items.length);
  const file = await api.export(maker, "payments", {
    pageSize: 10,
    search: "PAY",
  });
  assert.equal(file.split("\r\n").length, list.total + 1);
  assert.ok(file.startsWith('\uFEFF"شناسه"'));
  for (const field of ["demo-payment-1", "0042", "مشتری کاملاً آزمایشی"])
    assert.ok(!file.includes(field));
  assert.ok(
    (await api.export(maker, "payments", { search: "PAY-F01" })).includes(
      "PAY-F01",
    ),
  );
  assert.ok(
    !(await api.export(maker, "payments", { search: "PAY-F01" })).includes(
      "PAY-F02",
    ),
  );
  await reject(api.export(reviewer, "payments"), "FORBIDDEN");
  assert.match(
    encodeFinancialCsv(["الف"], [[" =SUM(A1)"], ['x,\n"y'], [-2]]),
    /"' =SUM\(A1\)"[\s\S]*"x,\n""y"[\s\S]*"-2"/,
  );
});

test("persistence failure is atomic and disabled runtime and cache isolate financial data", async () => {
  const disabled = setup(false);
  await reject(disabled.api.payment(owner, "PAY-F01"), "UNAVAILABLE");
  assert.equal(disabled.touched(), 0);
  const { api, values, fail } = setup();
  const before = await api.payment(owner, "PAY-F01");
  fail();
  await reject(api.command(maker, request()), "UNAVAILABLE");
  assert.deepEqual(await api.payment(owner, "PAY-F01"), before);
  assert.equal(values.size, 0);
  assert.equal(capacity(financeFixtures(), "PAY-VERIFY").confirmed, null);
  const client = new QueryClient();
  client.setQueryData([...financeKey, "owner"], before);
  const same = captureSessionCache(client);
  clearSessionCache(client);
  assert.equal(same(), false);
  assert.equal(client.getQueryData([...financeKey, "owner"]), undefined);
});
