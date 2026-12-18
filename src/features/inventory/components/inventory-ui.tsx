"use client";

import { useState } from "react";
import { formatPersianNumber } from "@/core/utils/persian";
import { useCatalogCommand } from "@/features/products/components/catalog-ui";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { InventoryError, type StockStatus } from "../model";

export const inventoryKey = ["admin-inventory"] as const;
export const inventoryWrites = [
  "list",
  "detail",
  "products",
  "history",
  "counts",
  "count",
  "refs-count",
].map((key) => [...inventoryKey, key]);
export const number = (value: number | null | undefined) =>
  value == null ? "نامشخص" : formatPersianNumber(value);

export const stockLabels: Record<StockStatus, string> = {
  "in-stock": "موجود",
  low: "کم‌موجود",
  out: "ناموجود",
  unknown: "نامشخص",
};
export const reasonLabels = {
  opening: "موجودی آغازین",
  receiving: "ورود کالا",
  physical_count: "اختلاف شمارش",
  damaged: "آسیب‌دیده",
  lost: "مفقودی",
  correction: "اصلاح داده",
  other: "سایر",
};
export const movementLabels = {
  opening: "موجودی آغازین",
  received: "ورود کالا",
  increase: "اصلاح افزایشی",
  decrease: "اصلاح کاهشی",
  reconciled: "تطبیق شمارش",
};
export const reservationLabels = {
  active: "فعال",
  committed: "تخصیص‌یافته",
  released: "آزادشده",
  expired: "منقضی",
};
export const countLabels = {
  draft: "پیش‌نویس",
  applied: "اعمال‌شده",
  cancelled: "لغوشده",
};

export function parseQuantity(text: string) {
  const latin = text
    .trim()
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  return /^\d+$/.test(latin) ? Number(latin) : Number.NaN;
}

export function inventoryError(error: unknown) {
  if (!(error instanceof InventoryError))
    return "دریافت یا ذخیرهٔ داده ممکن نشد.";
  return {
    INVALID:
      "تعداد صحیح، علت و مقادیر فرم را بررسی کنید. تغییر بدون اختلاف پذیرفته نمی‌شود.",
    UNAVAILABLE: "ذخیرهٔ آزمایشی در این محیط در دسترس نیست یا نوشتن ناموفق بود.",
    FORBIDDEN: "مجوز لازم برای عملیات موجودی را ندارید.",
    NOT_FOUND: "رکورد یا تنوع درخواستی پیدا نشد.",
    STALE:
      "نسخهٔ موجودی تغییر کرده است. تازه‌سازی و بازبینی کنید. شمارش قدیمی باید دوباره ثبت شود.",
    DUPLICATE: "شناسهٔ فرمان قبلاً با اطلاعات متفاوت استفاده شده است.",
    STATE: "وضعیت فعلی برای این عملیات مناسب نیست.",
    RESERVED: "مقدار نهایی از تعهد موجودی کمتر است. ابتدا تعهد را بررسی کنید.",
    INCONSISTENT:
      "داده‌های موجودی یا تعهد با هم سازگار نیستند. عملیات مسدود شد.",
  }[error.code];
}
export const useStockCommand = () => useCatalogCommand(inventoryError);

export function useCommandId() {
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

export function StockBadge({ status }: { status: StockStatus }) {
  return (
    <Badge
      variant={
        status === "out"
          ? "destructive"
          : status === "low"
            ? "secondary"
            : "outline"
      }
    >
      {stockLabels[status]}
    </Badge>
  );
}

export function InventoryQueryState({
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
    <div className="space-y-2 p-4">
      <p role="alert">{inventoryError(error)}</p>
      <Button variant="outline" onClick={retry}>
        تازه‌سازی
      </Button>
    </div>
  );
}

export function options(labels: Record<string, string>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}
