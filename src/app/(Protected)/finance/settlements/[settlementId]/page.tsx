import { permissions as p } from "@/features/auth/authorization/permissions";
import { SettlementDetail } from "@/features/finance/components/FinanceDetails";
import { FinanceRoute } from "@/features/finance/FinanceRoute";

export const metadata = { title: "جزئیات تسویه" };
export default async function Page({
  params,
}: {
  params: Promise<{ settlementId: string }>;
}) {
  return (
    <FinanceRoute permission={p.settlementsRead}>
      <SettlementDetail id={(await params).settlementId} />
    </FinanceRoute>
  );
}
