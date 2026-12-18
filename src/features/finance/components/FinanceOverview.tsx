"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { formatPersianDate } from "@/core/utils/persian";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import {
  Choice,
  useCatalogActor,
} from "@/features/products/components/catalog-ui";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";
import { Input } from "@/shared/components/ui/input";
import { type Resource, type Row, resourceGrants } from "../projections";
import {
  dayInTehran,
  type Period,
  periodRange,
  type Range,
} from "../reporting";
import { finance, financeKey } from "../service";
import {
  choices,
  count,
  Facts,
  FinanceHeading,
  FinanceStatus,
  hrefFor,
  issueTypesFa,
  lookup,
  paymentLabels,
  QueryFeedback,
  routes,
  toman,
} from "./finance-ui";

const periods = {
  today: "امروز",
  yesterday: "دیروز",
  week: "۷ روز اخیر",
  month: "۳۰ روز اخیر",
  current: "ماه جاری",
  custom: "بازه دلخواه",
};
const config = {
  paid: { label: "پرداخت تأییدشده", color: "var(--chart-1)" },
  refunded: { label: "بازپرداخت موفق", color: "var(--chart-2)" },
} satisfies ChartConfig;
function listUrl(
  resource: Resource,
  range: Range,
  filters: Record<string, string> = {},
) {
  const params = new URLSearchParams(filters);
  if (range.from) params.set("from", range.from);
  if (range.to) params.set("to", range.to);
  return `${routes[resource]}?${params}`;
}
function Queue({
  title,
  resource,
  rows,
}: {
  title: string;
  resource: Resource;
  rows: Row[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length ? (
          <ul className="space-y-2">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap gap-2">
                <Link
                  className="break-all underline"
                  href={hrefFor(resource, row.id)}
                >
                  <bdi>
                    {resource === "issues"
                      ? lookup(issueTypesFa, row.type)
                      : row.id}
                  </bdi>
                </Link>
                <FinanceStatus resource={resource} value={row.status} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground">
            رکوردی در این بازه ثبت نشده است.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
export function FinanceOverview() {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [period, setPeriod] = useState<Period>("month");
  const [custom, setCustom] = useState<Range>({});
  const range = period === "custom" ? custom : periodRange(period, new Date());
  const result = useQuery({
    queryKey: [...financeKey, "overview", actor?.id, range],
    queryFn: () => finance.overview(actor, range),
    enabled: can(p.financeRead) && can(p.financeSummaryRead),
  });
  const stats = result.data;
  const cards = stats
    ? ([
        {
          label: "مجموع پرداخت‌های تأییدشده",
          value: toman(stats.confirmed),
          resource: "payments",
          status: "confirmed",
        },
        {
          label: "مجموع بازپرداخت‌های موفق",
          value: toman(stats.refunded),
          resource: "refunds",
          status: "succeeded",
        },
        { label: "خالص دریافتی", value: toman(stats.net) },
        {
          label: "بازپرداخت‌های در انتظار",
          value: toman(stats.pending),
          resource: "refunds",
          status: "active",
        },
        {
          label: "پرداخت‌های نیازمند بررسی",
          value: count(stats.paymentReview),
          resource: "payments",
          reconciliation: "review",
        },
        {
          label: "مغایرت‌های باز",
          value: count(stats.issues),
          resource: "issues",
          status: "active",
        },
        {
          label: "مبلغ در انتظار تسویه",
          value: toman(stats.pendingSettlement),
          resource: "settlements",
          status: "pending",
        },
        { label: "سفارش‌های دارای دریافت", value: count(stats.orderCount) },
        {
          label: "تراکنش‌های تأییدشده",
          value: count(stats.transactionCount),
          resource: "payments",
          status: "confirmed",
        },
      ] as const)
    : [];
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <FinanceHeading title="نمای کلی مالی" />
      <div className="flex flex-wrap items-center gap-2">
        <Choice
          label="بازه مالی"
          value={period}
          choices={choices(periods)}
          onChange={(value) => {
            if (Object.hasOwn(periods, value)) setPeriod(value as Period);
          }}
        />
        {period === "custom" && (
          <>
            <Input
              type="date"
              className="w-36"
              aria-label="از تاریخ گزارش"
              value={custom.from ?? ""}
              onChange={(e) =>
                setCustom({ ...custom, from: e.target.value || undefined })
              }
            />
            <Input
              type="date"
              className="w-36"
              aria-label="تا تاریخ گزارش"
              value={custom.to ?? ""}
              onChange={(e) =>
                setCustom({ ...custom, to: e.target.value || undefined })
              }
            />
          </>
        )}
        <span className="text-sm text-muted-foreground">
          مرز روز بر پایهٔ ساعت تهران
        </span>
        {range.from && range.to && range.from > range.to && (
          <p role="alert" className="text-destructive">
            تاریخ ابتدا باید قبل از پایان باشد.
          </p>
        )}
      </div>
      {!stats || result.isError ? (
        <QueryFeedback
          pending={result.isPending}
          error={result.error}
          retry={() => void result.refetch()}
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((card) => (
              <Card key={card.label}>
                <CardHeader>
                  <CardTitle>
                    {"resource" in card &&
                    card.resource &&
                    can(resourceGrants[card.resource]) ? (
                      <Link
                        className="underline underline-offset-4"
                        href={listUrl(card.resource, range, {
                          ...("status" in card && card.status
                            ? { status: card.status }
                            : {}),
                          ...("reconciliation" in card && card.reconciliation
                            ? { reconciliation: card.reconciliation }
                            : {}),
                        })}
                      >
                        {card.label}
                      </Link>
                    ) : (
                      card.label
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg font-semibold">{card.value}</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Card className="min-w-0">
              <CardHeader>
                <CardTitle>روند روزانه پرداخت و بازپرداخت</CardTitle>
              </CardHeader>
              <CardContent>
                {stats.trend.length &&
                (stats.transactionCount || stats.refunded) ? (
                  <ChartContainer config={config} className="h-52 w-full">
                    <LineChart accessibilityLayer data={stats.trend}>
                      <CartesianGrid vertical={false} />
                      <XAxis
                        dataKey="day"
                        tickFormatter={(day: string) =>
                          formatPersianDate(`${day}T12:00:00Z`)
                        }
                        minTickGap={50}
                      />
                      <YAxis
                        allowDecimals={false}
                        width={66}
                        tickFormatter={count}
                      />
                      <ChartTooltip
                        content={
                          <ChartTooltipContent
                            formatter={(value, name) =>
                              `${name === "paid" ? "پرداخت" : "بازپرداخت"} · ${typeof value === "number" ? toman(value) : "نامشخص"}`
                            }
                          />
                        }
                      />
                      <Line
                        dataKey="paid"
                        stroke="var(--color-paid)"
                        strokeWidth={2}
                        dot={false}
                      />
                      <Line
                        dataKey="refunded"
                        stroke="var(--color-refunded)"
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ChartContainer>
                ) : (
                  <p>شواهدی برای رسم روند در این بازه در دسترس نیست.</p>
                )}
              </CardContent>
            </Card>
            <Facts
              title="نتیجهٔ تلاش‌های پرداخت"
              entries={
                Object.keys(stats.outcomes).length
                  ? Object.entries(stats.outcomes).map(([state, value]) => [
                      lookup(paymentLabels, state),
                      count(value),
                    ])
                  : [["تلاش‌ها", "داده‌ای در این بازه ثبت نشده است."]]
              }
            />
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {can(p.paymentsRead) && (
              <Queue
                title="تراکنش‌های اخیر"
                resource="payments"
                rows={stats.recent}
              />
            )}
            {can(p.refundsRead) && (
              <Queue
                title="بازپرداخت‌های منتظر بررسی"
                resource="refunds"
                rows={stats.review}
              />
            )}
            {can(p.reconciliationRead) && (
              <Queue
                title="مغایرت‌های باز"
                resource="issues"
                rows={stats.open}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function DashboardFinance() {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const enabled = can(p.financeRead) && can(p.financeSummaryRead);
  const day = dayInTehran(new Date());
  const result = useQuery({
    queryKey: [...financeKey, "dashboard", actor?.id, day],
    queryFn: () => finance.overview(actor, { from: day, to: day }),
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
  const stats = result.data;
  return (
    <Facts
      title="عملیات مالی امروز"
      entries={[
        ["پرداخت تأییدشدهٔ امروز", toman(stats.confirmed)],
        ["بازپرداخت موفق امروز", toman(stats.refunded)],
        ["بازپرداخت‌های در انتظار ثبت‌شده امروز", count(stats.pendingCount)],
        ["مغایرت‌های باز شناسایی‌شده امروز", count(stats.issues)],
        [
          "گزارش",
          <Link key="finance" href="/finance" className="underline">
            نمای کلی مالی
          </Link>,
        ],
      ]}
    />
  );
}
