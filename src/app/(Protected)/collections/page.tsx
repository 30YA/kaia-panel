import { redirect } from "next/navigation";
import { Suspense } from "react";
import { collectionNavigationItem } from "@/core/config/admin-navigation";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { CollectionManagement } from "@/features/collections/CollectionManagement";
import { Skeleton } from "@/shared/components/ui/skeleton";

export const metadata = { title: "کالکشن‌ها" };

export default function Page() {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard
      policy={{
        mode: "all",
        permissions: collectionNavigationItem.requiredPermissions,
      }}
    >
      <Suspense
        fallback={
          <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />
        }
      >
        <CollectionManagement />
      </Suspense>
    </RoutePermissionGuard>
  );
}
