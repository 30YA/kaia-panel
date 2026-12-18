import { permissions as p } from "@/features/auth/authorization/permissions";
import { FinanceOverview } from "@/features/finance/components/FinanceOverview";
import { FinanceRoute } from "@/features/finance/FinanceRoute";

export const metadata = { title: "نمای کلی مالی" };
export default function Page() {
  return (
    <FinanceRoute permission={p.financeSummaryRead}>
      <FinanceOverview />
    </FinanceRoute>
  );
}
