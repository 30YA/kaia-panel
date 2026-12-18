import { permissions as p } from "@/features/auth/authorization/permissions";
import { ShipmentsPage } from "@/features/orders/components/OrderLists";
import { OrderRoute } from "@/features/orders/OrderRoute";

export const metadata = { title: "مرسوله‌ها" };
export default function Page() {
  return (
    <OrderRoute required={[p.ordersRead, p.shipmentsRead]}>
      <ShipmentsPage />
    </OrderRoute>
  );
}
