import { redirect } from "next/navigation";
import { type ReactNode, Suspense } from "react";
import type { Permission } from "@/features/auth/authorization/permissions";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { SessionScope } from "./components/SessionScope";

export function InventoryRoute({
  children,
  required,
}: {
  children: ReactNode;
  required: readonly Permission[];
}) {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard policy={{ mode: "all", permissions: required }}>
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
