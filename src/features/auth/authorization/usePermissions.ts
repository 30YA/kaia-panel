"use client";

import { useAdminAuth } from "../components/AuthProvider";
import {
  getAccessIdentity,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  matchesPolicy,
  type PermissionPolicy,
} from "./access";
import type { Permission } from "./permissions";

export function usePermissions() {
  const { state } = useAdminAuth();
  // Check the clock at the point of use as well as when the session timer fires.
  const identity = () => getAccessIdentity(state);
  return {
    can: (permission: Permission) => hasPermission(identity(), permission),
    canAll: (required: readonly Permission[]) =>
      hasAllPermissions(identity(), required),
    canAny: (required: readonly Permission[]) =>
      hasAnyPermission(identity(), required),
    allows: (policy: PermissionPolicy) => matchesPolicy(identity(), policy),
  };
}
