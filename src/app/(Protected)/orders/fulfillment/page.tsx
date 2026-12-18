import { permissions as p } from "@/features/auth/authorization/permissions";
import { OrderLists } from "@/features/orders/components/OrderLists";
import { OrderRoute } from "@/features/orders/OrderRoute";

export const metadata = { title: "صف آماده‌سازی" };
export default function Page() {
  return (
    <OrderRoute required={[p.ordersRead, p.ordersProcess]}>
      <OrderLists queue />
    </OrderRoute>
  );
}
