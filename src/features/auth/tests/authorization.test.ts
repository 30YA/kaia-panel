import assert from "node:assert/strict";
import { test } from "node:test";
import {
  adminNavigation,
  dashboardNavigationItem,
} from "../../../core/config/admin-navigation";
import {
  createMockAuthAdapter,
  mockSessionKey,
} from "../adapters/mock-auth.adapter";
import {
  getAccessIdentity,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  matchesPolicy,
  normalizePermissions,
} from "../authorization/access";
import { mockRoles, resolveMockPermissions } from "../authorization/mock-roles";
import {
  filterAdminNavigation,
  flattenNavigation,
} from "../authorization/navigation";
import { permissions as p } from "../authorization/permissions";
import type { AdminIdentity } from "../types";

const staff: AdminIdentity = {
  id: "staff",
  identifier: "staff",
  displayName: "آزمایشی",
  displayRole: "مالک فروشگاه",
  accountStatus: "active",
  roleIds: ["owner"],
  permissions: [p.dashboardRead, p.inventoryRead],
};

test("known effective permissions grant access independently of role names", () => {
  assert.equal(hasPermission(staff, p.dashboardRead), true);
  assert.equal(hasPermission(staff, p.rolesManage), false);
  assert.equal(hasPermission(staff, p.inventoryAdjust), false);
});

test("missing and disabled identities deny access", () => {
  assert.equal(hasPermission(undefined, p.dashboardRead), false);
  assert.equal(
    hasPermission({ ...staff, accountStatus: "disabled" }, p.dashboardRead),
    false,
  );
});

test("unknown permissions and wildcards deny access", () => {
  assert.equal(hasPermission(staff, "dashboard.write"), false);
  assert.equal(hasPermission(staff, "*"), false);
});

test("mock resolution ignores unknown roles and normalizes duplicate grants", () => {
  assert.deepEqual(resolveMockPermissions(["unknown", "toString"]), []);
  const resolved = resolveMockPermissions([
    "unknown",
    "inventory_manager",
    "inventory_manager",
    "analyst",
  ]);
  assert.equal(resolved.filter((value) => value === p.dashboardRead).length, 1);
  assert.ok(resolved.includes(p.inventoryAdjust));
  assert.ok(resolved.includes(p.analyticsRead));
  assert.deepEqual(
    normalizePermissions([p.dashboardRead, "*", null, p.dashboardRead]),
    [p.dashboardRead],
  );
});

test("mock role matrix distinguishes sensitive grants", () => {
  assert.equal(mockRoles.length, 10);
  assert.deepEqual(
    resolveMockPermissions(["owner"]).sort(),
    Object.values(p).sort(),
  );
  assert.deepEqual(
    resolveMockPermissions(["analyst"]).sort(),
    [p.analyticsRead, p.dashboardRead].sort(),
  );
  for (const [role, grant] of [
    ["administrator", p.rolesManage],
    ["administrator", p.refundsRequest],
    ["administrator", p.customersSensitiveRead],
    ["administrator", p.customersExport],
    ["catalog_manager", p.productsPriceUpdate],
    ["catalog_manager", p.inventoryAdjust],
    ["finance_operator", p.refundsApprove],
    ["finance_operator", p.refundsExecute],
    ["finance_reviewer", p.refundsRequest],
    ["finance_reviewer", p.refundsExecute],
    ["inventory_manager", p.financeRead],
    ["support_agent", p.financeRead],
    ["support_agent", p.customersSensitiveRead],
  ])
    assert.equal(
      resolveMockPermissions([role]).some((permission) => permission === grant),
      false,
    );
  assert.ok(
    resolveMockPermissions(["finance_operator"]).includes(p.refundsRequest),
  );
  assert.ok(
    resolveMockPermissions(["finance_reviewer"]).includes(p.refundsApprove),
  );
});

test("single, all and any policies enforce their documented semantics", () => {
  assert.equal(
    matchesPolicy(staff, { mode: "single", permission: p.dashboardRead }),
    true,
  );
  assert.equal(
    matchesPolicy(staff, {
      mode: "all",
      permissions: [p.dashboardRead, p.inventoryRead],
    }),
    true,
  );
  assert.equal(
    matchesPolicy(staff, {
      mode: "all",
      permissions: [p.dashboardRead, p.refundsRead],
    }),
    false,
  );
  assert.equal(
    matchesPolicy(staff, {
      mode: "any",
      permissions: [p.dashboardRead, p.refundsRead],
    }),
    true,
  );
  assert.equal(
    matchesPolicy(staff, {
      mode: "any",
      permissions: [p.refundsRead, p.ordersRead],
    }),
    false,
  );
});

test("empty, absent, malformed and partially unknown policies deny access", () => {
  assert.equal(matchesPolicy(staff), false);
  assert.equal(matchesPolicy(staff, { mode: "all", permissions: [] }), false);
  assert.equal(matchesPolicy(staff, { mode: "any", permissions: [] }), false);
  assert.equal(hasAnyPermission(staff, [p.dashboardRead, "*"]), false);
  assert.equal(hasAllPermissions(staff, new Array(1)), false);
  assert.equal(
    hasAnyPermission(staff, [p.dashboardRead, ...new Array(1)]),
    false,
  );
});

test("session access excludes loading, unauthenticated, error, disabled, invalid and expired states", () => {
  assert.equal(getAccessIdentity({ status: "loading" }), null);
  assert.equal(getAccessIdentity({ status: "unauthenticated" }), null);
  assert.equal(
    getAccessIdentity({ status: "error", error: "AUTH_UNAVAILABLE" }),
    null,
  );
  const state = {
    status: "authenticated",
    session: { identity: staff, expiresAt: 500 },
  } as const;
  assert.equal(getAccessIdentity(state, 499), staff);
  assert.equal(getAccessIdentity(state, 500), null);
  assert.equal(
    getAccessIdentity(
      { ...state, session: { ...state.session, expiresAt: Infinity } },
      499,
    ),
    null,
  );
  assert.equal(
    getAccessIdentity(
      {
        ...state,
        session: {
          ...state.session,
          identity: { ...staff, accountStatus: "disabled" },
        },
      },
      499,
    ),
    null,
  );
});

test("dashboard navigation and direct-route policy use the same permission requirements", () => {
  const policy = {
    mode: "all",
    permissions: dashboardNavigationItem.requiredPermissions,
  } as const;
  for (const identity of [staff, { ...staff, permissions: [] }, null]) {
    const groups = filterAdminNavigation(adminNavigation, (required) =>
      hasAllPermissions(identity, required),
    );
    assert.equal(groups.length > 0, matchesPolicy(identity, policy));
  }
});

test("navigation and search hide unavailable, denied and nested items and remove empty groups", () => {
  const nested = {
    ...dashboardNavigationItem,
    id: "nested",
    requiredPermissions: [p.inventoryRead],
  };
  const denied = {
    ...dashboardNavigationItem,
    id: "denied",
    requiredPermissions: [p.refundsRead],
  };
  const planned = {
    ...dashboardNavigationItem,
    id: "planned",
    availability: "planned",
  } as const;
  const root = {
    ...dashboardNavigationItem,
    children: [nested, denied, planned],
  };
  const groups = filterAdminNavigation(
    [
      { id: "overview", title: "Overview", items: [root] },
      {
        id: "empty",
        title: "Empty",
        items: [{ ...denied, children: [nested] }, planned],
      },
    ],
    (required) => hasAllPermissions(staff, required),
  );
  assert.deepEqual(
    groups.map((group) => group.id),
    ["overview"],
  );
  assert.deepEqual(
    flattenNavigation(groups.flatMap((group) => group.items)).map(
      ({ item, depth }) => [item.id, depth],
    ),
    [
      ["dashboard", 0],
      ["nested", 1],
    ],
  );
});

test("mock sessions reject legacy records and resolve fresh permission metadata from fixtures", async () => {
  const storage = new Map<string, string>([
    [
      "kaia-admin:mock-session:v1",
      JSON.stringify({ id: "demo-manager", expiresAt: 2000 }),
    ],
  ]);
  const adapter = createMockAuthAdapter(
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

  assert.deepEqual(await adapter.getSession(), { status: "unauthenticated" });
  assert.equal(storage.has("kaia-admin:mock-session:v1"), false);
  for (const [identifier, granted, denied] of [
    ["demo-manager", p.productsCreate, p.inventoryAdjust],
    ["demo-staff", p.inventoryAdjust, p.productsCreate],
  ] as const) {
    const result = await adapter.login({ identifier, password: "kaia-demo" });
    assert.ok(result.ok);
    assert.ok(hasPermission(result.session.identity, granted));
    assert.equal(hasPermission(result.session.identity, denied), false);
    assert.deepEqual(
      Object.keys(JSON.parse(storage.get(mockSessionKey) ?? "{}")),
      ["id", "expiresAt"],
    );
  }
  const denied = await adapter.login({
    identifier: "demo-no-access",
    password: "kaia-demo",
  });
  assert.ok(denied.ok);
  assert.equal(hasPermission(denied.session.identity, p.dashboardRead), false);
});
