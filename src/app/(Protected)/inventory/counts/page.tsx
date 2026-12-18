import { permissions } from "@/features/auth/authorization/permissions";
import { CountHistory } from "@/features/inventory/components/CountPages";
import { InventoryRoute } from "@/features/inventory/InventoryRoute";
export const metadata = { title: "شمارش انبار" };
export default function Page() {
  return (
    <InventoryRoute required={[permissions.inventoryCountsRead]}>
      <CountHistory />
    </InventoryRoute>
  );
}
