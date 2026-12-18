"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useId, useReducer, useState } from "react";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import {
  Choice,
  useCatalogActor,
} from "@/features/products/components/catalog-ui";
import { DataGrid } from "@/shared/components/data-grid/data-grid";
import { Badge } from "@/shared/components/ui/badge";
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
  type OrderAction,
  type OrderQuery,
  orders,
  type ShipmentQuery,
} from "../service";
import {
  actionLabels,
  commitmentLabels,
  hrefFor,
  laneLabels,
  money,
  options,
  orderError,
  orderKey,
  orderLabels,
  paymentLabels,
  qty,
  stageLabels,
  when,
} from "./order-ui";

function Filter({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: { value: string; label: string }[];
  value?: string;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <Choice
      label={label}
      value={value ?? "all"}
      choices={[{ value: "all", label: "همه" }, ...values]}
      onChange={(value) => onChange(value === "all" ? undefined : value)}
    />
  );
}

const relativeTime = new Intl.RelativeTimeFormat("fa-IR", { numeric: "auto" });

function orderAge(timestamp: string, now: number) {
  const hours = Math.max(
    0,
    Math.floor((now - Date.parse(timestamp)) / 3_600_000),
  );
  return hours < 24
    ? relativeTime.format(-hours, "hour")
    : relativeTime.format(-Math.floor(hours / 24), "day");
}

function nextAction(allowed: readonly OrderAction[]) {
  const action = (["ship", "pack", "pick", "start"] as const).find((type) =>
    allowed.includes(type),
  );
  return action ? actionLabels[action] : "بررسی سفارش";
}

export function OrderLists({ queue = false }: { queue?: boolean }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [query, setQuery] = useState<OrderQuery>({ queue });
  const instance = useId();
  const [searchRevision, refreshSearchKey] = useReducer(
    (current: number) => current + 1,
    0,
  );
  const { search, ...filters } = query;
  const result = useQuery({
    // Search may contain a customer name or phone. Keep its value out of the cache key.
    queryKey: [
      ...orderKey,
      "list",
      actor?.id,
      instance,
      searchRevision,
      filters,
    ],
    gcTime: 30_000,
    queryFn: () => orders.list(actor, query),
    enabled: can(p.ordersRead) && (!queue || can(p.ordersProcess)),
  });
  const set = (patch: Partial<OrderQuery>) => {
    if ("search" in patch && patch.search !== search) refreshSearchKey();
    setQuery({ ...query, page: 1, ...patch });
  };
  const metrics = result.data?.stats;
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <h1 className="text-xl font-bold">
        {queue ? "صف آماده‌سازی" : "سفارش‌ها"}
      </h1>
      <p className="text-sm text-muted-foreground">
        {queue
          ? "قدیمی‌ترین سفارش‌های در انتظار اقدام و وضعیت تعهد آن‌ها."
          : "سفارش‌های آزمایشی با اقلام تاریخی و وضعیت‌های مستقل پرداخت و ارسال."}
      </p>
      {metrics && (
        <dl className="grid grid-cols-2 gap-3 rounded-lg border p-4 text-sm sm:grid-cols-4">
          {Object.entries({
            "سفارش در فیلتر فعلی": metrics.total,
            "آماده پردازش": metrics.ready,
            "در حال آماده‌سازی": metrics.preparing,
            "آماده ارسال": metrics.readyToShip,
            ارسال‌شده: metrics.shipped,
            لغوشده: metrics.cancelled,
            مسدود: metrics.blocked,
          }).map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="font-semibold">{qty(value)}</dd>
            </div>
          ))}
        </dl>
      )}
      <DataGrid
        data={result.data?.items ?? []}
        getRowId={(row) => row.id}
        columns={[
          {
            id: "number",
            header: "شماره سفارش",
            cell: ({ row }) => (
              <Link className="underline" href={hrefFor(row.original.id)}>
                <bdi>{row.original.number}</bdi>
              </Link>
            ),
          },
          ...(!queue
            ? [
                {
                  id: "customer",
                  header: "مشتری",
                  cell: ({
                    row,
                  }: {
                    row: {
                      original: NonNullable<
                        typeof result.data
                      >["items"][number];
                    };
                  }) => row.original.customer ?? "—",
                },
              ]
            : []),
          {
            id: "date",
            header: queue ? "زمان سپری‌شده" : "ایجاد",
            cell: ({ row }) =>
              queue ? (
                <time
                  dateTime={row.original.createdAt}
                  title={when(row.original.createdAt)}
                >
                  {orderAge(row.original.createdAt, result.dataUpdatedAt)}
                </time>
              ) : (
                when(row.original.createdAt)
              ),
          },
          {
            id: "units",
            header: "تعداد",
            cell: ({ row }) => qty(row.original.units),
          },
          {
            id: "total",
            header: "مبلغ سفارش",
            cell: ({ row }) => money(row.original.total),
          },
          {
            id: "order",
            header: "وضعیت سفارش",
            cell: ({ row }) => orderLabels[row.original.orderStatus],
          },
          {
            id: "payment",
            header: "پرداخت",
            cell: ({ row }) => paymentLabels[row.original.paymentStatus],
          },
          {
            id: "stage",
            header: "آماده‌سازی",
            cell: ({ row }) => (
              <div className="flex flex-wrap gap-1">
                <Badge variant="outline">
                  {stageLabels[row.original.stage]}
                </Badge>
                {queue && row.original.queue && (
                  <Badge
                    variant={
                      row.original.queue === "blocked"
                        ? "destructive"
                        : "secondary"
                    }
                  >
                    {laneLabels[row.original.queue]}
                  </Badge>
                )}
              </div>
            ),
          },
          {
            id: "commitment",
            header: "تعهد موجودی",
            cell: ({ row }) => commitmentLabels[row.original.commitment],
          },
          {
            id: "shipping",
            header: "روش ارسال",
            cell: ({ row }) => row.original.shipping?.title ?? "—",
          },
          {
            id: "updated",
            header: "آخرین تغییر",
            cell: ({ row }) => when(row.original.updatedAt),
          },
          {
            id: "actions",
            header: "اقدام",
            cell: ({ row }) => (
              <Link className="underline" href={hrefFor(row.original.id)}>
                {queue ? nextAction(row.original.allowed) : "جزئیات سفارش"}
              </Link>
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
                aria-label="جستجوی سفارش"
                placeholder="شماره سفارش، نام کالا یا SKU"
                value={query.search ?? ""}
                onChange={(event) => set({ search: event.target.value })}
                className="sm:w-56"
              />
              <Filter
                label="وضعیت سفارش"
                value={query.status}
                values={options(orderLabels)}
                onChange={(status) =>
                  set({ status: status as OrderQuery["status"] })
                }
              />
              <Filter
                label="وضعیت پرداخت"
                value={query.payment}
                values={options(paymentLabels)}
                onChange={(payment) =>
                  set({ payment: payment as OrderQuery["payment"] })
                }
              />
              <Filter
                label="وضعیت آماده‌سازی"
                value={query.stage}
                values={options(stageLabels)}
                onChange={(stage) =>
                  set({ stage: stage as OrderQuery["stage"] })
                }
              />
              <Filter
                label="روش ارسال"
                value={query.shipping}
                values={(result.data?.shippingMethods ?? []).map(
                  ([value, label]) => ({ value, label }),
                )}
                onChange={(shipping) => set({ shipping })}
              />
              {queue && (
                <Filter
                  label="دسته صف"
                  value={query.lane}
                  values={options(laneLabels)}
                  onChange={(lane) => set({ lane: lane as OrderQuery["lane"] })}
                />
              )}
              <Input
                type="date"
                aria-label="از تاریخ سفارش UTC"
                value={query.from?.slice(0, 10) ?? ""}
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
                aria-label="تا تاریخ سفارش UTC"
                value={query.to?.slice(0, 10) ?? ""}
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
                label="مرتب‌سازی سفارش‌ها"
                value={(query.oldest ?? queue) ? "old" : "new"}
                choices={options({ new: "جدیدترین", old: "قدیمی‌ترین" })}
                onChange={(value) => set({ oldest: value === "old" })}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (search) refreshSearchKey();
                  setQuery({ queue });
                }}
              >
                پاک کردن فیلترها
              </Button>
            </div>
          ),
        }}
        isLoading={result.isPending}
        isError={result.isError}
        errorDescription={orderError(result.error)}
        onRetry={() => void result.refetch()}
        emptyTitle="سفارشی برای این فیلترها یافت نشد"
      />
    </div>
  );
}

export function ShipmentsPage() {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [query, setQuery] = useState<ShipmentQuery>({});
  const instance = useId();
  const [searchRevision, refreshSearchKey] = useReducer(
    (current: number) => current + 1,
    0,
  );
  const { search, ...filters } = query;
  const result = useQuery({
    queryKey: [
      ...orderKey,
      "shipments",
      actor?.id,
      instance,
      searchRevision,
      filters,
    ],
    gcTime: 30_000,
    queryFn: () => orders.shipments(actor, query),
    enabled: can(p.ordersRead) && can(p.shipmentsRead),
  });
  const [selected, setSelected] = useState<
    NonNullable<typeof result.data>["items"][number] | null
  >(null);
  const set = (patch: Partial<ShipmentQuery>) => {
    if ("search" in patch && patch.search !== search) refreshSearchKey();
    setQuery({ ...query, page: 1, ...patch });
  };
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <h1 className="text-xl font-bold">مرسوله‌ها</h1>
      <p className="text-sm text-muted-foreground">
        اطلاعات ثبت‌شدهٔ ارسال. اتصال حمل‌ونقل واقعی فعال نیست.
      </p>
      <DataGrid
        data={result.data?.items ?? []}
        getRowId={(row) => row.id}
        columns={[
          {
            id: "shipment",
            header: "مرسوله",
            cell: ({ row }) => <bdi>{row.original.number}</bdi>,
          },
          {
            id: "order",
            header: "سفارش",
            cell: ({ row }) => (
              <Link className="underline" href={hrefFor(row.original.orderId)}>
                <bdi>{row.original.orderNumber}</bdi>
              </Link>
            ),
          },
          {
            id: "carrier",
            header: "حمل‌کننده",
            cell: ({ row }) => row.original.carrier ?? "نامشخص",
          },
          {
            id: "tracking",
            header: "کد رهگیری",
            cell: ({ row }) => <bdi>{row.original.tracking ?? "نامشخص"}</bdi>,
          },
          {
            id: "status",
            header: "وضعیت",
            cell: ({ row }) => stageLabels[row.original.status],
          },
          {
            id: "sent",
            header: "ارسال",
            cell: ({ row }) => when(row.original.shippedAt),
          },
          {
            id: "delivered",
            header: "تحویل",
            cell: ({ row }) => when(row.original.deliveredAt),
          },
          {
            id: "actions",
            header: "عملیات",
            cell: ({ row }) => (
              <Button variant="link" onClick={() => setSelected(row.original)}>
                مشاهدهٔ مرسوله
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
                aria-label="جستجوی مرسوله"
                value={query.search ?? ""}
                placeholder="شماره سفارش یا رهگیری"
                onChange={(event) => set({ search: event.target.value })}
                className="sm:w-52"
              />
              <Filter
                label="حمل‌کننده"
                value={query.carrier}
                values={(result.data?.carriers ?? []).map((value) => ({
                  value,
                  label: value,
                }))}
                onChange={(carrier) => set({ carrier })}
              />
              <Filter
                label="وضعیت مرسوله"
                value={query.status}
                values={options({ shipped: "ارسال‌شده", delivered: "تحویل‌شده" })}
                onChange={(status) =>
                  set({ status: status as ShipmentQuery["status"] })
                }
              />
              <Input
                type="date"
                aria-label="از تاریخ ارسال UTC"
                value={query.from?.slice(0, 10) ?? ""}
                onChange={(e) =>
                  set({
                    from: e.target.value
                      ? `${e.target.value}T00:00:00.000Z`
                      : undefined,
                  })
                }
                className="w-36"
              />
              <Input
                type="date"
                aria-label="تا تاریخ ارسال UTC"
                value={query.to?.slice(0, 10) ?? ""}
                onChange={(e) =>
                  set({
                    to: e.target.value
                      ? `${e.target.value}T23:59:59.999Z`
                      : undefined,
                  })
                }
                className="w-36"
              />
            </div>
          ),
        }}
        isLoading={result.isPending}
        isError={result.isError}
        errorDescription={orderError(result.error)}
        onRetry={() => void result.refetch()}
        emptyTitle="مرسوله‌ای یافت نشد"
      />
      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>جزئیات مرسوله</DialogTitle>
            <DialogDescription>
              <bdi>{selected?.number}</bdi>
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-2 break-words text-sm">
              <p>
                {selected.method ?? "ارسال نامشخص"} ·{" "}
                {selected.carrier ?? "حمل‌کننده نامشخص"}
              </p>
              <p>
                کد رهگیری: <bdi>{selected.tracking ?? "نامشخص"}</bdi>
              </p>
              <p>
                ارسال: {when(selected.shippedAt)} · تحویل:{" "}
                {when(selected.deliveredAt)}
              </p>
              <Button variant="outline" asChild>
                <Link href={hrefFor(selected.orderId)}>بازکردن سفارش</Link>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
