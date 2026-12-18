"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatPersianDate } from "@/core/utils/persian";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import {
  Choice,
  Field,
  useCatalogActor,
} from "@/features/products/components/catalog-ui";
import { DataGrid } from "@/shared/components/data-grid/data-grid";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { Toaster } from "@/shared/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { adjustmentReasons, type StockCount } from "../model";
import { inventory, type VariantReference } from "../service";
import {
  countLabels,
  InventoryQueryState,
  inventoryKey,
  inventoryWrites,
  number,
  options,
  parseQuantity,
  reasonLabels,
  useCommandId,
  useStockCommand,
} from "./inventory-ui";

export function CountHistory({ variantId }: { variantId?: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const result = useQuery({
    queryKey: [
      ...inventoryKey,
      "counts",
      actor?.id,
      variantId,
      status,
      page,
      pageSize,
    ],
    queryFn: () =>
      inventory.counts(actor, {
        variantId,
        page,
        pageSize,
        status: status === "all" ? undefined : (status as StockCount["status"]),
      }),
    enabled: can(p.inventoryCountsRead),
  });
  return (
    <section
      className={
        variantId
          ? "min-w-0 space-y-3"
          : "mx-auto max-w-7xl min-w-0 space-y-3 p-4 sm:p-6"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {variantId ? (
          <h2 className="font-semibold">شمارش انبار</h2>
        ) : (
          <h1 className="text-xl font-bold">شمارش انبار</h1>
        )}
        {!variantId && can(p.inventoryCountsCreate) && (
          <Button asChild>
            <Link href="/inventory/counts/new">شمارش جدید</Link>
          </Button>
        )}
      </div>
      <DataGrid
        data={result.data?.items ?? []}
        getRowId={(row) => row.id}
        columns={[
          {
            id: "id",
            header: "شمارش",
            cell: ({ row }) => (
              <Link
                className="underline"
                href={`/inventory/counts/${row.original.id}`}
              >
                <bdi>{row.original.id}</bdi>
              </Link>
            ),
          },
          {
            id: "status",
            header: "وضعیت",
            cell: ({ row }) => countLabels[row.original.status],
          },
          {
            id: "lines",
            header: "تنوع‌ها",
            cell: ({ row }) => number(row.original.lines.length),
          },
          { accessorKey: "createdBy", header: "ثبت‌کننده" },
          {
            id: "created",
            header: "ایجاد",
            cell: ({ row }) => formatPersianDate(row.original.createdAt),
          },
          {
            id: "completed",
            header: "پایان",
            cell: ({ row }) =>
              row.original.completedAt
                ? formatPersianDate(row.original.completedAt)
                : "—",
          },
        ]}
        serverSide
        totalRows={result.data?.total ?? 0}
        pageIndex={(result.data?.page ?? 1) - 1}
        pageSize={pageSize}
        onPaginationChange={({ pageIndex, pageSize }) => {
          setPage(pageIndex + 1);
          setPageSize(pageSize);
        }}
        enableSelection={false}
        enableColumnFilters={false}
        enableSorting={false}
        enableExport={false}
        enableSearch={false}
        toolbar={{
          startContent: (
            <Choice
              label="وضعیت شمارش"
              value={status}
              choices={[
                { value: "all", label: "همه" },
                ...options(countLabels),
              ]}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
          ),
        }}
        isLoading={result.isPending}
        isError={result.isError}
        onRetry={() => void result.refetch()}
        emptyTitle="شمارشی یافت نشد"
      />
    </section>
  );
}

export function NewCount() {
  const actor = useCatalogActor();
  const router = useRouter();
  const task = useStockCommand();
  const commandId = useCommandId();
  const [chosen, setChosen] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const refs = useQuery({
    queryKey: [...inventoryKey, "refs-count", actor?.id],
    queryFn: () => inventory.references(actor, p.inventoryCountsRead),
  });
  if (!refs.data || refs.isError)
    return (
      <InventoryQueryState
        pending={refs.isPending}
        error={refs.error}
        retry={() => void refs.refetch()}
      />
    );
  const eligible = refs.data.variants.filter(
    (row) =>
      row.productStatus !== "archived" &&
      row.variantStatus === "active" &&
      refs.data?.countable.includes(row.variantId),
  );
  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      <h1 className="text-xl font-bold">شمارش جدید</h1>
      <p className="text-sm text-muted-foreground">
        تنوع‌های دارای موجودی ثبت‌شده را انتخاب کنید. پیش‌نویس تعدادها را تغییر
        نمی‌دهد.
      </p>
      <div className="flex flex-wrap gap-2">
        <Choice
          label="انتخاب تنوع"
          value={chosen}
          onChange={setChosen}
          choices={eligible
            .filter((row) => !selected.includes(row.variantId))
            .map((row) => ({
              value: row.variantId,
              label: `${row.productName} · ${row.sku}`,
            }))}
        />
        <Button
          variant="outline"
          disabled={!chosen || selected.length >= 100}
          onClick={() => {
            setSelected([...selected, chosen]);
            setChosen("");
          }}
        >
          افزودن تنوع
        </Button>
      </div>
      <ul className="space-y-2">
        {selected.map((id) => (
          <li key={id} className="flex flex-wrap items-center gap-2">
            <bdi>{eligible.find((row) => row.variantId === id)?.sku ?? id}</bdi>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setSelected(selected.filter((value) => value !== id))
              }
            >
              برداشتن
            </Button>
          </li>
        ))}
      </ul>
      <Field
        id="count-notes"
        label="یادداشت شمارش"
        value={notes}
        onChange={setNotes}
      />
      {task.error && (
        <p role="alert" className="text-destructive">
          {task.error}
        </p>
      )}
      <div className="flex gap-2">
        <Button
          disabled={!selected.length || task.pending}
          onClick={() => {
            const fields = { variants: selected, notes };
            void task.run(
              p.inventoryCountsCreate,
              (actor) =>
                inventory.createCount(actor, {
                  ...fields,
                  commandId: commandId(fields),
                }),
              (count) => router.push(`/inventory/counts/${count.id}`),
              inventoryWrites,
            );
          }}
        >
          ایجاد پیش‌نویس
        </Button>
        <Button variant="outline" asChild>
          <Link href="/inventory/counts">بازگشت</Link>
        </Button>
      </div>
    </div>
  );
}

export function CountDetail({ id }: { id: string }) {
  const actor = useCatalogActor();
  const count = useQuery({
    queryKey: [...inventoryKey, "count", actor?.id, id],
    queryFn: () => inventory.count(actor, id),
  });
  const refs = useQuery({
    queryKey: [...inventoryKey, "refs-count", actor?.id],
    queryFn: () => inventory.references(actor, p.inventoryCountsRead),
  });
  if (!count.data || !refs.data || count.isError || refs.isError)
    return (
      <InventoryQueryState
        pending={!count.isError && !refs.isError}
        error={count.error ?? refs.error}
        retry={() => {
          void count.refetch();
          void refs.refetch();
        }}
      />
    );
  return (
    <CountEditor
      key={id}
      count={count.data}
      refs={refs.data.variants}
      refresh={() => void count.refetch()}
    />
  );
}

function CountEditor({
  count,
  refs,
  refresh,
}: {
  count: StockCount;
  refs: VariantReference[];
  refresh: () => void;
}) {
  const { can } = usePermissions();
  const task = useStockCommand();
  const commandId = useCommandId();
  const [changes, setChanges] = useState<
    Record<string, { value: string; reason: string; note: string }>
  >({});
  const [confirm, setConfirm] = useState<"apply" | "cancel" | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const [openedVersion, setOpenedVersion] = useState(count.version);
  const dirty = Object.keys(changes).length > 0 || notes !== null;
  const draft = count.status === "draft";
  const editable = draft && can(p.inventoryCountsUpdate) && !task.pending;
  const readLine = (line: StockCount["lines"][number]) =>
    changes[line.variantId] ?? {
      value: String(line.counted ?? ""),
      reason: line.reason ?? "none",
      note: line.note,
    };
  const hasIncomplete = count.lines.some(
    (row) =>
      row.counted === null ||
      (row.counted !== row.expectedOnHand && !row.reason),
  );
  const save = () => {
    const fields = {
      version: openedVersion,
      notes: notes ?? count.notes,
      lines: count.lines.map((line) => {
        const form = readLine(line);
        return {
          variantId: line.variantId,
          counted: form.value.trim() ? parseQuantity(form.value) : null,
          reason:
            adjustmentReasons.find((reason) => reason === form.reason) ?? null,
          note: form.note,
        };
      }),
    };
    void task.run(
      p.inventoryCountsUpdate,
      (actor) =>
        inventory.updateCount(actor, count.id, {
          ...fields,
          commandId: commandId(fields),
        }),
      (saved) => {
        setChanges({});
        setNotes(null);
        setOpenedVersion(saved.version);
      },
      inventoryWrites,
    );
  };

  return (
    <div className="mx-auto max-w-6xl min-w-0 space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      <h1 className="text-xl font-bold">
        شمارش انبار <bdi>{count.id}</bdi>
      </h1>
      <p>
        {countLabels[count.status]} · نسخه {number(count.version)}
      </p>
      <p className="text-sm text-muted-foreground">
        تعداد مورد انتظار در زمان ایجاد پیش‌نویس ثبت شده است. اگر موجودی تغییر
        کرده باشد، این شمارش قابل اعمال نیست.
      </p>
      <Field
        id="count-notes"
        label="یادداشت شمارش"
        value={notes ?? count.notes}
        onChange={setNotes}
        disabled={!editable}
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>تنوع</TableHead>
            <TableHead>انتظار</TableHead>
            <TableHead>شمارش</TableHead>
            <TableHead>اختلاف</TableHead>
            <TableHead>علت اختلاف</TableHead>
            <TableHead>توضیحات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {count.lines.map((line) => {
            const ref = refs.find((row) => row.variantId === line.variantId);
            const form = readLine(line);
            const units = parseQuantity(form.value);
            const change = (patch: Partial<typeof form>) =>
              setChanges({
                ...changes,
                [line.variantId]: { ...form, ...patch },
              });
            return (
              <TableRow key={line.variantId}>
                <TableCell>
                  {ref?.productName}
                  <br />
                  <bdi>{ref?.sku ?? line.variantId}</bdi>
                </TableCell>
                <TableCell>{number(line.expectedOnHand)}</TableCell>
                <TableCell className="min-w-28">
                  {draft ? (
                    <Field
                      id={`units-${line.variantId}`}
                      label="تعداد مشاهده‌شده"
                      value={form.value}
                      onChange={(value) => change({ value })}
                      disabled={!editable}
                      ltr
                    />
                  ) : (
                    number(line.counted)
                  )}
                </TableCell>
                <TableCell>
                  {Number.isSafeInteger(units)
                    ? number(units - line.expectedOnHand)
                    : "—"}
                </TableCell>
                <TableCell>
                  {draft ? (
                    <Choice
                      label="علت اختلاف"
                      value={form.reason}
                      onChange={(reason) => change({ reason })}
                      disabled={!editable}
                      choices={[
                        { value: "none", label: "انتخاب نشده" },
                        ...adjustmentReasons.map((value) => ({
                          value,
                          label: reasonLabels[value],
                        })),
                      ]}
                    />
                  ) : line.reason ? (
                    reasonLabels[line.reason]
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell className="min-w-36">
                  {draft ? (
                    <Field
                      id={`note-${line.variantId}`}
                      label="توضیحات ردیف"
                      value={form.note}
                      onChange={(note) => change({ note })}
                      disabled={!editable}
                    />
                  ) : (
                    line.note || "—"
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {draft && hasIncomplete && (
        <p className="text-sm text-muted-foreground">
          برای اعمال، تعداد همهٔ ردیف‌ها و علت اختلاف‌ها را ثبت کنید.
        </p>
      )}
      {task.error && (
        <div role="alert" className="space-y-2 text-destructive">
          {task.error}
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refresh();
              if (!dirty) setOpenedVersion(count.version);
            }}
          >
            تازه‌سازی برای بازبینی
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {editable && (
          <Button disabled={!dirty} onClick={save}>
            ذخیره پیش‌نویس
          </Button>
        )}
        {draft && can(p.inventoryCountsApply) && (
          <Button
            disabled={dirty || hasIncomplete || task.pending}
            onClick={() => setConfirm("apply")}
          >
            اعمال شمارش
          </Button>
        )}
        {draft && can(p.inventoryCountsCancel) && (
          <Button
            variant="outline"
            disabled={task.pending}
            onClick={() => setConfirm("cancel")}
          >
            لغو شمارش
          </Button>
        )}
        <Button variant="outline" asChild>
          <Link href="/inventory/counts">بازگشت به شمارش‌ها</Link>
        </Button>
      </div>
      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm === "apply" ? "تأیید تطبیق شمارش" : "تأیید لغو شمارش"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm === "apply"
                ? "تمام ردیف‌های دارای اختلاف با هم ثبت می‌شوند. اگر نسخه یا تعهد موجودی اجازه ندهد هیچ ردیفی تغییر نمی‌کند."
                : "شمارش لغو می‌شود و موجودی تغییر نمی‌کند."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const action = confirm;
                const fields = {
                  version: openedVersion,
                  commandId: commandId([action, count.id, openedVersion]),
                };
                void task.run(
                  action === "apply"
                    ? p.inventoryCountsApply
                    : p.inventoryCountsCancel,
                  (actor) =>
                    action === "apply"
                      ? inventory.applyCount(actor, count.id, fields)
                      : inventory.cancelCount(actor, count.id, fields),
                  (saved) => {
                    setOpenedVersion(saved.version);
                    setChanges({});
                    setNotes(null);
                  },
                  inventoryWrites,
                );
              }}
            >
              تأیید
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
