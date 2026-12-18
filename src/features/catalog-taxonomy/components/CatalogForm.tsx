"use client";

import { useEffect, useState } from "react";
import type { ZodType } from "zod";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Textarea } from "@/shared/components/ui/textarea";
import type { CatalogFields } from "../model";

export function CatalogForm({
  title,
  initial,
  slugLocked,
  schema,
  pending,
  error,
  onClose,
  onSave,
}: {
  title: string;
  initial: CatalogFields;
  slugLocked: boolean;
  schema: ZodType<CatalogFields>;
  pending: boolean;
  error?: string;
  onClose: () => void;
  onSave: (fields: CatalogFields) => void;
}) {
  const [values, setValues] = useState(initial);
  const [order, setOrder] = useState(String(initial.sortOrder));
  const [errors, setErrors] = useState<
    Partial<Record<keyof CatalogFields, string>>
  >({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const dirty =
    values.name !== initial.name ||
    values.slug !== initial.slug ||
    values.description !== initial.description ||
    order !== String(initial.sortOrder);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function requestClose() {
    if (pending) return;
    if (dirty) setConfirmDiscard(true);
    else onClose();
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <DialogContent
        dir="rtl"
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            مشخصات و ترتیب نمایش را وارد کنید.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (pending || confirmDiscard) return;
            const digits = order
              .trim()
              .replace(/[۰-۹]/g, (digit) =>
                String(digit.charCodeAt(0) - 0x06f0),
              )
              .replace(/[٠-٩]/g, (digit) =>
                String(digit.charCodeAt(0) - 0x0660),
              );
            const sortOrder =
              /^\d+$/.test(digits) && !/\s/.test(order.trim())
                ? Number(digits)
                : Number.NaN;
            const result = schema.safeParse({ ...values, sortOrder });
            if (!result.success) {
              const issues: Partial<Record<keyof CatalogFields, string>> = {};
              for (const issue of result.error.issues) {
                const field = issue.path[0];
                if (
                  field === "name" ||
                  field === "slug" ||
                  field === "description" ||
                  field === "sortOrder"
                ) {
                  issues[field] ??= issue.message;
                }
              }
              setErrors(issues);
              const first = Object.keys(issues)[0];
              if (first) document.getElementById(`catalog-${first}`)?.focus();
              return;
            }
            setErrors({});
            onSave(result.data);
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="catalog-name">نام</Label>
            <Input
              id="catalog-name"
              value={values.name}
              maxLength={120}
              required
              disabled={pending}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "catalog-name-error" : undefined}
              onChange={(event) =>
                setValues({ ...values, name: event.target.value })
              }
            />
            {errors.name && (
              <p id="catalog-name-error" className="text-destructive">
                {errors.name}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="catalog-slug">اسلاگ</Label>
            <Input
              id="catalog-slug"
              dir="ltr"
              value={values.slug}
              maxLength={80}
              required
              readOnly={slugLocked}
              disabled={pending}
              aria-invalid={Boolean(errors.slug)}
              aria-describedby="catalog-slug-help"
              onChange={(event) =>
                setValues({ ...values, slug: event.target.value })
              }
            />
            <p
              id="catalog-slug-help"
              className={
                errors.slug ? "text-destructive" : "text-muted-foreground"
              }
            >
              {errors.slug ??
                (slugLocked
                  ? "برای حفظ نشانی فروشگاه، اسلاگ این مورد ثابت است."
                  : "نمونه: summer-edit")}
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="catalog-description">توضیحات</Label>
            <Textarea
              id="catalog-description"
              value={values.description}
              maxLength={1000}
              disabled={pending}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={
                errors.description ? "catalog-description-error" : undefined
              }
              onChange={(event) =>
                setValues({ ...values, description: event.target.value })
              }
            />
            {errors.description && (
              <p id="catalog-description-error" className="text-destructive">
                {errors.description}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="catalog-sortOrder">ترتیب نمایش</Label>
            <Input
              id="catalog-sortOrder"
              dir="ltr"
              inputMode="numeric"
              value={order}
              disabled={pending}
              required
              aria-invalid={Boolean(errors.sortOrder)}
              aria-describedby={
                errors.sortOrder ? "catalog-order-error" : undefined
              }
              onChange={(event) => setOrder(event.target.value)}
            />
            {errors.sortOrder && (
              <p id="catalog-order-error" className="text-destructive">
                {errors.sortOrder}
              </p>
            )}
          </div>
          <p className="text-muted-foreground">
            پس از ذخیره، تصویر را از منوی عملیات و کتابخانهٔ رسانه انتخاب کنید.
          </p>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          {confirmDiscard && (
            <p role="alert">تغییرات ذخیره نشده‌اند. فرم را بدون ذخیره ببندید؟</p>
          )}
          <DialogFooter>
            {confirmDiscard ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirmDiscard(false)}
                >
                  ادامهٔ ویرایش
                </Button>
                <Button type="button" variant="destructive" onClick={onClose}>
                  بستن بدون ذخیره
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                  onClick={requestClose}
                >
                  انصراف
                </Button>
                <Button type="submit" disabled={pending}>
                  {pending ? "در حال ذخیره" : "ذخیره"}
                </Button>
              </>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
