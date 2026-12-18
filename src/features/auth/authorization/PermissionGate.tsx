"use client";

import type { ReactNode } from "react";
import type { PermissionPolicy } from "./access";
import { usePermissions } from "./usePermissions";

export function PermissionGate({
  policy,
  children,
  fallback = null,
}: {
  policy: PermissionPolicy;
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { allows } = usePermissions();
  return allows(policy) ? children : fallback;
}
