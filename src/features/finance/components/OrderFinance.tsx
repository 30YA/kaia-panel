"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { useCatalogActor } from "@/features/products/components/catalog-ui";
import { Badge } from "@/shared/components/ui/badge";
import { finance, financeKey } from "../service";
import {
  Facts,
  hrefFor,
  issueTypesFa,
  lookup,
  paymentLabels,
  QueryFeedback,
  refundLabels,
  toman,
} from "./finance-ui";

export function OrderFinance({ id }: { id: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const enabled =
    can(p.financeRead) && can(p.financeSummaryRead) && can(p.ordersRead);
  const result = useQuery({
    queryKey: [...financeKey, "order", actor?.id, id],
    queryFn: () => finance.order(actor, id),
    enabled,
  });
  if (!enabled) return null;
  if (!result.data || result.isError)
    return (
      <QueryFeedback
        pending={result.isPending}
        error={result.error}
        retry={() => void result.refetch()}
      />
    );
  const row = result.data;
  return (
    <Facts
      title="عملیات مالی سفارش"
      entries={[
        ["مبلغ سفارش", toman(row.payable)],
        ["پرداخت تأییدشده", toman(row.confirmed)],
        ["بازپرداخت موفق", toman(row.refunded)],
        ["بازپرداخت در انتظار", toman(row.pending)],
        ["خالص دریافتی", toman(row.net)],
        [
          "پیگیری مالی",
          row.followUp ? (
            <Badge key="follow" variant="destructive">
              پیگیری مالی لازم است
            </Badge>
          ) : (
            "پیگیری باز ثبت نشده است"
          ),
        ],
        ...(can(p.paymentsRead)
          ? [
              [
                "تلاش‌های پرداخت",
                row.attempts.length ? (
                  <ul key="attempts" className="space-y-1">
                    {row.attempts.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <Link
                          className="underline"
                          href={hrefFor("payments", payment.id)}
                        >
                          <bdi>{payment.id}</bdi>
                        </Link>
                        <span>{lookup(paymentLabels, payment.state)}</span>
                        {payment.eligible && (
                          <Link
                            className="underline"
                            href={`${hrefFor("payments", payment.id)}?refund=1`}
                          >
                            درخواست بازپرداخت
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  "شواهد تلاش پرداخت در دسترس نیست"
                ),
              ] as const,
              [
                "تراکنش‌های تأییدشده",
                row.captures.length ? (
                  <ul key="captures">
                    {row.captures.map((entry) => (
                      <li key={entry.id}>
                        <Link
                          className="underline"
                          href={hrefFor("payments", entry.attemptId)}
                        >
                          <bdi>{entry.id}</bdi>
                        </Link>{" "}
                        · {toman(entry.amount)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  "شواهد تأیید در دسترس نیست"
                ),
              ] as const,
            ]
          : []),
        ...(can(p.refundsRead)
          ? [
              [
                "بازپرداخت‌ها",
                row.refunds.length ? (
                  <ul key="refunds">
                    {row.refunds.map((refund) => (
                      <li key={refund.id}>
                        <Link
                          className="break-all underline"
                          href={hrefFor("refunds", refund.id)}
                        >
                          <bdi>{refund.id}</bdi>
                        </Link>{" "}
                        · {lookup(refundLabels, refund.state)} ·{" "}
                        {toman(refund.amount)}
                      </li>
                    ))}
                  </ul>
                ) : (
                  "درخواستی ثبت نشده است"
                ),
              ] as const,
            ]
          : []),
        ...(can(p.reconciliationRead)
          ? [
              [
                "مغایرت‌ها",
                row.issues.length ? (
                  <ul key="issues">
                    {row.issues.map((issue) => (
                      <li key={issue.id}>
                        <Link
                          className="underline"
                          href={hrefFor("issues", issue.id)}
                        >
                          {lookup(issueTypesFa, issue.type)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  "مغایرتی ثبت نشده است"
                ),
              ] as const,
            ]
          : []),
      ]}
    />
  );
}
