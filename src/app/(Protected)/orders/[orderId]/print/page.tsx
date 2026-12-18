import { notFound } from "next/navigation";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { OrderPrint } from "@/features/orders/components/OrderPrint";
import { OrderRoute } from "@/features/orders/OrderRoute";

export const metadata = { title: "چاپ سفارش" };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ kind?: string | string[] }>;
}) {
  const { orderId } = await params;
  const kind = (await searchParams).kind ?? "picking";
  if (kind !== "picking" && kind !== "packing") notFound();
  return (
    <OrderRoute
      required={[
        p.ordersRead,
        p.ordersPrint,
        ...(kind === "packing" ? [p.ordersCustomerDetailsRead] : []),
      ]}
    >
      <OrderPrint id={orderId} kind={kind} />
    </OrderRoute>
  );
}
