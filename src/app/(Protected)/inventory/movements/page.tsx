import { permissions } from "@/features/auth/authorization/permissions";
import { MovementHistory } from "@/features/inventory/components/HistoryPages";
import { InventoryRoute } from "@/features/inventory/InventoryRoute";
export const metadata = { title: "گردش موجودی" };
export default function Page() {
  return (
    <InventoryRoute required={[permissions.inventoryHistoryRead]}>
      <MovementHistory />
    </InventoryRoute>
  );
}
