"use client";

import { useEffect, useState } from "react";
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
import {
  type Color,
  type ColorFields,
  colorFields,
  parseLocalizedMeasurement,
  type Size,
  type SizeFields,
  sizeFields,
} from "../model";

type Props = {
  error: string;
  pending: boolean;
  onClose: () => void;
} & (
  | { kind: "color"; item: Color | null; onSave: (fields: ColorFields) => void }
  | { kind: "size"; item: Size | null; onSave: (fields: SizeFields) => void }
);

export function Swatch({ hex }: { hex: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block size-7 shrink-0 rounded border border-foreground/30"
      style={{ backgroundColor: hex }}
    />
  );
}

export function AttributeDialog(props: Props) {
  const { item, pending, error, onClose } = props;
  const color = props.kind === "color" ? props.item : null;
  const size = props.kind === "size" ? props.item : null;
  const [name, setName] = useState(color?.name ?? size?.displayName ?? "");
  const [identifier, setIdentifier] = useState(color?.slug ?? size?.code ?? "");
  const [hex, setHex] = useState(color?.hexCode ?? "#232221");
  const [description, setDescription] = useState(size?.description ?? "");
  const [order, setOrder] = useState(String(item?.sortOrder ?? 0));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [discard, setDiscard] = useState(false);
  const isColor = props.kind === "color";
  const label = isColor ? "رنگ" : "سایز";
  const hexValid = /^#[a-f\d]{6}$/i.test(hex.trim());
  const dirty =
    name !== (color?.name ?? size?.displayName ?? "") ||
    identifier !== (color?.slug ?? size?.code ?? "") ||
    hex !== (color?.hexCode ?? "#232221") ||
    description !== (size?.description ?? "") ||
    order !== String(item?.sortOrder ?? 0);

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
    if (dirty) setDiscard(true);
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
          <DialogTitle>
            {item ? `ویرایش ${label}` : `${label} جدید`}
          </DialogTitle>
          <DialogDescription>
            مشخصات و ترتیب نمایش را وارد کنید.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            if (discard || pending) return;
            const sortOrder = parseLocalizedMeasurement(order) ?? Number.NaN;
            const result =
              props.kind === "color"
                ? colorFields.safeParse({
                    name,
                    slug: identifier,
                    hexCode: hex,
                    sortOrder,
                  })
                : sizeFields.safeParse({
                    displayName: name,
                    code: identifier,
                    description,
                    sortOrder,
                  });
            if (!result.success) {
              setErrors(
                Object.fromEntries(
                  result.error.issues.map((issue) => [
                    String(issue.path[0]),
                    issue.message,
                  ]),
                ),
              );
              return;
            }
            setErrors({});
            if (props.kind === "color" && "hexCode" in result.data)
              props.onSave(result.data);
            if (props.kind === "size" && "code" in result.data)
              props.onSave(result.data);
          }}
        >
          <div className="grid gap-1">
            <Label htmlFor="attribute-name">
              {isColor ? "نام رنگ" : "عنوان نمایشی"}
            </Label>
            <Input
              id="attribute-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={pending}
              aria-invalid={Boolean(errors.name ?? errors.displayName)}
            />
            {(errors.name ?? errors.displayName) && (
              <p className="text-destructive">
                {errors.name ?? errors.displayName}
              </p>
            )}
          </div>
          <div className="grid gap-1">
            <Label htmlFor="attribute-identifier">
              {isColor ? "اسلاگ" : "کد سایز"}
            </Label>
            <Input
              id="attribute-identifier"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              dir="ltr"
              readOnly={Boolean(item && item.usageCount !== 0)}
              disabled={pending}
              aria-invalid={Boolean(errors.slug ?? errors.code)}
            />
            {(errors.slug ?? errors.code) && (
              <p className="text-destructive">{errors.slug ?? errors.code}</p>
            )}
            {item && item.usageCount !== 0 && (
              <p className="text-muted-foreground">
                شناسهٔ نمایشیِ مورد دارای وابستگی قابل تغییر نیست.
              </p>
            )}
          </div>
          {isColor ? (
            <div className="grid gap-1">
              <Label htmlFor="attribute-hex">کد HEX</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="attribute-hex"
                  value={hex}
                  onChange={(event) => setHex(event.target.value)}
                  dir="ltr"
                  disabled={pending}
                  aria-invalid={Boolean(errors.hexCode)}
                  className="min-w-0"
                />
                <Input
                  type="color"
                  aria-label="انتخاب رنگ"
                  value={hexValid ? hex.trim() : "#232221"}
                  disabled={pending}
                  onChange={(event) => setHex(event.target.value.toUpperCase())}
                  className="w-12 shrink-0 px-1"
                />
                {hexValid && <Swatch hex={hex.trim()} />}
              </div>
              {errors.hexCode && (
                <p className="text-destructive">{errors.hexCode}</p>
              )}
              <p className="text-muted-foreground">
                پیش‌نمایش، رنگ تقریبی را نشان می‌دهد.
              </p>
            </div>
          ) : (
            <div className="grid gap-1">
              <Label htmlFor="attribute-description">توضیحات</Label>
              <Textarea
                id="attribute-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                disabled={pending}
              />
              {errors.description && (
                <p className="text-destructive">{errors.description}</p>
              )}
            </div>
          )}
          <div className="grid gap-1">
            <Label htmlFor="attribute-order">ترتیب نمایش</Label>
            <Input
              id="attribute-order"
              value={order}
              onChange={(event) => setOrder(event.target.value)}
              inputMode="numeric"
              dir="ltr"
              disabled={pending}
              aria-invalid={Boolean(errors.sortOrder)}
            />
            {errors.sortOrder && (
              <p className="text-destructive">{errors.sortOrder}</p>
            )}
          </div>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          {discard && (
            <p role="alert">تغییرات ذخیره نشده‌اند. فرم را بدون ذخیره ببندید؟</p>
          )}
          <DialogFooter>
            {discard ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDiscard(false)}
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
                  onClick={requestClose}
                  disabled={pending}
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
