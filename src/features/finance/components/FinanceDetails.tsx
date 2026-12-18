"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { useCatalogActor } from "@/features/products/components/catalog-ui";
import { Button } from "@/shared/components/ui/button";
import { Toaster } from "@/shared/components/ui/sonner";
import { difference, type Resource } from "../projections";
import { finance, financeKey } from "../service";
import { type Action, FinanceAction } from "./FinanceAction";
import {
  actionLabels,
  Facts,
  FinanceHeading,
  FinanceStatus,
  hrefFor,
  issueTypesFa,
  lookup,
  paymentLabels,
  QueryFeedback,
  reasons,
  refundLabels,
  refundTypes,
  Timeline,
  time,
  toman,
} from "./finance-ui";

const pageClass = "mx-auto max-w-6xl min-w-0 space-y-4 p-4 sm:p-6";
const paymentStatus = {
  ...paymentLabels,
  unverified: "شواهد تأیید موجود نیست",
  declined: "پرداخت رد شد",
};
const orderStatus = {
  confirmed: "تأییدشده",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
};
function OrderCard({
  order,
}: {
  order: Awaited<ReturnType<typeof finance.payment>>["order"];
}) {
  return (
    <Facts
      title="سفارش مرتبط"
      entries={
        order
          ? [
              [
                "شماره سفارش",
                order.link ? (
                  <Link
                    key="order"
                    className="underline"
                    href={`/orders/${encodeURIComponent(order.id)}`}
                  >
                    <bdi>{order.number}</bdi>
                  </Link>
                ) : (
                  <bdi key="order">{order.number}</bdi>
                ),
              ],
              ["وضعیت سفارش", lookup(orderStatus, order.status)],
              ["مبلغ سفارش", toman(order.payable)],
              ...(order.customer ? [["مشتری", order.customer] as const] : []),
            ]
          : [["سفارش", "پیوند معتبر در دسترس نیست"]]
      }
    />
  );
}
function Balance({
  amounts,
  requested,
}: {
  amounts: Awaited<ReturnType<typeof finance.payment>>["amounts"];
  requested?: number | null;
}) {
  return (
    <Facts
      title="خلاصه مالی پرداخت"
      entries={[
        ...(requested !== undefined
          ? [["مبلغ درخواست پرداخت", toman(requested)] as const]
          : []),
        ["پرداخت تأییدشده", toman(amounts.confirmed)],
        ["بازپرداخت موفق", toman(amounts.refunded)],
        ["رزرو بازپرداخت", toman(amounts.pending)],
        ["ماندهٔ قابل بازپرداخت", toman(amounts.remaining)],
        ["خالص دریافتی", toman(amounts.net)],
      ]}
    />
  );
}
function Links({
  resource,
  rows,
}: {
  resource: Resource;
  rows: { id: string; state: string; text?: string }[];
}) {
  return rows.length ? (
    <ul className="space-y-2">
      {rows.map((row) => (
        <li key={row.id} className="flex flex-wrap items-center gap-2">
          <Link
            className="break-all underline"
            href={hrefFor(resource, row.id)}
          >
            <bdi>{row.text ?? row.id}</bdi>
          </Link>
          <FinanceStatus resource={resource} value={row.state} />
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-muted-foreground">رکوردی ثبت نشده است.</p>
  );
}

export function PaymentDetail({ id }: { id: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const params = useSearchParams();
  const router = useRouter();
  const [action, setAction] = useState<Action | null>(() =>
    params.get("refund") === "1" ? "request" : null,
  );
  const result = useQuery({
    queryKey: [...financeKey, "payment", actor?.id, id],
    queryFn: () => finance.payment(actor, id),
    enabled: can(p.financeRead) && can(p.paymentsRead),
  });
  if (!result.data || result.isError)
    return (
      <QueryFeedback
        pending={result.isPending}
        error={result.error}
        retry={() => void result.refetch()}
      />
    );
  const detail = result.data;
  const { payment, order, capture, amounts } = detail;
  return (
    <div className={pageClass}>
      <FinanceHeading
        title={`پرداخت ${id}`}
        resource="payments"
        detail
        financeLink={can(p.financeSummaryRead)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <FinanceStatus resource="payments" value={payment.state} />
        {detail.eligible && (
          <Button onClick={() => setAction("request")}>
            {actionLabels.request}
          </Button>
        )}
        {can(p.financeNotesCreate) && (
          <Button variant="outline" onClick={() => setAction("note")}>
            {actionLabels.note}
          </Button>
        )}
      </div>
      {payment.state === "confirmed" &&
        !detail.eligible &&
        can(p.refundsRequest) && (
          <p className="text-sm text-muted-foreground">
            ظرفیت یا شواهد لازم برای درخواست بازپرداخت در دسترس نیست.
          </p>
        )}
      <Balance amounts={amounts} requested={payment.requested} />
      <Facts
        title="اطلاعات و شواهد پرداخت"
        entries={[
          ["درگاه", "درگاه آزمایشی"],
          ["روش", "آنلاین"],
          ["وضعیت شواهد", lookup(paymentStatus, detail.verification)],
          ["آغاز پرداخت", time(payment.initiatedAt)],
          ["زمان تأیید", time(capture?.confirmedAt ?? null)],
          ["زمان شکست", time(payment.failedAt)],
          ["علت شکست یا بررسی", lookup(paymentStatus, payment.failure)],
          ...(can(p.paymentsSensitiveRead)
            ? ([
                [
                  "مرجع پرداخت",
                  <bdi key="reference">{capture?.reference ?? "نامشخص"}</bdi>,
                ],
                [
                  "شناسهٔ ماسک‌شده",
                  <bdi key="mask">{capture?.maskedIdentifier ?? "نامشخص"}</bdi>,
                ],
              ] as const)
            : []),
          ...(can(p.settlementsRead)
            ? [
                [
                  "تسویه",
                  detail.settlement ? (
                    <Link
                      key="settlement"
                      className="underline"
                      href={hrefFor("settlements", detail.settlement)}
                    >
                      <bdi>{detail.settlement}</bdi>
                    </Link>
                  ) : (
                    "ثبت نشده"
                  ),
                ] as const,
              ]
            : []),
        ]}
      />
      <OrderCard order={order} />
      <Facts
        title="تلاش‌های مرتبط"
        entries={[
          [
            "تلاش‌های پرداخت",
            <Links key="attempts" resource="payments" rows={detail.related} />,
          ],
        ]}
      />
      {can(p.refundsRead) && (
        <Facts
          title="بازپرداخت‌های مرتبط"
          entries={[
            [
              "درخواست‌ها",
              <Links
                key="refunds"
                resource="refunds"
                rows={detail.refunds.map((row) => ({
                  ...row,
                  text: `${row.id} · ${toman(row.amount)}`,
                }))}
              />,
            ],
          ]}
        />
      )}
      {can(p.reconciliationRead) && (
        <Facts
          title="تطبیق مالی"
          entries={[
            [
              "مغایرت‌ها",
              <Links
                key="issues"
                resource="issues"
                rows={detail.issues.map((row) => ({
                  ...row,
                  text: lookup(issueTypesFa, row.type),
                }))}
              />,
            ],
          ]}
        />
      )}
      <Timeline events={detail.events} />
      {can(p.financeNotesRead) && (
        <Facts
          title="یادداشت‌های داخلی مالی"
          entries={[
            [
              "یادداشت‌ها",
              detail.notes.length ? (
                <ul key="notes" className="space-y-2">
                  {detail.notes.map((note) => (
                    <li
                      className="whitespace-pre-wrap break-words"
                      key={note.id}
                    >
                      {note.text} · {note.author} · {time(note.at)}
                    </li>
                  ))}
                </ul>
              ) : (
                "یادداشتی ثبت نشده است."
              ),
            ],
          ]}
        />
      )}
      {((action === "request" && detail.eligible) ||
        (action === "note" && can(p.financeNotesCreate))) && (
        <FinanceAction
          action={action}
          targetId={id}
          version={payment.version}
          context={{ ...amounts, orderNumber: order?.number }}
          close={() => setAction(null)}
          refresh={() => void result.refetch()}
          after={(target) => {
            if (action === "request" && can(p.refundsRead))
              router.push(hrefFor("refunds", target));
          }}
        />
      )}
      <Toaster dir="rtl" />
    </div>
  );
}

export function RefundDetail({ id }: { id: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [action, setAction] = useState<Action | null>(null);
  const result = useQuery({
    queryKey: [...financeKey, "refund", actor?.id, id],
    queryFn: () => finance.refund(actor, id),
    enabled: can(p.financeRead) && can(p.refundsRead),
  });
  if (!result.data || result.isError)
    return (
      <QueryFeedback
        pending={result.isPending}
        error={result.error}
        retry={() => void result.refetch()}
      />
    );
  const detail = result.data;
  const { refund, order, amounts } = detail;
  return (
    <div className={pageClass}>
      <FinanceHeading
        title={`بازپرداخت ${id}`}
        resource="refunds"
        detail
        financeLink={can(p.financeSummaryRead)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <FinanceStatus resource="refunds" value={refund.state} />
        {detail.allowed.map((type) => (
          <Button
            key={type}
            variant={
              type === "reject" || type === "cancel" ? "outline" : "default"
            }
            onClick={() => setAction(type)}
          >
            {actionLabels[type]}
          </Button>
        ))}
      </div>
      {refund.state === "unknown" && (
        <p role="alert" className="text-sm">
          وضعیت اجرا نامشخص است. ظرفیت بازپرداخت محفوظ است و بررسی شواهد لازم
          است.
        </p>
      )}
      <Facts
        title="درخواست بازپرداخت"
        entries={[
          ["مبلغ درخواست", toman(refund.amount)],
          ["نوع", lookup(refundTypes, refund.type)],
          ["دلیل", lookup(reasons, refund.reason)],
          ...(can(p.financeNotesRead)
            ? [["توضیحات داخلی", refund.explanation || "ثبت نشده"] as const]
            : []),
          ["ثبت‌کننده", refund.requesterName],
          [
            "تأییدکننده",
            <bdi key="approver">{refund.approverId ?? "ثبت نشده"}</bdi>,
          ],
          ["تاریخ درخواست", time(refund.requestedAt)],
          ["زمان تأیید", time(refund.approvedAt)],
          [
            "پرداخت اصلی",
            detail.paymentLink ? (
              <Link
                key="payment"
                className="underline"
                href={hrefFor("payments", refund.paymentId)}
              >
                <bdi>{refund.paymentId}</bdi>
              </Link>
            ) : (
              <bdi key="payment">{refund.paymentId}</bdi>
            ),
          ],
        ]}
      />
      <Balance amounts={amounts} />
      <OrderCard order={order} />
      <Facts
        title="تلاش‌های اجرا"
        entries={
          refund.attempts.length
            ? refund.attempts.map((row) => [
                row.id,
                <span key={row.id}>
                  <bdi>{lookup(refundLabels, row.state)}</bdi> ·{" "}
                  {time(row.finishedAt ?? row.startedAt)}
                  {row.reference && (
                    <>
                      {" "}
                      · <bdi>{row.reference}</bdi>
                    </>
                  )}
                </span>,
              ])
            : [["تلاش اجرا", "ثبت نشده است."]]
        }
      />
      <Timeline events={detail.events} />
      {action && (
        <FinanceAction
          action={action}
          targetId={id}
          version={refund.version}
          context={{ ...amounts, confirmed: refund.amount }}
          close={() => setAction(null)}
          refresh={() => void result.refetch()}
        />
      )}
      <Toaster dir="rtl" />
    </div>
  );
}

export function IssueDetail({ id }: { id: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [action, setAction] = useState<Action | null>(null);
  const result = useQuery({
    queryKey: [...financeKey, "issue", actor?.id, id],
    queryFn: () => finance.issue(actor, id),
    enabled: can(p.financeRead) && can(p.reconciliationRead),
  });
  if (!result.data || result.isError)
    return (
      <QueryFeedback
        pending={result.isPending}
        error={result.error}
        retry={() => void result.refetch()}
      />
    );
  const { issue, order, events, paymentLink } = result.data;
  return (
    <div className={pageClass}>
      <FinanceHeading
        title={lookup(issueTypesFa, issue.type)}
        resource="issues"
        detail
        financeLink={can(p.financeSummaryRead)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <FinanceStatus resource="issues" value={issue.state} />
        {issue.state === "open" && can(p.reconciliationReview) && (
          <Button onClick={() => setAction("reviewIssue")}>
            {actionLabels.reviewIssue}
          </Button>
        )}
        {issue.state === "review" && can(p.reconciliationResolve) && (
          <Button onClick={() => setAction("resolveIssue")}>
            {actionLabels.resolveIssue}
          </Button>
        )}
        {(issue.state === "open" || issue.state === "review") &&
          can(p.reconciliationResolve) && (
            <Button variant="outline" onClick={() => setAction("dismissIssue")}>
              {actionLabels.dismissIssue}
            </Button>
          )}
      </div>
      <Facts
        title="شواهد مغایرت"
        entries={[
          [
            "نوع شواهد",
            lookup(
              {
                missing: "مدرک ناقص",
                discrepancy: "اختلاف قطعی",
                investigation: "نیازمند بررسی",
              },
              issue.kind,
            ),
          ],
          ["مبلغ مورد انتظار", toman(issue.expected)],
          ["مبلغ واقعی", toman(issue.actual)],
          ["اختلاف", toman(difference(issue.actual, issue.expected))],
          ["زمان تشخیص", time(issue.detectedAt)],
          [
            "بازبین",
            <bdi key="reviewer">{issue.reviewerId ?? "تعیین نشده"}</bdi>,
          ],
          [
            "پرداخت مرتبط",
            issue.paymentId && paymentLink ? (
              <Link
                key="payment"
                className="underline"
                href={hrefFor("payments", issue.paymentId)}
              >
                <bdi>{issue.paymentId}</bdi>
              </Link>
            ) : (
              <bdi key="payment">{issue.paymentId ?? "—"}</bdi>
            ),
          ],
        ]}
      />
      <OrderCard order={order} />
      <Timeline events={events} />
      {action && (
        <FinanceAction
          action={action}
          targetId={id}
          version={issue.version}
          close={() => setAction(null)}
          refresh={() => void result.refetch()}
        />
      )}
      <Toaster dir="rtl" />
    </div>
  );
}

export function SettlementDetail({ id }: { id: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const result = useQuery({
    queryKey: [...financeKey, "settlement", actor?.id, id],
    queryFn: () => finance.settlement(actor, id),
    enabled: can(p.financeRead) && can(p.settlementsRead),
  });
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
    <div className={pageClass}>
      <FinanceHeading
        title={`تسویه ${id}`}
        resource="settlements"
        detail
        financeLink={can(p.financeSummaryRead)}
      />
      <FinanceStatus resource="settlements" value={row.state} />
      <Facts
        title="جزئیات تسویه"
        entries={[
          ["درگاه", "درگاه آزمایشی"],
          ...(can(p.paymentsSensitiveRead)
            ? [
                [
                  "مرجع",
                  <bdi key="reference">{row.reference ?? "نامشخص"}</bdi>,
                ] as const,
              ]
            : []),
          ["شروع دوره", time(row.from)],
          ["پایان دوره", time(row.to)],
          ["تاریخ تسویه", time(row.settledAt)],
          ["انتظار", toman(row.expected)],
          ["تسویه‌شده", toman(row.settled)],
          ["کارمزد", toman(row.fees)],
          ["اختلاف", toman(difference(row.settled, row.expected))],
        ]}
      />
      <Facts
        title="تراکنش‌های تسویه"
        entries={
          row.captures.length
            ? row.captures.map((item) => [
                item.id,
                row.paymentLink ? (
                  <Link
                    key={item.id}
                    className="underline"
                    href={hrefFor("payments", item.attemptId)}
                  >
                    <bdi>{item.attemptId}</bdi> · {toman(item.amount)}
                  </Link>
                ) : (
                  toman(item.amount)
                ),
              ])
            : [["تراکنش", "رکوردی ثبت نشده است."]]
        }
      />
    </div>
  );
}
