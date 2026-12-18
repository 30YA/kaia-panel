import { permissions as p } from "@/features/auth/authorization/permissions";
import { PaymentDetail } from "@/features/finance/components/FinanceDetails";
import { FinanceRoute } from "@/features/finance/FinanceRoute";

export const metadata = { title: "جزئیات تراکنش" };
export default async function Page({
  params,
}: {
  params: Promise<{ paymentId: string }>;
}) {
  return (
    <FinanceRoute permission={p.paymentsRead}>
      <PaymentDetail id={(await params).paymentId} />
    </FinanceRoute>
  );
}
