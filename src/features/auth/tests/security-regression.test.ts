import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import { dashboardNavigationItem } from "../../../core/config/admin-navigation";
import {
  captureSessionCache,
  clearSessionCache,
} from "../../../core/utils/session-cache";
import {
  createMockAuthAdapter,
  mockSessionKey,
} from "../adapters/mock-auth.adapter";
import { resolveAuthorizedDestination } from "../authorization/navigation";
import { permissions } from "../authorization/permissions";
import { safeAdminReturnPath } from "../redirect";

test("unsupported storage versions and malformed expiry cannot restore an identity", async () => {
  const unknownVersion = "kaia-admin:mock-session:v999";
  const storage = new Map([
    [unknownVersion, JSON.stringify({ id: "demo-manager", expiresAt: 2000 })],
  ]);
  const auth = createMockAuthAdapter(
    () => ({
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => {
        storage.set(key, value);
      },
      removeItem: (key) => {
        storage.delete(key);
      },
    }),
    () => 1000,
  );

  assert.deepEqual(await auth.getSession(), { status: "unauthenticated" });
  for (const expiresAt of [null, "2000", 1.5, 9_000_000]) {
    storage.set(
      mockSessionKey,
      JSON.stringify({ id: "demo-manager", expiresAt }),
    );
    assert.deepEqual(await auth.getSession(), { status: "unauthenticated" });
    assert.equal(storage.has(mockSessionKey), false);
  }
});

test("inaccessible return destinations fall back only to visible items", () => {
  const group = {
    id: "test",
    title: "Test",
    items: [
      { ...dashboardNavigationItem, id: "test-report", href: "/test-report" },
    ],
  };
  assert.equal(
    resolveAuthorizedDestination(safeAdminReturnPath("/dashboard"), [group]),
    "/test-report",
  );
  assert.equal(
    resolveAuthorizedDestination(safeAdminReturnPath("/%2fother.example"), []),
    undefined,
  );
});

test("cache clearing cancels pending queries and invalidates late callbacks across an identity switch", async () => {
  const client = new QueryClient();
  const key = ["private"];
  client.setQueryData(["older"], "manager-only");
  const managerCallback = captureSessionCache(client);
  let deliver!: (value: string) => void;
  const response = new Promise<string>((resolve) => {
    deliver = resolve;
  });
  const pending = client.fetchQuery({ queryKey: key, queryFn: () => response });
  const cancellation = assert.rejects(pending, {
    name: "Error",
    message: "CancelledError",
  });

  clearSessionCache(client);
  assert.equal(client.getQueryData(["older"]), undefined);
  const staffCallback = captureSessionCache(client);
  client.setQueryData(key, "staff-only");
  deliver("late manager response");
  await cancellation;
  assert.equal(managerCallback(), false);
  assert.equal(staffCallback(), true);
  assert.equal(client.getQueryData(key), "staff-only");
  clearSessionCache(client);
});

test("handoff permission registry matches the source registry", () => {
  const exported = readFileSync(
    "docs/admin/handoff/phase-02/permission-registry.json",
    "utf8",
  );
  assert.deepEqual(JSON.parse(exported), {
    status: "draft",
    permissions: Object.values(permissions).sort(),
  });
});
