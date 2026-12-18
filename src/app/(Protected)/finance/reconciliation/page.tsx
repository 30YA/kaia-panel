import { permissions as p } from "@/features/auth/authorization/permissions";
import { FinanceList } from "@/features/finance/components/FinanceLists";
import { FinanceRoute } from "@/features/finance/FinanceRoute";

export const metadata = { title: "مغایرت‌های مالی" };
export default function Page() {
  return (
    <FinanceRoute permission={p.reconciliationRead}>
      <FinanceList resource="issues" />
    </FinanceRoute>
  );
}
