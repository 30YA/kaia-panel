"use client";
import { useState } from "react";
import { formatPersianNumber, formatToman } from "@/core/utils/persian";
import { useCatalogCommand } from "@/features/products/components/catalog-ui";
import { OrderError } from "../model";

export const orderKey = ["admin-orders"] as const;
export const orderLabels = {
  confirmed: "تأییدشده",
  cancelled: "لغوشده",
  completed: "تکمیل‌شده",
};
export const paymentLabels = {
  paid: "پرداخت‌شده",
  cancelled: "لغوشده",
  failed: "ناموفق",
  pending: "در انتظار",
  unpaid: "پرداخت‌نشده",
};
export const stageLabels = {
  unfulfilled: "در انتظار پردازش",
  processing: "در حال پردازش",
  picking: "در حال برداشت",
  packed: "بسته‌بندی‌شده",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
};
export const commitmentLabels = {
  unknown: "تعهد نامشخص",
  linked: "تعهد مرتبط",
  blocked: "تعهد ناسازگار",
  mock_pre_settled: "آماده‌سازی آزمایشی بدون تغییر موجودی",
};
export const laneLabels = {
  ready: "آماده پردازش",
  preparing: "در حال آماده‌سازی",
  pack: "آماده بسته‌بندی",
  ship: "آماده ارسال",
  blocked: "مسدود",
};
export const actionLabels = {
  start: "شروع پردازش",
  pick: "ثبت برداشت",
  pack: "تأیید بسته‌بندی",
  ship: "ثبت ارسال",
  updateShipment: "ویرایش اطلاعات ارسال",
  deliver: "ثبت تحویل آزمایشی",
  requestCancel: "درخواست لغو",
  cancel: "تأیید لغو",
  note: "یادداشت داخلی",
  issue: "ثبت مشکل",
  resolveIssue: "رفع مشکل",
};
export const cancelLabels = {
  customer: "درخواست مشتری",
  inventory: "مشکل موجودی",
  invalid_information: "اطلاعات نامعتبر",
  operations: "مشکل عملیاتی",
  other: "سایر",
};
export const issueLabels = {
  unavailable: "کالا پیدا نشد",
  sku_mismatch: "مغایرت SKU",
  quantity: "مغایرت تعداد",
  damaged: "آسیب‌دیدگی",
  address: "نشانی نامعتبر",
  shipment: "مشکل ارسال",
};
export const money = (value: number | null | undefined) =>
  value == null ? "نامشخص" : formatToman(value);
export const qty = (value: number | null | undefined) =>
  value == null ? "نامشخص" : formatPersianNumber(value);
const formatter = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Tehran",
});
export const when = (value: string | null | undefined) =>
  value ? formatter.format(new Date(value)) : "نامشخص";
export const options = (values: Record<string, string>) =>
  Object.entries(values).map(([value, label]) => ({ value, label }));
export const hrefFor = (id: string) => `/orders/${encodeURIComponent(id)}`;

export function orderError(error: unknown) {
  if (!(error instanceof OrderError)) return "دریافت یا ذخیرهٔ سفارش ممکن نشد.";
  return {
    INVALID: "فیلدهای فرم، تعداد، مرجع یا زمان را بررسی کنید.",
    UNAVAILABLE: "داده یا ذخیره‌سازی سفارش آزمایشی در دسترس نیست.",
    NOT_FOUND: "سفارش پیدا نشد.",
    FORBIDDEN: "مجوز لازم برای عملیات سفارش را ندارید.",
    STATE: "وضعیت فعلی برای این عملیات مناسب نیست.",
    STALE: "نسخهٔ سفارش تغییر کرده است. آخرین نسخه را بازخوانی و بازبینی کنید.",
    DUPLICATE: "مرجع رهگیری یا شناسهٔ فرمان قبلاً استفاده شده است.",
    COMMITMENT: "تعهد معتبر یا سیاست امن برای این عملیات موجود نیست.",
    PAYMENT: "وضعیت پرداخت برای ادامه آماده نیست.",
    BLOCKED: "اقلام، اطلاعات ارسال، مشکل باز یا ناسازگاری مالی مانع ادامه است.",
  }[error.code];
}
export const useOrderCommand = () => useCatalogCommand(orderError);
export function useOrderCommandId() {
  const [last, setLast] = useState<{ fingerprint: string; key: string } | null>(
    null,
  );
  return (value: unknown) => {
    const fingerprint = JSON.stringify(value);
    if (last?.fingerprint === fingerprint) return last.key;
    const key = crypto.randomUUID();
    setLast({ fingerprint, key });
    return key;
  };
}
