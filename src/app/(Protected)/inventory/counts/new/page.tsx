import { permissions } from "@/features/auth/authorization/permissions";
import { NewCount } from "@/features/inventory/components/CountPages";
import { InventoryRoute } from "@/features/inventory/InventoryRoute";
export const metadata = { title: "شمارش جدید" };
export default function Page() {
  return (
    <InventoryRoute
      required={[
        permissions.inventoryCountsRead,
        permissions.inventoryCountsCreate,
      ]}
    >
      <NewCount />
    </InventoryRoute>
  );
}
