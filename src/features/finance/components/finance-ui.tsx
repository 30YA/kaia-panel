"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { formatPersianNumber, formatToman } from "@/core/utils/persian";
import { useCatalogCommand } from "@/features/products/components/catalog-ui";
import { Badge } from "@/shared/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/components/ui/breadcrumb";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import type { Command, Event } from "../model";
import type { Resource } from "../projections";

export const routes: Record<Resource, string> = {
  payments: "/payments",
  refunds: "/refunds",
  issues: "/finance/reconciliation",
  settlements: "/finance/settlements",
};
export const titles: Record<Resource, string> = {
  payments: "تراکنش‌ها",
  refunds: "بازپرداخت‌ها",
  issues: "مغایرت‌های مالی",
  settlements: "تسویه‌ها",
};
export const paymentLabels = {
  initiated: "ایجادشده",
  pending: "در انتظار پرداخت",
  verifying: "در انتظار تأیید",
  confirmed: "پرداخت تأییدشده",
  failed: "پرداخت ناموفق",
  cancelled: "پرداخت لغوشده",
  expired: "منقضی",
  unknown: "تأیید نامشخص",
};
export const refundLabels = {
  requested: "در انتظار بررسی",
  review: "در انتظار تأیید",
  approved: "تأییدشده",
  rejected: "ردشده",
  processing: "در حال پردازش",
  succeeded: "بازپرداخت موفق",
  failed: "بازپرداخت ناموفق",
  cancelled: "لغوشده",
  unknown: "نتیجه نامشخص",
};
export const issueLabels = {
  open: "باز",
  review: "در حال بررسی",
  resolved: "ثبت نتیجه",
  dismissed: "ردشده با دلیل",
};
export const settlementLabels = {
  pending: "در انتظار تسویه",
  settled: "تسویه‌شده",
  review: "نیازمند بررسی",
};
export const statuses: Record<Resource, Record<string, string>> = {
  payments: paymentLabels,
  refunds: refundLabels,
  issues: issueLabels,
  settlements: settlementLabels,
};
export const reasons = {
  cancellation: "لغو سفارش",
  stock: "عدم موجودی کالا",
  return: "مرجوعی کالا",
  overcharge: "دریافت مبلغ اضافه",
  duplicate: "پرداخت تکراری",
  shipping: "مشکل در ارسال",
  agreement: "توافق با مشتری",
  other: "سایر موارد",
};
export const issueTypesFa: Record<string, string> = {
  unmatched: "پرداخت بدون سفارش",
  missing_payment: "شواهد پرداخت ناقص",
  amount: "اختلاف مبلغ پرداخت",
  multiple: "چند پرداخت تأییدشده",
  verification: "تأیید پرداخت نامشخص",
  duplicate_reference: "مرجع پرداخت تکراری",
  cancellation: "پیگیری مالی لغو سفارش",
  unknown_refund: "نتیجه نامشخص بازپرداخت",
  refund_capacity: "مغایرت ظرفیت بازپرداخت",
  settlement_amount: "اختلاف مبلغ تسویه",
  settlement_missing: "شواهد تسویه ناقص",
};
export const refundTypes = { full: "کامل", partial: "جزئی" };
export const actionLabels = {
  request: "درخواست بازپرداخت",
  reviewRefund: "شروع بررسی درخواست",
  approve: "تأیید بازپرداخت",
  reject: "رد درخواست",
  cancel: "لغو درخواست",
  execute: "اجرای آزمایشی بازپرداخت",
  retry: "تلاش مجدد آزمایشی",
  note: "افزودن یادداشت مالی",
  reconcile: "اجرای تطبیق مالی",
  reviewIssue: "شروع بررسی مغایرت",
  resolveIssue: "ثبت نتیجه بررسی",
  dismissIssue: "رد مغایرت با دلیل",
} satisfies Record<Command["type"], string>;
export const lookup = (
  labels: Record<string, string>,
  key: string | null | undefined,
) => (key ? (labels[key] ?? "نامشخص") : "نامشخص");
export const choices = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));
export const toman = (value: number | null | undefined) =>
  value == null ? "نامشخص" : formatToman(value);
export const count = (value: number) => formatPersianNumber(value);
const formatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Tehran",
});
export const time = (value: string | null) =>
  value ? formatter.format(new Date(value)) : "نامشخص";
export const hrefFor = (resource: Resource, id: string) =>
  `${routes[resource]}/${encodeURIComponent(id)}`;
const errors: Record<string, string> = {
  FORBIDDEN: "مجوز لازم برای این عملیات را ندارید.",
  NOT_FOUND: "رکورد مالی پیدا نشد.",
  INVALID: "اطلاعات و توضیحات فرم را بررسی کنید.",
  AMOUNT: "مبلغ یا نوع بازپرداخت معتبر نیست.",
  STATE: "وضعیت فعلی این عملیات را مجاز نمی‌کند.",
  UNKNOWN: "مدرک مالی یا نتیجهٔ قطعی در دسترس نیست. بررسی لازم است.",
  CAPACITY: "مبلغ از ظرفیت قابل بازپرداخت بیشتر است.",
  DUPLICATE: "این شناسهٔ فرمان با ورودی متفاوت قبلاً ثبت شده است.",
  STALE: "نسخهٔ رکورد تغییر کرده است. اطلاعات را بازخوانی و دوباره بررسی کنید.",
  SELF: "درخواست‌کننده نمی‌تواند درخواست خود را تأیید کند.",
  EVIDENCE: "مغایرت شواهد پرداخت باید بررسی شود.",
  INCONSISTENT: "داده‌های مالی سازگار نیستند و عملیات مسدود است.",
  UNAVAILABLE: "خواندن یا ذخیرهٔ دادهٔ آزمایشی ممکن نشد.",
};
export function errorText(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error
    ? (errors[String(error.code)] ?? errors.UNAVAILABLE)
    : errors.UNAVAILABLE;
}
export const useFinanceCommand = () => useCatalogCommand(errorText);

export function FinanceHeading({
  title,
  resource,
  detail = false,
  financeLink = true,
}: {
  title: string;
  resource?: Resource;
  detail?: boolean;
  financeLink?: boolean;
}) {
  return (
    <div className="space-y-2">
      {resource && (
        <Breadcrumb aria-label="مسیر صفحه">
          <BreadcrumbList>
            <BreadcrumbItem>
              {financeLink ? (
                <BreadcrumbLink asChild>
                  <Link href="/finance">امور مالی</Link>
                </BreadcrumbLink>
              ) : (
                <span>امور مالی</span>
              )}
            </BreadcrumbItem>
            <BreadcrumbSeparator>
              <ChevronLeft />
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              {detail ? (
                <BreadcrumbLink asChild>
                  <Link href={routes[resource]}>{titles[resource]}</Link>
                </BreadcrumbLink>
              ) : (
                <BreadcrumbPage>{title}</BreadcrumbPage>
              )}
            </BreadcrumbItem>
            {detail && (
              <>
                <BreadcrumbSeparator>
                  <ChevronLeft />
                </BreadcrumbSeparator>
                <BreadcrumbItem>
                  <BreadcrumbPage>{title}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
      )}
      <h1 className="break-all text-xl font-bold">{title}</h1>
    </div>
  );
}

export function FinanceStatus({
  resource,
  value,
}: {
  resource: Resource;
  value: string;
}) {
  const variant = ["failed", "unknown", "rejected"].includes(value)
    ? "destructive"
    : ["confirmed", "succeeded", "settled"].includes(value)
      ? "secondary"
      : "outline";
  return <Badge variant={variant}>{lookup(statuses[resource], value)}</Badge>;
}
export function QueryFeedback({
  pending,
  error,
  retry,
}: {
  pending: boolean;
  error: unknown;
  retry: () => void;
}) {
  return pending ? (
    <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />
  ) : (
    <div role="alert" className="space-y-2 p-4">
      <p>{errorText(error)}</p>
      <Button variant="outline" onClick={retry}>
        بازخوانی
      </Button>
    </div>
  );
}
export function Facts({
  title,
  entries,
}: {
  title: string;
  entries: readonly (readonly [string, React.ReactNode])[];
}) {
  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-3 sm:grid-cols-2">
          {entries.map(([key, value]) => (
            <div key={key} className="min-w-0 break-words">
              <dt className="text-muted-foreground">{key}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
const eventLabels: Record<string, string> = {
  ...paymentLabels,
  ...actionLabels,
  initiated: "آغاز تلاش پرداخت",
  confirmed: "ثبت شواهد تأیید پرداخت",
  settlement: "ثبت شواهد تسویه",
  ...refundLabels,
  issueOpened: "ثبت یا بازگشایی مغایرت",
  issueCleared: "رفع مغایرت با شواهد جدید",
  "outcome-succeeded": "ثبت بازپرداخت موفق",
  "outcome-failed": "ثبت شکست قطعی بازپرداخت",
  "outcome-unknown": "ثبت نتیجه نامشخص بازپرداخت",
};
export function Timeline({ events }: { events: Event[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>تاریخچه مالی</CardTitle>
      </CardHeader>
      <CardContent>
        {events.length ? (
          <ol className="space-y-2">
            {events.map((event) => (
              <li key={event.id} className="border-s-2 ps-2">
                <strong>{lookup(eventLabels, event.kind)}</strong> ·{" "}
                {time(event.at)}
                {event.actorName ? ` · ${event.actorName}` : ""}
                {event.reason && <p className="break-words">{event.reason}</p>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-muted-foreground">رویدادی ثبت نشده است.</p>
        )}
      </CardContent>
    </Card>
  );
}
