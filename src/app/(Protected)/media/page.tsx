import { redirect } from "next/navigation";
import { Suspense } from "react";
import { permissions } from "@/features/auth/authorization/permissions";
import { RoutePermissionGuard } from "@/features/auth/authorization/RoutePermissionGuard";
import { isMockAuthEnabled } from "@/features/auth/service";
import { MediaLibrary } from "@/features/media/MediaUi";
import { Skeleton } from "@/shared/components/ui/skeleton";
export const metadata = { title: "رسانه‌ها" };
export default function Page() {
  if (!isMockAuthEnabled(process.env.NODE_ENV)) redirect("/login");
  return (
    <RoutePermissionGuard
      policy={{ mode: "single", permission: permissions.mediaRead }}
    >
      <Suspense
        fallback={
          <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />
        }
      >
        <MediaLibrary />
      </Suspense>
    </RoutePermissionGuard>
  );
}
