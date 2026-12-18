import { notFound } from "next/navigation";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { IssueDetail } from "@/features/finance/components/FinanceDetails";
import { FinanceRoute } from "@/features/finance/FinanceRoute";

export const metadata = { title: "جزئیات مغایرت" };
export default async function Page({
  params,
}: {
  params: Promise<{ issueId: string }>;
}) {
  let id: string;
  try {
    id = decodeURIComponent((await params).issueId);
  } catch {
    notFound();
  }
  return (
    <FinanceRoute permission={p.reconciliationRead}>
      <IssueDetail id={id} />
    </FinanceRoute>
  );
}
