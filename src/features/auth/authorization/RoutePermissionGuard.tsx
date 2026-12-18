"use client";

import type { PropsWithChildren } from "react";
import { useAdminAuth } from "../components/AuthProvider";
import { AccessDenied } from "./AccessDenied";
import type { PermissionPolicy } from "./access";
import { PermissionGate } from "./PermissionGate";

// Mount under AuthGuard so session resolution and login redirects happen first.
export function RoutePermissionGuard({
  policy,
  children,
}: PropsWithChildren<{ policy: PermissionPolicy }>) {
  const { state } = useAdminAuth();
  if (state.status !== "authenticated") return null;

  return (
    <PermissionGate policy={policy} fallback={<AccessDenied />}>
      {children}
    </PermissionGate>
  );
}
