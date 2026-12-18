import { permissions as p } from "@/features/auth/authorization/permissions";
import { RefundDetail } from "@/features/finance/components/FinanceDetails";
import { FinanceRoute } from "@/features/finance/FinanceRoute";

export const metadata = { title: "جزئیات بازپرداخت" };
export default async function Page({
  params,
}: {
  params: Promise<{ refundId: string }>;
}) {
  return (
    <FinanceRoute permission={p.refundsRead}>
      <RefundDetail id={(await params).refundId} />
    </FinanceRoute>
  );
}
