import { mockRoles, resolveMockPermissions } from "../authorization/mock-roles";
import type { AdminIdentity, AuthenticationService } from "../types";

const oldMockSessionKey = "kaia-admin:mock-session:v1";
export const mockSessionKey = "kaia-admin:mock-session:v2";
const sessionLifetimeMs = 30 * 60 * 1000;
const demoPassword = "kaia-demo";

const fixtures: readonly Omit<AdminIdentity, "permissions">[] = [
  {
    id: "demo-manager",
    identifier: "demo-manager",
    displayName: "مدیر آزمایشی",
    accountStatus: "active",
    displayRole: "مدیر",
    roleIds: ["administrator"],
  },
  {
    id: "demo-owner",
    identifier: "demo-owner",
    displayName: "مالک آزمایشی",
    accountStatus: "active",
    displayRole: "مالک",
    roleIds: ["owner"],
  },
  {
    id: "demo-fulfillment",
    identifier: "demo-fulfillment",
    displayName: "مسئول ارسال آزمایشی",
    accountStatus: "active",
    displayRole: "ارسال",
    roleIds: ["fulfillment_operator"],
  },
  {
    id: "demo-finance",
    identifier: "demo-finance",
    displayName: "کارشناس مالی آزمایشی",
    accountStatus: "active",
    displayRole: "کارشناس مالی آزمایشی",
    roleIds: ["finance_operator"],
  },
  {
    id: "demo-finance-reviewer",
    identifier: "demo-finance-reviewer",
    displayName: "بازبین مالی آزمایشی",
    accountStatus: "active",
    displayRole: "بازبین مالی آزمایشی",
    roleIds: ["finance_reviewer"],
  },
  {
    id: "demo-staff",
    identifier: "demo-staff",
    displayName: "کارمند آزمایشی",
    accountStatus: "active",
    displayRole: "کارمند",
    roleIds: ["inventory_manager"],
  },
  {
    id: "demo-no-access",
    identifier: "demo-no-access",
    displayName: "کارمند آزمایشی بدون دسترسی",
    accountStatus: "active",
    displayRole: "بدون نقش",
    roleIds: [],
  },
  {
    id: "demo-disabled",
    identifier: "demo-disabled",
    displayName: "حساب آزمایشی غیرفعال",
    accountStatus: "disabled",
    displayRole: "کارمند",
    roleIds: [],
  },
];

function resolveIdentity(
  fixture: Omit<AdminIdentity, "permissions">,
): AdminIdentity {
  return {
    ...fixture,
    displayRole:
      mockRoles.find((role) => fixture.roleIds.includes(role.id))
        ?.displayName ?? fixture.displayRole,
    permissions: resolveMockPermissions(fixture.roleIds),
  };
}

export function createMockAuthAdapter(
  getStorage: () => Pick<Storage, "getItem" | "setItem" | "removeItem">,
  now: () => number = Date.now,
): AuthenticationService {
  return {
    async login(input) {
      const identity = fixtures.find(
        ({ identifier }) =>
          identifier === input.identifier.trim().toLowerCase(),
      );
      if (!identity || input.password !== demoPassword) {
        return { ok: false, error: "INVALID_CREDENTIALS" };
      }
      if (identity.accountStatus === "disabled") {
        return { ok: false, error: "ACCOUNT_DISABLED" };
      }
      const expiresAt = now() + sessionLifetimeMs;
      try {
        const storage = getStorage();
        storage.removeItem(oldMockSessionKey);
        storage.setItem(
          mockSessionKey,
          JSON.stringify({ id: identity.id, expiresAt }),
        );
        return {
          ok: true,
          session: { identity: resolveIdentity(identity), expiresAt },
        };
      } catch {
        return { ok: false, error: "AUTH_UNAVAILABLE" };
      }
    },

    async getSession() {
      try {
        const storage = getStorage();
        storage.removeItem(oldMockSessionKey);
        const raw = storage.getItem(mockSessionKey);
        if (!raw) return { status: "unauthenticated" };

        let saved: { id?: unknown; expiresAt?: unknown } | null = null;
        try {
          saved = JSON.parse(raw);
        } catch {
          // Discard unreadable demo state.
        }
        const identity = fixtures.find(({ id }) => id === saved?.id);
        const expiresAt = saved?.expiresAt;
        if (
          identity?.accountStatus !== "active" ||
          typeof expiresAt !== "number" ||
          !Number.isSafeInteger(expiresAt) ||
          expiresAt > now() + sessionLifetimeMs
        ) {
          storage.removeItem(mockSessionKey);
          return { status: "unauthenticated" };
        }
        if (expiresAt <= now()) {
          storage.removeItem(mockSessionKey);
          return { status: "unauthenticated", reason: "expired" };
        }
        return {
          status: "authenticated",
          session: { identity: resolveIdentity(identity), expiresAt },
        };
      } catch {
        return { status: "error", error: "AUTH_UNAVAILABLE" };
      }
    },

    async logout() {
      const storage = getStorage();
      storage.removeItem(mockSessionKey);
      storage.removeItem(oldMockSessionKey);
    },
  };
}
