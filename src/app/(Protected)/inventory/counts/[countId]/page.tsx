import { permissions } from "@/features/auth/authorization/permissions";
import { CountDetail } from "@/features/inventory/components/CountPages";
import { InventoryRoute } from "@/features/inventory/InventoryRoute";
export const metadata = { title: "جزئیات شمارش" };
export default async function Page({
  params,
}: {
  params: Promise<{ countId: string }>;
}) {
  return (
    <InventoryRoute required={[permissions.inventoryCountsRead]}>
      <CountDetail id={(await params).countId} />
    </InventoryRoute>
  );
}
