"use client";

import { useRef, useState } from "react";
import { Choice } from "@/features/products/components/catalog-ui";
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
import { Textarea } from "@/shared/components/ui/textarea";
import { type Command, refundReasons } from "../model";
import { commandPermissions } from "../policy";
import { parseMoneyInput } from "../reporting";
import { finance, financeKey } from "../service";
import {
  actionLabels,
  choices,
  reasons,
  toman,
  useFinanceCommand,
} from "./finance-ui";

export type Action = Exclude<Command["type"], "reconcile">;
type RefundContext = {
  confirmed: number | null;
  pending: number | null;
  refunded: number | null;
  remaining: number | null;
  orderNumber?: string;
};
export function FinanceAction({
  action,
  targetId,
  version,
  context,
  close,
  refresh,
  after,
}: {
  action: Action;
  targetId: string;
  version: number;
  context?: RefundContext;
  close: () => void;
  refresh: () => void;
  after?: (id: string) => void;
}) {
  const task = useFinanceCommand();
  const [openedVersion] = useState(version);
  const [reason, setReason] = useState<string>("cancellation");
  const [text, setText] = useState("");
  const [entered, setEntered] = useState("");
  const [kind, setKind] = useState<"full" | "partial">("partial");
  const [validation, setValidation] = useState("");
  const attempt = useRef<{ key: string; payload: string } | null>(null);
  const full =
    context?.confirmed !== null && context?.confirmed === context?.remaining;
  const amount =
    kind === "full"
      ? (context?.remaining ?? undefined)
      : parseMoneyInput(entered);
  const requiresText =
    [
      "reject",
      "cancel",
      "reviewIssue",
      "resolveIssue",
      "dismissIssue",
      "note",
    ].includes(action) ||
    (action === "request" && (reason === "other" || reason === "agreement"));
  function makeCommand(): Command | null {
    if (requiresText && !text.trim()) {
      setValidation("توضیحات لازم است.");
      return null;
    }
    const base = { targetId, version: openedVersion, commandId: "" };
    if (action === "request") {
      const selected = refundReasons.find((value) => value === reason);
      if (!amount || !selected || amount > (context?.remaining ?? 0)) {
        setValidation("مبلغ معتبر و در محدودهٔ ظرفیت وارد کنید.");
        return null;
      }
      return {
        ...base,
        type: action,
        amount,
        explanation: text,
        refundType: kind,
        reason: selected,
      };
    }
    if (action === "note") return { ...base, type: action, text };
    if (
      action === "reject" ||
      action === "cancel" ||
      action === "reviewIssue" ||
      action === "resolveIssue" ||
      action === "dismissIssue"
    )
      return { ...base, type: action, reason: text };
    return { ...base, type: action };
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !task.pending) close();
      }}
    >
      <DialogContent
        dir="rtl"
        className="max-h-[calc(100dvh-2rem)] min-w-0 overflow-y-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>{actionLabels[action]}</DialogTitle>
          <DialogDescription className="break-all">
            <bdi>{targetId}</bdi> · عملیات آزمایشی
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid min-w-0 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (openedVersion !== version) return;
            setValidation("");
            const cmd = makeCommand();
            if (!cmd) return;
            const payload = JSON.stringify(cmd);
            if (attempt.current?.payload !== payload)
              attempt.current = { payload, key: crypto.randomUUID() };
            const commandId = attempt.current.key;
            void task.run(
              commandPermissions[action],
              (actor) => finance.command(actor, { ...cmd, commandId }),
              (result) => {
                close();
                after?.(result.targetId);
              },
              [financeKey],
            );
          }}
        >
          {action === "request" && context && (
            <>
              <dl className="grid grid-cols-2 gap-2 text-sm">
                {Object.entries({
                  سفارش: context.orderNumber ?? "نامشخص",
                  "پرداخت تأییدشده": toman(context.confirmed),
                  "بازپرداخت موفق": toman(context.refunded),
                  "در انتظار": toman(context.pending),
                  "ظرفیت کنونی": toman(context.remaining),
                }).map(([label, value]) => (
                  <div key={label} className="min-w-0 break-words">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd>
                      <bdi>{value}</bdi>
                    </dd>
                  </div>
                ))}
              </dl>
              <Choice
                label="نوع بازپرداخت"
                value={kind}
                choices={choices(
                  full
                    ? { partial: "بازپرداخت جزئی", full: "بازپرداخت کامل" }
                    : { partial: "بازپرداخت جزئی" },
                )}
                onChange={(value) =>
                  setKind(value === "full" ? "full" : "partial")
                }
                disabled={task.pending}
              />
              {kind === "partial" && (
                <div className="grid gap-1">
                  <Label htmlFor="refund-amount">مبلغ به تومان</Label>
                  <Input
                    id="refund-amount"
                    inputMode="numeric"
                    dir="ltr"
                    value={entered}
                    disabled={task.pending}
                    onChange={(event) => setEntered(event.target.value)}
                  />
                </div>
              )}
              <Choice
                label="دلیل بازپرداخت"
                value={reason}
                choices={choices(reasons)}
                onChange={setReason}
                disabled={task.pending}
              />
              <p>
                مبلغ این درخواست {toman(amount)} · ظرفیت پس از درخواست{" "}
                {toman(
                  amount !== undefined &&
                    context.remaining !== null &&
                    amount <= context.remaining
                    ? context.remaining - amount
                    : null,
                )}
              </p>
            </>
          )}
          {(requiresText || action === "request") && (
            <div className="grid gap-1">
              <Label htmlFor="finance-action-text">
                توضیحات داخلی{requiresText && " (الزامی)"}
              </Label>
              <Textarea
                id="finance-action-text"
                maxLength={500}
                value={text}
                onChange={(event) => setText(event.target.value)}
                disabled={task.pending}
              />
            </div>
          )}
          {(action === "execute" || action === "retry") && (
            <p>
              مبلغ {toman(context?.confirmed)} به شبیه‌ساز ارسال می‌شود. در نتیجهٔ
              نامشخص، ظرفیت رزروشده باقی می‌ماند.
            </p>
          )}
          {action === "approve" && (
            <p>
              درخواست با مبلغ {toman(context?.confirmed)} برای اجرای جداگانه
              تأیید می‌شود.
            </p>
          )}
          {(action === "resolveIssue" || action === "dismissIssue") && (
            <p>نتیجهٔ بررسی ثبت می‌شود و شواهد اصلی پرداخت حفظ می‌شوند.</p>
          )}
          {(task.error || validation) && (
            <div role="alert" className="space-y-2 text-destructive">
              <p>{task.error || validation}</p>
              {task.error && (
                <Button type="button" variant="outline" onClick={refresh}>
                  بازخوانی رکورد
                </Button>
              )}
            </div>
          )}
          {openedVersion !== version && (
            <p role="alert" className="text-destructive">
              نسخه عوض شده است. فرم را دوباره از جزئیات باز کنید.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              disabled={task.pending || openedVersion !== version}
            >
              {task.pending ? "در حال ثبت" : "ثبت و تأیید"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={task.pending}
              onClick={close}
            >
              بازگشت
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
