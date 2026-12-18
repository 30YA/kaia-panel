"use client";

import { useState } from "react";
import {
  type Permission,
  permissions as p,
} from "@/features/auth/authorization/permissions";
import { Choice, Field } from "@/features/products/components/catalog-ui";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Label } from "@/shared/components/ui/label";
import { adjustmentReasons } from "../model";
import { type InventoryRow, inventory } from "../service";
import {
  inventoryWrites,
  number,
  parseQuantity,
  reasonLabels,
  useCommandId,
  useStockCommand,
} from "./inventory-ui";

export type StockAction = "receive" | "adjust" | "threshold";
export const stockActions: Record<
  StockAction,
  { label: string; permission: Permission }
> = {
  receive: { label: "ثبت ورود کالا", permission: p.inventoryReceive },
  adjust: { label: "اصلاح موجودی", permission: p.inventoryAdjust },
  threshold: { label: "ویرایش آستانه", permission: p.inventoryThresholdUpdate },
};

export function StockForm({
  action,
  row,
  close,
  refresh,
}: {
  action: StockAction;
  row: InventoryRow;
  close: () => void;
  refresh: () => void;
}) {
  const [amount, setAmount] = useState(
    action === "threshold" && row.record?.threshold != null
      ? String(row.record.threshold)
      : "",
  );
  const [direction, setDirection] = useState<
    "increase" | "decrease" | "target"
  >("increase");
  const [reason, setReason] =
    useState<(typeof adjustmentReasons)[number]>("correction");
  const [note, setNote] = useState("");
  const [reference, setReference] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const task = useStockCommand();
  const id = useCommandId();
  const current = row.record?.onHand ?? 0;
  const count = parseQuantity(amount);
  const target =
    action === "receive" || direction === "increase"
      ? current + count
      : direction === "decrease"
        ? current - count
        : count;
  const reducing = action === "adjust" && target < current;
  const valid =
    Number.isSafeInteger(target) && target >= (row.record?.reserved ?? 0);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !task.pending) close();
      }}
    >
      <DialogContent
        dir="rtl"
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
        showCloseButton={false}
      >
        <DialogHeader>
          <DialogTitle>{stockActions[action].label}</DialogTitle>
          <DialogDescription>
            {row.productName} · <bdi>{row.sku}</bdi>
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm">
          فیزیکی: {number(row.record?.onHand)} · رزروشده:{" "}
          {number(row.record?.reserved)}
        </p>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            const base = { version: row.record?.version ?? 0 };
            if (action === "receive") {
              const values = { ...base, amount: count, note, reference };
              void task.run(
                p.inventoryReceive,
                (actor) =>
                  inventory.receive(actor, row.variantId, {
                    ...values,
                    commandId: id(values),
                  }),
                close,
                inventoryWrites,
              );
            } else if (action === "adjust") {
              const values = {
                ...base,
                amount: count,
                direction,
                reason,
                note,
                reference,
                confirmed,
              };
              void task.run(
                p.inventoryAdjust,
                (actor) =>
                  inventory.adjust(actor, row.variantId, {
                    ...values,
                    commandId: id(values),
                  }),
                close,
                inventoryWrites,
              );
            } else {
              const values = {
                ...base,
                threshold: amount.trim() ? count : null,
              };
              void task.run(
                p.inventoryThresholdUpdate,
                (actor) =>
                  inventory.threshold(actor, row.variantId, {
                    ...values,
                    commandId: id(values),
                  }),
                close,
                inventoryWrites,
              );
            }
          }}
        >
          {action === "adjust" && (
            <>
              <Choice
                label="روش اصلاح"
                value={direction}
                onChange={(value) => {
                  if (
                    value === "increase" ||
                    value === "decrease" ||
                    value === "target"
                  )
                    setDirection(value);
                  setConfirmed(false);
                }}
                choices={[
                  { value: "increase", label: "افزایش" },
                  { value: "decrease", label: "کاهش" },
                  { value: "target", label: "تعداد فیزیکی نهایی" },
                ]}
              />
              <Choice
                label="علت اصلاح"
                value={reason}
                onChange={(value) => {
                  const selected = adjustmentReasons.find(
                    (reason) => reason === value,
                  );
                  if (selected) setReason(selected);
                }}
                choices={adjustmentReasons.map((value) => ({
                  value,
                  label: reasonLabels[value],
                }))}
              />
            </>
          )}
          <Field
            id="stock-amount"
            label={
              action === "threshold"
                ? "آستانه (خالی یعنی تنظیم نشده)"
                : "تعداد کالا"
            }
            value={amount}
            ltr
            disabled={task.pending}
            onChange={(value) => {
              setAmount(value);
              setConfirmed(false);
            }}
          />
          {action !== "threshold" && (
            <>
              <Field
                id="stock-reference"
                label="مرجع یا منبع ورود"
                value={reference}
                onChange={setReference}
                disabled={task.pending}
              />
              <Field
                id="stock-note"
                label="توضیحات"
                value={note}
                onChange={setNote}
                disabled={task.pending}
              />
              <p className="text-sm">
                پس از ثبت — فیزیکی: {number(valid ? target : null)} · قابل فروش:{" "}
                {number(valid ? target - (row.record?.reserved ?? 0) : null)}
              </p>
            </>
          )}
          {reducing && (
            <Label>
              <Checkbox
                checked={confirmed}
                onCheckedChange={(checked) => setConfirmed(checked === true)}
              />{" "}
              کاهش موجودی فیزیکی را تأیید می‌کنم
            </Label>
          )}
          {task.error && (
            <div role="alert" className="space-y-1 text-sm text-destructive">
              {task.error}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={refresh}
              >
                بازخوانی نسخهٔ موجودی
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={task.pending || (reducing && !confirmed)}
            >
              ثبت
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={task.pending}
              onClick={close}
            >
              انصراف
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
