import type { AdminIdentity, AuthenticationState } from "../types";
import { isPermission, type Permission } from "./permissions";

export type PermissionPolicy =
  | { mode: "single"; permission: Permission }
  | { mode: "all" | "any"; permissions: readonly Permission[] };

export function normalizePermissions(values: readonly unknown[]): Permission[] {
  return [...new Set(values.filter(isPermission))];
}

export function hasPermission(
  identity: AdminIdentity | null | undefined,
  permission: unknown,
): boolean {
  return (
    identity?.accountStatus === "active" &&
    isPermission(permission) &&
    Array.isArray(identity.permissions) &&
    identity.permissions.includes(permission)
  );
}

export function hasAllPermissions(
  identity: AdminIdentity | null | undefined,
  required: readonly unknown[],
): boolean {
  return (
    Array.isArray(required) &&
    required.length > 0 &&
    Array.from(required).every((permission) =>
      hasPermission(identity, permission),
    )
  );
}

export function hasAnyPermission(
  identity: AdminIdentity | null | undefined,
  required: readonly unknown[],
): boolean {
  return (
    Array.isArray(required) &&
    required.length > 0 &&
    Array.from(required).every(isPermission) &&
    required.some((permission) => hasPermission(identity, permission))
  );
}

export function matchesPolicy(
  identity: AdminIdentity | null | undefined,
  policy?: PermissionPolicy,
): boolean {
  switch (policy?.mode) {
    case "single":
      return hasPermission(identity, policy.permission);
    case "all":
      return (
        Array.isArray(policy.permissions) &&
        hasAllPermissions(identity, policy.permissions)
      );
    case "any":
      return (
        Array.isArray(policy.permissions) &&
        hasAnyPermission(identity, policy.permissions)
      );
    default:
      return false;
  }
}

export function getAccessIdentity(
  state: AuthenticationState,
  now = Date.now(),
): AdminIdentity | null {
  if (
    state.status !== "authenticated" ||
    state.session.identity.accountStatus !== "active" ||
    !Number.isSafeInteger(state.session.expiresAt) ||
    state.session.expiresAt <= now
  )
    return null;

  return state.session.identity;
}
