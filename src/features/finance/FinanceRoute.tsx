import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import {
  type Permission,
  permissions,
} from "@/features/auth/authorization/permissions";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { SessionScope } from "@/features/inventory/components/SessionScope";
import { Skeleton } from "@/shared/components/ui/skeleton";

export function FinanceRoute({
  permission,
  children,
}: {
  permission: Permission;
  children: ReactNode;
}) {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard
      policy={{
        mode: "all",
        permissions: [permissions.financeRead, permission],
      }}
    >
      <Suspense
        fallback={
          <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />
        }
      >
        <SessionScope>{children}</SessionScope>
      </Suspense>
    </RoutePermissionGuard>
  );
}
