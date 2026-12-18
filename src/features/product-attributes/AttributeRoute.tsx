import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import {
  type Permission,
  permissions,
} from "@/features/auth/authorization/permissions";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { Skeleton } from "@/shared/components/ui/skeleton";

export function AttributeRoute({
  children,
  permission = permissions.attributesRead,
}: {
  children: ReactNode;
  permission?: Permission;
}) {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard
      policy={{
        mode: "all",
        permissions: [permissions.attributesRead, permission],
      }}
    >
      <Suspense
        fallback={
          <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />
        }
      >
        {children}
      </Suspense>
    </RoutePermissionGuard>
  );
}
