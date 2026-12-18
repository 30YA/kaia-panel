"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { formatToman } from "@/core/utils/persian";
import { captureSessionCache } from "@/core/utils/session-cache";
import { getAccessIdentity } from "@/features/auth/authorization/access";
import type { Permission } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { useAdminAuth } from "@/features/auth/components/AuthProvider";
import type { AdminIdentity } from "@/features/auth/types";
import { CatalogError } from "@/features/catalog-taxonomy/mock-store";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Skeleton } from "@/shared/components/ui/skeleton";
import type { Product } from "../model";
import { priceRange } from "../model";
import { products } from "../service";

export const productKey = ["admin-products"] as const;
export const mediaKey = ["admin-media"] as const;
export const catalogDependencies = [
  productKey,
  ["admin-catalog"],
  ["admin-inventory"],
  ["admin-product-attributes"],
  mediaKey,
] as const;
export const statusLabels = {
  draft: "پیش‌نویس",
  published: "منتشرشده",
  archived: "آرشیوشده",
};

export function useCatalogActor() {
  const { state } = useAdminAuth();
  return getAccessIdentity(state);
}
export function useCatalogReferences(actor: AdminIdentity | null) {
  return useQuery({
    queryKey: [...productKey, "refs", actor?.id],
    queryFn: () => products.references(actor),
  });
}

export function catalogError(error: unknown) {
  if (!(error instanceof CatalogError))
    return "عملیات انجام نشد. دوباره تلاش کنید.";
  switch (error.code) {
    case "FORBIDDEN":
      return "مجوز لازم برای این عملیات را ندارید.";
    case "NOT_FOUND":
      return "مورد درخواستی پیدا نشد.";
    case "DUPLICATE_SLUG":
      return "اسلاگ یا SKU قبلاً استفاده شده است.";
    case "STALE_REVISION":
      return "نسخهٔ داده تغییر کرده است. آخرین نسخه را بازخوانی کنید.";
    case "LINKED_PRODUCTS":
      return "وابستگی فعال یا نامشخص مانع این عملیات است.";
    case "SLUG_LOCKED":
      return "اسلاگ و دسته‌بندی محصول منتشرشده ثابت است.";
    case "INVALID_TRANSITION":
      return "عملیات برای وضعیت فعلی یا ترکیب تکراری مجاز نیست.";
    case "UNAVAILABLE":
      return "داده‌های آزمایشی در دسترس نیستند.";
    default:
      return "ورودی‌ها و پیوندهای کاتالوگ را بررسی کنید.";
  }
}

export function useCatalogCommand(
  describeError: (error: unknown) => string = catalogError,
) {
  const client = useQueryClient();
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function run<T>(
    permission: Permission,
    command: (identity: AdminIdentity, current: () => boolean) => Promise<T>,
    after?: (data: T) => void,
    affected: readonly (readonly string[])[] = [productKey],
  ) {
    if (locked.current) return;
    if (!actor || !can(permission)) {
      setError("مجوز لازم برای این عملیات را ندارید.");
      return;
    }
    locked.current = true;
    setPending(true);
    setError("");
    const current = captureSessionCache(client);
    try {
      const result = await command(actor, current);
      if (!current()) return;
      await Promise.all(
        affected.map((queryKey) => client.invalidateQueries({ queryKey })),
      );
      if (!current()) return;
      toast.success("عملیات آزمایشی ثبت شد.");
      after?.(result);
    } catch (reason) {
      if (current()) setError(describeError(reason));
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  return { run, pending, error };
}

export function QueryState({
  pending,
  error,
  retry,
}: {
  pending: boolean;
  error: unknown;
  retry: () => void;
}) {
  if (pending)
    return <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />;
  return (
    <div className="space-y-2 p-4">
      <p role="alert">{catalogError(error)}</p>
      <Button variant="outline" onClick={retry}>
        تلاش دوباره
      </Button>
    </div>
  );
}

export function Choice({
  label,
  value,
  choices,
  onChange,
  disabled,
}: {
  label: string;
  value: string;
  choices: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Select
      dir="rtl"
      value={value}
      onValueChange={onChange}
      disabled={disabled}
    >
      <SelectTrigger aria-label={label} className="max-w-full">
        <SelectValue placeholder={label} />
      </SelectTrigger>
      <SelectContent>
        {choices.map((choice) => (
          <SelectItem key={choice.value} value={choice.value}>
            <bdi>{choice.label}</bdi>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function Field({
  id,
  label,
  value,
  onChange,
  ltr,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  ltr?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="grid gap-1">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        dir={ltr ? "ltr" : undefined}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

export function PriceLabel({ product }: { product: Product }) {
  const range = priceRange(product);
  return range
    ? range.min === range.max
      ? formatToman(range.min)
      : `${formatToman(range.min)} تا ${formatToman(range.max)}`
    : "قیمت ثبت نشده";
}
