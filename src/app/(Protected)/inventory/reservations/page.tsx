import { permissions } from "@/features/auth/authorization/permissions";
import { ReservationHistory } from "@/features/inventory/components/HistoryPages";
import { InventoryRoute } from "@/features/inventory/InventoryRoute";
export const metadata = { title: "رزروهای موجودی" };
export default function Page() {
  return (
    <InventoryRoute required={[permissions.inventoryReservationsRead]}>
      <ReservationHistory />
    </InventoryRoute>
  );
}
