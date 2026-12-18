import { redirect } from "next/navigation";
import { Suspense } from "react";
import { categoryNavigationItem } from "@/core/config/admin-navigation";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { CategoryManagement } from "@/features/categories/CategoryManagement";
import { Skeleton } from "@/shared/components/ui/skeleton";

export const metadata = { title: "دسته‌بندی‌ها" };

export default function Page() {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard
      policy={{
        mode: "all",
        permissions: categoryNavigationItem.requiredPermissions,
      }}
    >
      <Suspense
        fallback={
          <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />
        }
      >
        <CategoryManagement />
      </Suspense>
    </RoutePermissionGuard>
  );
}
