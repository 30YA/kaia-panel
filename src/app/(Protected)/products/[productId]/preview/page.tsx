import { redirect } from "next/navigation";
import { Suspense } from "react";
import { permissions } from "@/features/auth/authorization/permissions";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { ProductEditor } from "@/features/products/components/ProductEditor";
import { Skeleton } from "@/shared/components/ui/skeleton";
export const metadata = { title: "پیش‌نمایش محصول" };
export default async function Page({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard
      policy={{ mode: "single", permission: permissions.productsRead }}
    >
      <Suspense
        fallback={
          <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />
        }
      >
        <ProductEditor id={(await params).productId} preview />
      </Suspense>
    </RoutePermissionGuard>
  );
}
