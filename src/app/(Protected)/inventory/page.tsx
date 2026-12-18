import { permissions } from "@/features/auth/authorization/permissions";
import { InventoryPage } from "@/features/inventory/components/InventoryPages";
import { InventoryRoute } from "@/features/inventory/InventoryRoute";
export const metadata = { title: "مدیریت موجودی" };
export default function Page() {
  return (
    <InventoryRoute required={[permissions.inventoryRead]}>
      <InventoryPage />
    </InventoryRoute>
  );
}
