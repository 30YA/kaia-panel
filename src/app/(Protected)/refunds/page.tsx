import { permissions as p } from "@/features/auth/authorization/permissions";
import { FinanceList } from "@/features/finance/components/FinanceLists";
import { FinanceRoute } from "@/features/finance/FinanceRoute";

export const metadata = { title: "بازپرداخت‌ها" };
export default function Page() {
  return (
    <FinanceRoute permission={p.refundsRead}>
      <FinanceList resource="refunds" />
    </FinanceRoute>
  );
}
