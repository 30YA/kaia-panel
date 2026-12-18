import { permissions as p } from "@/features/auth/authorization/permissions";
import { OrderDetailPage } from "@/features/orders/components/OrderDetailPage";
import { OrderRoute } from "@/features/orders/OrderRoute";

export const metadata = { title: "جزئیات سفارش" };
export default async function Page({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  return (
    <OrderRoute required={[p.ordersRead]}>
      <OrderDetailPage id={(await params).orderId} />
    </OrderRoute>
  );
}
