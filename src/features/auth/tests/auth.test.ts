import assert from "node:assert/strict";
import { test } from "node:test";
import {
  createMockAuthAdapter,
  mockSessionKey,
} from "../adapters/mock-auth.adapter";
import { safeAdminReturnPath } from "../redirect";
import { createAuthenticationService } from "../service";

function setup() {
  const items = new Map<string, string>();
  let time = 1_000;
  const adapter = createMockAuthAdapter(
    () => ({
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => {
        items.set(key, value);
      },
      removeItem: (key) => {
        items.delete(key);
      },
    }),
    () => time,
  );
  return {
    adapter,
    items,
    advanceTo: (value: number) => {
      time = value;
    },
  };
}

const manager = { identifier: "demo-manager", password: "kaia-demo" };

test("manager and staff log in and restore distinct synthetic identities", async () => {
  for (const identifier of ["demo-manager", "demo-staff"]) {
    const { adapter, items } = setup();
    assert.deepEqual(await adapter.getSession(), { status: "unauthenticated" });
    const result = await adapter.login({ ...manager, identifier });
    assert.ok(result.ok);
    assert.equal(result.session.identity.id, identifier);
    assert.deepEqual(await adapter.getSession(), {
      status: "authenticated",
      session: result.session,
    });
    assert.deepEqual(JSON.parse(items.get(mockSessionKey) ?? "{}"), {
      id: identifier,
      expiresAt: result.session.expiresAt,
    });
  }
});

test("invalid and disabled logins cannot create sessions", async () => {
  const { adapter, items } = setup();
  assert.deepEqual(await adapter.login({ ...manager, password: "wrong" }), {
    ok: false,
    error: "INVALID_CREDENTIALS",
  });
  assert.deepEqual(
    await adapter.login({ ...manager, identifier: "demo-disabled" }),
    { ok: false, error: "ACCOUNT_DISABLED" },
  );
  assert.equal(items.size, 0);
});

test("session expires at the boundary and removes demo state", async () => {
  const { adapter, advanceTo, items } = setup();
  const result = await adapter.login(manager);
  assert.ok(result.ok);
  advanceTo(result.session.expiresAt - 1);
  assert.equal((await adapter.getSession()).status, "authenticated");
  advanceTo(result.session.expiresAt);
  assert.deepEqual(await adapter.getSession(), {
    status: "unauthenticated",
    reason: "expired",
  });
  assert.equal(items.size, 0);
});

test("malformed state and non-staff identity are discarded", async () => {
  const { adapter, items } = setup();
  for (const value of [
    "{",
    JSON.stringify({ id: "customer", expiresAt: 2000 }),
  ]) {
    items.set(mockSessionKey, value);
    assert.deepEqual(await adapter.getSession(), { status: "unauthenticated" });
    assert.equal(items.size, 0);
  }
});

test("logout removes session metadata and preserves unrelated state", async () => {
  const { adapter, items } = setup();
  items.set("theme", "dark");
  await adapter.login(manager);
  await adapter.logout();
  assert.deepEqual(await adapter.getSession(), { status: "unauthenticated" });
  assert.deepEqual([...items], [["theme", "dark"]]);
});

test("return paths are restricted to the active administrative destination", () => {
  assert.equal(safeAdminReturnPath("/dashboard"), "/dashboard");
  for (const target of [
    "https://example.com",
    "//example.com",
    "/\\example.com",
    "/%2fexample.com",
    "/login",
    "/dashboard/../login",
    ["//example.com"],
    undefined,
  ]) {
    assert.equal(safeAdminReturnPath(target), "/dashboard");
  }
});

test("production and unknown environments never read or write demo storage", async () => {
  for (const environment of ["production", "staging", undefined]) {
    const auth = createAuthenticationService(environment, () => {
      assert.fail("Demo storage accessed outside development or test");
    });
    assert.deepEqual(await auth.login(manager), {
      ok: false,
      error: "AUTH_UNAVAILABLE",
    });
    assert.deepEqual(await auth.getSession(), { status: "unauthenticated" });
    await auth.logout();
  }
});
