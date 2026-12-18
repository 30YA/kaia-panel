"use client";
import { useRef, useState } from "react";
import { financeKey } from "@/features/finance/query-keys";
import { Choice, Field } from "@/features/products/components/catalog-ui";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { cancellationReasons, issueReasons, type OrderCommand } from "../model";
import { actionPermissions } from "../policy";
import { type OrderAction, type OrderDetail, orders } from "../service";
import {
  actionLabels,
  cancelLabels,
  issueLabels,
  options,
  orderKey,
  qty,
  useOrderCommand,
  useOrderCommandId,
} from "./order-ui";

function readUnits(value: string) {
  const latin = value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
  return /^\d+$/.test(latin) ? Number(latin) : Number.NaN;
}

export function OrderActionForm({
  order,
  action,
  issueId,
  close,
  refresh,
}: {
  order: OrderDetail;
  action: OrderAction;
  issueId?: string;
  close: () => void;
  refresh: () => void;
}) {
  const task = useOrderCommand();
  const id = useOrderCommandId();
  const [picked, setPicked] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      order.items.map((row) => [row.id, String(order.picked[row.id] ?? 0)]),
    ),
  );
  const [packages, setPackages] = useState("1");
  const [carrier, setCarrier] = useState(order.shipment?.carrier ?? "");
  const [tracking, setTracking] = useState(order.shipment?.tracking ?? "");
  const [dispatch, setDispatch] = useState("");
  const defaultDispatch = useRef<string | null>(null);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState<(typeof cancellationReasons)[number]>(
    order.cancellation?.reason ?? "customer",
  );
  const [issueReason, setIssueReason] =
    useState<(typeof issueReasons)[number]>("unavailable");
  const [itemId, setItemId] = useState("all");
  const [error, setError] = useState("");
  const [openedVersion] = useState(order.version);
  function payload(): OrderCommand | null {
    const base = { version: openedVersion, commandId: "" };
    switch (action) {
      case "start":
        return { ...base, type: action };
      case "pick":
        return {
          ...base,
          type: action,
          picked: order.items.map((item) => ({
            itemId: item.id,
            quantity: readUnits(picked[item.id] ?? ""),
          })),
        };
      case "pack":
        return { ...base, type: action, packages: readUnits(packages) };
      case "ship": {
        defaultDispatch.current ??= new Date().toISOString();
        return {
          ...base,
          type: action,
          carrier,
          tracking,
          dispatchedAt: dispatch
            ? new Date(dispatch).toISOString()
            : defaultDispatch.current,
        };
      }
      case "updateShipment":
        return { ...base, type: action, carrier, tracking };
      case "deliver":
        return { ...base, type: action, source: note };
      case "requestCancel":
      case "cancel":
        return { ...base, type: action, reason, note };
      case "note":
        return { ...base, type: action, content: note };
      case "issue":
        return {
          ...base,
          type: action,
          reason: issueReason,
          itemId: itemId === "all" ? null : itemId,
          note,
        };
      case "resolveIssue":
        return issueId
          ? { ...base, type: action, issueId, resolution: note }
          : null;
    }
  }
  const cancellation = action === "requestCancel" || action === "cancel";
  const shipping = action === "ship" || action === "updateShipment";
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !task.pending) close();
      }}
    >
      <DialogContent
        dir="rtl"
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{actionLabels[action]}</DialogTitle>
          <DialogDescription>
            <bdi>{order.number}</bdi> · عملیات آزمایشی
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            try {
              const values = payload();
              if (!values) return;
              setError("");
              const key = id(values);
              void task.run(
                actionPermissions[action],
                (actor) =>
                  orders.command(actor, order.id, {
                    ...values,
                    commandId: key,
                  }),
                close,
                action === "cancel" ? [orderKey, financeKey] : [orderKey],
              );
            } catch {
              setError("زمان واردشده معتبر نیست.");
            }
          }}
        >
          {action === "start" && (
            <p className="text-sm">
              شروع پردازش موجودی فیزیکی و وضعیت پرداخت را تغییر نمی‌دهد.
            </p>
          )}
          {action === "pick" &&
            order.items.map((item) => (
              <Field
                key={item.id}
                id={`pick-${item.id}`}
                label={`برداشت ${item.name} · ${item.sku ?? item.id} (نیاز: ${qty(item.quantity)})`}
                ltr
                value={picked[item.id] ?? ""}
                onChange={(value) => setPicked({ ...picked, [item.id]: value })}
                disabled={task.pending}
              />
            ))}
          {action === "pack" && (
            <Field
              id="packages"
              label="تعداد بسته‌ها"
              ltr
              value={packages}
              onChange={setPackages}
              disabled={task.pending}
            />
          )}
          {shipping && (
            <>
              <p className="text-sm">
                روش ثبت‌شده: {order.shipping?.title ?? "نامشخص"}
              </p>
              <Field
                id="carrier"
                label="نام حمل‌کننده"
                value={carrier}
                onChange={setCarrier}
                disabled={task.pending}
              />
              <Field
                id="tracking"
                label="کد رهگیری"
                value={tracking}
                onChange={setTracking}
                ltr
                disabled={task.pending}
              />
              {action === "ship" && (
                <div className="grid gap-1">
                  <Label htmlFor="dispatch">
                    زمان ارسال محلی (خالی یعنی اکنون)
                  </Label>
                  <Input
                    id="dispatch"
                    type="datetime-local"
                    value={dispatch}
                    onChange={(event) => setDispatch(event.target.value)}
                    className="min-w-0 rounded border bg-background p-2"
                    disabled={task.pending}
                  />
                </div>
              )}
            </>
          )}
          {cancellation && (
            <>
              <p className="text-sm">
                لغو به‌معنی بازپرداخت نیست. وضعیت پرداخت حفظ می‌شود و پیگیری مالی
                جداگانه است.
              </p>
              <Choice
                label="علت لغو"
                value={reason}
                choices={options(cancelLabels)}
                onChange={(value) => {
                  const selected = cancellationReasons.find(
                    (reason) => reason === value,
                  );
                  if (selected) setReason(selected);
                }}
                disabled={task.pending}
              />
            </>
          )}
          {action === "issue" && (
            <>
              <Choice
                label="نوع مشکل"
                value={issueReason}
                choices={options(issueLabels)}
                onChange={(value) => {
                  const selected = issueReasons.find(
                    (reason) => reason === value,
                  );
                  if (selected) setIssueReason(selected);
                }}
                disabled={task.pending}
              />
              <Choice
                label="قلم مرتبط"
                value={itemId}
                choices={[
                  { value: "all", label: "کل سفارش" },
                  ...order.items.map((item) => ({
                    value: item.id,
                    label: item.name,
                  })),
                ]}
                onChange={setItemId}
                disabled={task.pending}
              />
            </>
          )}
          {(cancellation ||
            action === "note" ||
            action === "deliver" ||
            action === "issue" ||
            action === "resolveIssue") && (
            <Field
              id="order-action-note"
              label={
                action === "deliver"
                  ? "منبع و علت تأیید تحویل"
                  : "توضیحات داخلی"
              }
              value={note}
              onChange={setNote}
              disabled={task.pending}
            />
          )}
          {(task.error || error) && (
            <div role="alert" className="space-y-2 text-sm text-destructive">
              {task.error || error}
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={refresh}
              >
                بازخوانی برای بازبینی
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={task.pending || order.version !== openedVersion}
            >
              {task.pending ? "در حال ثبت" : "تأیید عملیات"}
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
          {order.version !== openedVersion && (
            <p className="text-sm text-destructive">
              نسخه تغییر کرده است. فرم را دوباره از سفارش باز کنید.
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
