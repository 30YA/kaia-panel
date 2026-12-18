import { redirect } from "next/navigation";
import { dashboardNavigationItem } from "@/core/config/admin-navigation";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { DashboardFeature } from "@/features/dashboard";

export const metadata = {
  title: "داشبورد",
  description: "نمای کلی داشبورد مدیریت",
};

export default function DashboardPage() {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard
      policy={{
        mode: "all",
        permissions: dashboardNavigationItem.requiredPermissions,
      }}
    >
      <DashboardFeature />
    </RoutePermissionGuard>
  );
}
