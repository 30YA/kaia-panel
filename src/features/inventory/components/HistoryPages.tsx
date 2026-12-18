"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import {
  Choice,
  useCatalogActor,
} from "@/features/products/components/catalog-ui";
import { DataGrid } from "@/shared/components/data-grid/data-grid";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import {
  type HistoryQuery,
  inventory,
  type ReservationQuery,
  type VariantReference,
} from "../service";
import {
  inventoryKey,
  movementLabels,
  number,
  options,
  reasonLabels,
  reservationLabels,
} from "./inventory-ui";

const dateTime = new Intl.DateTimeFormat("fa-IR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Tehran",
});
const when = (value: string | null) =>
  value ? dateTime.format(new Date(value)) : "—";

function Ref({
  variant,
  id,
  linked,
}: {
  variant?: VariantReference;
  id: string;
  linked: boolean;
}) {
  const title = variant
    ? `${variant.productName} · ${variant.color} / ${variant.size}`
    : id;
  return linked ? (
    <Link className="underline" href={`/inventory/${encodeURIComponent(id)}`}>
      {title}
    </Link>
  ) : (
    <span>{title}</span>
  );
}

function Filter({
  label,
  value,
  choices,
  onChange,
}: {
  label: string;
  value?: string;
  choices: { value: string; label: string }[];
  onChange: (value: string | undefined) => void;
}) {
  return (
    <Choice
      label={label}
      value={value ?? "all"}
      choices={[{ value: "all", label: "همه" }, ...choices]}
      onChange={(value) => onChange(value === "all" ? undefined : value)}
    />
  );
}

export function MovementHistory({ variantId }: { variantId?: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const params = useSearchParams();
  const [query, setQuery] = useState<HistoryQuery>({
    variantId: variantId ?? params.get("variant") ?? undefined,
  });
  const [selected, setSelected] = useState<
    Awaited<ReturnType<typeof inventory.movements>>["items"][number] | null
  >(null);
  const result = useQuery({
    queryKey: [...inventoryKey, "history", actor?.id, query],
    queryFn: () => inventory.movements(actor, query),
    enabled: can(p.inventoryHistoryRead),
  });
  const refs = useQuery({
    queryKey: [...inventoryKey, "refs-history", actor?.id],
    queryFn: () => inventory.references(actor, p.inventoryHistoryRead),
    enabled: !variantId && can(p.inventoryHistoryRead),
  });
  const set = (patch: Partial<HistoryQuery>) =>
    setQuery({ ...query, page: 1, ...patch });
  return (
    <section
      className={
        variantId
          ? "min-w-0 space-y-3"
          : "mx-auto max-w-7xl min-w-0 space-y-3 p-4 sm:p-6"
      }
    >
      {variantId ? (
        <h2 className="font-semibold">گردش موجودی</h2>
      ) : (
        <h1 className="text-xl font-bold">گردش موجودی</h1>
      )}
      <DataGrid
        data={result.data?.items ?? []}
        getRowId={(row) => row.id}
        columns={[
          {
            id: "time",
            header: "زمان",
            cell: ({ row }) => when(row.original.occurredAt),
          },
          {
            id: "product",
            header: "محصول و تنوع",
            cell: ({ row }) => (
              <Ref
                variant={row.original.variant}
                id={row.original.variantId}
                linked={can(p.inventoryRead)}
              />
            ),
          },
          {
            id: "sku",
            header: "SKU",
            cell: ({ row }) => (
              <bdi>{row.original.variant?.sku ?? row.original.variantId}</bdi>
            ),
          },
          {
            id: "type",
            header: "نوع",
            cell: ({ row }) => movementLabels[row.original.type],
          },
          {
            id: "delta",
            header: "تغییر",
            cell: ({ row }) => <bdi>{number(row.original.onHandDelta)}</bdi>,
          },
          {
            id: "before",
            header: "قبلی",
            cell: ({ row }) => number(row.original.beforeOnHand),
          },
          {
            id: "after",
            header: "نهایی",
            cell: ({ row }) => number(row.original.afterOnHand),
          },
          {
            id: "reason",
            header: "علت",
            cell: ({ row }) => reasonLabels[row.original.reason],
          },
          { accessorKey: "actorId", header: "ثبت‌کننده" },
          { accessorKey: "reference", header: "مرجع" },
          {
            id: "detail",
            header: "مشاهده",
            cell: ({ row }) => (
              <Button variant="link" onClick={() => setSelected(row.original)}>
                جزئیات
              </Button>
            ),
          },
        ]}
        serverSide
        totalRows={result.data?.total ?? 0}
        pageIndex={(result.data?.page ?? 1) - 1}
        pageSize={result.data?.pageSize ?? 10}
        onPaginationChange={({ pageIndex, pageSize }) =>
          set({ page: pageIndex + 1, pageSize })
        }
        enableSelection={false}
        enableColumnFilters={false}
        enableSorting={false}
        enableExport={false}
        enableSearch={false}
        toolbar={{
          startContent: (
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="جستجوی گردش"
                placeholder="محصول، SKU یا مرجع"
                value={query.search ?? ""}
                onChange={(event) => set({ search: event.target.value })}
                className="sm:w-52"
              />
              {!variantId && (
                <Filter
                  label="تنوع"
                  value={query.variantId}
                  choices={(refs.data?.variants ?? []).map((ref) => ({
                    value: ref.variantId,
                    label: ref.sku,
                  }))}
                  onChange={(value) => set({ variantId: value })}
                />
              )}
              <Filter
                label="نوع گردش"
                value={query.type}
                choices={options(movementLabels)}
                onChange={(type) => set({ type: type as HistoryQuery["type"] })}
              />
              <Filter
                label="علت گردش"
                value={query.reason}
                choices={options(reasonLabels)}
                onChange={(reason) =>
                  set({ reason: reason as HistoryQuery["reason"] })
                }
              />
              <Input
                aria-label="شناسه ثبت‌کننده"
                placeholder="شناسه ثبت‌کننده"
                value={query.actorId ?? ""}
                onChange={(event) => set({ actorId: event.target.value })}
                className="sm:w-40"
              />
              <Input
                type="date"
                aria-label="از تاریخ UTC"
                onChange={(event) =>
                  set({
                    from: event.target.value
                      ? `${event.target.value}T00:00:00.000Z`
                      : undefined,
                  })
                }
                className="w-36"
              />
              <Input
                type="date"
                aria-label="تا تاریخ UTC"
                onChange={(event) =>
                  set({
                    to: event.target.value
                      ? `${event.target.value}T23:59:59.999Z`
                      : undefined,
                  })
                }
                className="w-36"
              />
              <Choice
                label="ترتیب گردش"
                value={query.oldest ? "old" : "new"}
                choices={options({ new: "جدیدترین", old: "قدیمی‌ترین" })}
                onChange={(value) => set({ oldest: value === "old" })}
              />
            </div>
          ),
        }}
        isLoading={result.isPending}
        isError={result.isError}
        onRetry={() => void result.refetch()}
        emptyTitle="گردشی برای این فیلترها یافت نشد"
      />
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>جزئیات گردش</DialogTitle>
            <DialogDescription>
              <bdi>{selected?.id}</bdi>
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-2 break-words text-sm">
              <p>
                تغییر فیزیکی: {number(selected.beforeOnHand)} ←{" "}
                {number(selected.afterOnHand)}
              </p>
              <p>
                رزروشده: {number(selected.beforeReserved)} ←{" "}
                {number(selected.afterReserved)}
              </p>
              <p>
                {reasonLabels[selected.reason]} ·{" "}
                {selected.note || "بدون توضیح"}
              </p>
              <p>
                ثبت‌کننده: <bdi>{selected.actorId}</bdi> · نسخه:{" "}
                {number(selected.version)}
              </p>
              <p>
                مرجع: <bdi>{selected.reference || "—"}</bdi>
              </p>
              <p>
                شناسهٔ فرمان: <bdi>{selected.correlationId}</bdi>
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function ReservationHistory({ variantId }: { variantId?: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [query, setQuery] = useState<ReservationQuery>({ variantId });
  const [selected, setSelected] = useState<
    Awaited<ReturnType<typeof inventory.reservations>>["items"][number] | null
  >(null);
  const result = useQuery({
    queryKey: [...inventoryKey, "reservations", actor?.id, query],
    queryFn: () => inventory.reservations(actor, query),
    enabled: can(p.inventoryReservationsRead),
  });
  const refs = useQuery({
    queryKey: [...inventoryKey, "refs-reservations", actor?.id],
    queryFn: () => inventory.references(actor, p.inventoryReservationsRead),
    enabled: !variantId && can(p.inventoryReservationsRead),
  });
  const set = (patch: Partial<ReservationQuery>) =>
    setQuery({ ...query, page: 1, ...patch });
  return (
    <section
      className={
        variantId
          ? "min-w-0 space-y-3"
          : "mx-auto max-w-7xl min-w-0 space-y-3 p-4 sm:p-6"
      }
    >
      {variantId ? (
        <h2 className="font-semibold">رزروهای موجودی</h2>
      ) : (
        <h1 className="text-xl font-bold">رزروهای موجودی</h1>
      )}
      <p className="text-sm text-muted-foreground">
        نمونهٔ فقط خواندنی. عبور از زمان انقضا وضعیت یا تعداد رزرو را تغییر
        نمی‌دهد.
      </p>
      <DataGrid
        data={result.data?.items ?? []}
        getRowId={(row) => row.id}
        columns={[
          { accessorKey: "id", header: "شناسه رزرو" },
          {
            id: "product",
            header: "محصول و تنوع",
            cell: ({ row }) => (
              <Ref
                variant={row.original.variant}
                id={row.original.variantId}
                linked={can(p.inventoryRead)}
              />
            ),
          },
          {
            id: "sku",
            header: "SKU",
            cell: ({ row }) => (
              <bdi>{row.original.variant?.sku ?? row.original.variantId}</bdi>
            ),
          },
          {
            id: "quantity",
            header: "تعداد",
            cell: ({ row }) => number(row.original.quantity),
          },
          {
            id: "state",
            header: "وضعیت",
            cell: ({ row }) => reservationLabels[row.original.status],
          },
          {
            id: "created",
            header: "ایجاد",
            cell: ({ row }) => when(row.original.createdAt),
          },
          {
            id: "expiration",
            header: "انقضا",
            cell: ({ row }) => when(row.original.expiresAt),
          },
          { accessorKey: "referenceId", header: "مرجع" },
          {
            id: "detail",
            header: "مشاهده",
            cell: ({ row }) => (
              <Button variant="link" onClick={() => setSelected(row.original)}>
                جزئیات
              </Button>
            ),
          },
        ]}
        serverSide
        totalRows={result.data?.total ?? 0}
        pageIndex={(result.data?.page ?? 1) - 1}
        pageSize={result.data?.pageSize ?? 10}
        onPaginationChange={({ pageIndex, pageSize }) =>
          set({ page: pageIndex + 1, pageSize })
        }
        enableSelection={false}
        enableColumnFilters={false}
        enableSorting={false}
        enableExport={false}
        enableSearch={false}
        toolbar={{
          startContent: (
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="جستجوی رزرو"
                placeholder="SKU یا مرجع"
                value={query.search ?? ""}
                onChange={(event) => set({ search: event.target.value })}
                className="sm:w-48"
              />
              {!variantId && (
                <>
                  <Filter
                    label="محصول"
                    value={query.productId}
                    choices={[
                      ...new Map(
                        (refs.data?.variants ?? []).map((ref) => [
                          ref.productId,
                          ref.productName,
                        ]),
                      ),
                    ].map(([value, label]) => ({ value, label }))}
                    onChange={(productId) => set({ productId })}
                  />
                  <Filter
                    label="تنوع"
                    value={query.variantId}
                    choices={(refs.data?.variants ?? []).map((ref) => ({
                      value: ref.variantId,
                      label: ref.sku,
                    }))}
                    onChange={(value) => set({ variantId: value })}
                  />
                </>
              )}
              <Filter
                label="وضعیت رزرو"
                value={query.status}
                choices={options(reservationLabels)}
                onChange={(status) =>
                  set({ status: status as ReservationQuery["status"] })
                }
              />
              <Filter
                label="بازه انقضا"
                value={query.expiration}
                choices={options({
                  past: "مهلت گذشته",
                  future: "مهلت باقی است",
                  none: "بدون مهلت",
                })}
                onChange={(expiration) =>
                  set({
                    expiration: expiration as ReservationQuery["expiration"],
                  })
                }
              />
            </div>
          ),
        }}
        isLoading={result.isPending}
        isError={result.isError}
        onRetry={() => void result.refetch()}
        emptyTitle="رزروی برای این فیلترها یافت نشد"
      />
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>جزئیات رزرو</DialogTitle>
            <DialogDescription>
              <bdi>{selected?.id}</bdi>
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-2 text-sm">
              <p>
                {reservationLabels[selected.status]} ·{" "}
                {number(selected.quantity)} واحد
              </p>
              <p>
                ایجاد: {when(selected.createdAt)} · انقضا:{" "}
                {when(selected.expiresAt)}
              </p>
              <p>
                تخصیص: {when(selected.committedAt)} · آزادسازی:{" "}
                {when(selected.releasedAt)}
              </p>
              <p>
                مرجع: <bdi>{selected.referenceId}</bdi>
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
