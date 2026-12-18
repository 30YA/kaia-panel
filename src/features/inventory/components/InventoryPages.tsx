"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { formatPersianDate } from "@/core/utils/persian";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { MediaThumbnail } from "@/features/media/MediaUi";
import {
  Choice,
  statusLabels,
  useCatalogActor,
} from "@/features/products/components/catalog-ui";
import { DataGrid } from "@/shared/components/data-grid/data-grid";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Toaster } from "@/shared/components/ui/sonner";
import { type InventoryQuery, type InventoryRow, inventory } from "../service";
import { CountHistory } from "./CountPages";
import { MovementHistory, ReservationHistory } from "./HistoryPages";
import {
  InventoryQueryState,
  inventoryKey,
  number,
  options,
  StockBadge,
  stockLabels,
} from "./inventory-ui";
import { type StockAction, StockForm, stockActions } from "./StockForm";

export const inventoryHref = (id: string) =>
  `/inventory/${encodeURIComponent(id)}`;

function stockColumns() {
  return [
    {
      id: "image",
      header: "تصویر",
      cell: ({ row }: { row: { original: InventoryRow } }) => (
        <MediaThumbnail assetId={row.original.imageId} />
      ),
    },
    {
      accessorKey: "productName",
      header: "محصول",
      cell: ({ row }: { row: { original: InventoryRow } }) => (
        <Link
          className="underline"
          href={inventoryHref(row.original.variantId)}
        >
          {row.original.productName}
        </Link>
      ),
    },
    { accessorKey: "color", header: "رنگ" },
    {
      accessorKey: "size",
      header: "سایز",
      cell: ({ row }: { row: { original: InventoryRow } }) => (
        <bdi>{row.original.size}</bdi>
      ),
    },
    {
      accessorKey: "sku",
      header: "SKU",
      cell: ({ row }: { row: { original: InventoryRow } }) => (
        <bdi dir="ltr">{row.original.sku}</bdi>
      ),
    },
    {
      id: "physical",
      header: "فیزیکی",
      cell: ({ row }: { row: { original: InventoryRow } }) =>
        number(row.original.record?.onHand),
    },
    {
      id: "held",
      header: "رزروشده",
      cell: ({ row }: { row: { original: InventoryRow } }) =>
        number(row.original.record?.reserved),
    },
    {
      id: "available",
      header: "قابل فروش",
      cell: ({ row }: { row: { original: InventoryRow } }) =>
        number(row.original.available),
    },
    {
      id: "threshold",
      header: "آستانه",
      cell: ({ row }: { row: { original: InventoryRow } }) =>
        row.original.record?.threshold == null
          ? "—"
          : number(row.original.record.threshold),
    },
    {
      id: "stock",
      header: "وضعیت موجودی",
      cell: ({ row }: { row: { original: InventoryRow } }) => (
        <StockBadge status={row.original.stockStatus} />
      ),
    },
    {
      id: "lifecycle",
      header: "انتشار / تنوع",
      cell: ({ row }: { row: { original: InventoryRow } }) =>
        `${statusLabels[row.original.productStatus]} / ${row.original.variantStatus === "active" ? "فعال" : "آرشیوشده"}`,
    },
    {
      id: "updated",
      header: "آخرین تغییر",
      cell: ({ row }: { row: { original: InventoryRow } }) =>
        row.original.record
          ? formatPersianDate(row.original.record.updatedAt)
          : "—",
    },
  ];
}

const all = { value: "all", label: "همه" };

export function InventoryPage() {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [query, setQuery] = useState<InventoryQuery>({});
  const result = useQuery({
    queryKey: [...inventoryKey, "list", actor?.id, query],
    queryFn: () => inventory.list(actor, query),
    enabled: can(p.inventoryRead),
  });
  const refs = useQuery({
    queryKey: [...inventoryKey, "refs", actor?.id],
    queryFn: () => inventory.references(actor),
    enabled: can(p.inventoryRead),
  });
  const patch = (change: Partial<InventoryQuery>) =>
    setQuery({ ...query, page: 1, ...change });
  const metrics = result.data?.overview;
  const variants = refs.data?.variants ?? [];
  const filter = (
    label: string,
    value: string | undefined,
    values: readonly { value: string; label: string }[],
    select: (value: string | undefined) => void,
  ) => (
    <Choice
      label={label}
      value={value ?? "all"}
      choices={[all, ...values]}
      onChange={(value) => select(value === "all" ? undefined : value)}
    />
  );
  const alive = (row: InventoryRow) =>
    row.productStatus !== "archived" &&
    row.variantStatus === "active" &&
    !row.inconsistent;
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <h1 className="text-xl font-bold">مدیریت موجودی</h1>
      <p className="text-sm text-muted-foreground">
        نمای آزمایشی تنوع‌های فعالِ محصولات غیرآرشیوی. مجموع تعدادها فقط رکوردهای
        معتبر را پوشش می‌دهد.
      </p>
      {metrics && (
        <dl className="grid grid-cols-2 gap-3 rounded-lg border p-4 text-sm sm:grid-cols-4">
          {Object.entries({
            "تنوع‌های ثبت‌شده": metrics.tracked,
            فیزیکی: metrics.onHand,
            رزروشده: metrics.reserved,
            "قابل فروش": metrics.available,
            کم‌موجود: metrics.low,
            ناموجود: metrics.out,
            نامشخص: metrics.unknown,
          }).map(([label, amount]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="font-semibold">{number(amount)}</dd>
            </div>
          ))}
        </dl>
      )}
      <DataGrid
        data={result.data?.items ?? []}
        getRowId={(row) => row.variantId}
        columns={[
          ...stockColumns(),
          {
            id: "actions",
            header: "عملیات",
            cell: ({ row: { original: item } }) => (
              <div className="flex flex-wrap gap-2">
                <Link
                  className="underline"
                  href={inventoryHref(item.variantId)}
                >
                  جزئیات
                </Link>
                {can(p.inventoryHistoryRead) && (
                  <Link
                    className="underline"
                    href={`/inventory/movements?variant=${encodeURIComponent(item.variantId)}`}
                  >
                    گردش
                  </Link>
                )}
                {alive(item) &&
                  (
                    Object.entries(stockActions) as [
                      StockAction,
                      (typeof stockActions)[StockAction],
                    ][]
                  ).map(([action, info]) =>
                    can(info.permission) &&
                    (action === "receive" || item.record) ? (
                      <Link
                        key={action}
                        className="underline"
                        href={`${inventoryHref(item.variantId)}?action=${action}`}
                      >
                        {info.label}
                      </Link>
                    ) : null,
                  )}
              </div>
            ),
          },
        ]}
        serverSide
        totalRows={result.data?.total ?? 0}
        pageIndex={(result.data?.page ?? 1) - 1}
        pageSize={result.data?.pageSize ?? 10}
        onPaginationChange={({ pageIndex, pageSize }) =>
          patch({ page: pageIndex + 1, pageSize })
        }
        enableSelection={false}
        enableColumnFilters={false}
        enableExport={false}
        enableSorting={false}
        enableSearch={false}
        toolbar={{
          startContent: (
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="جستجوی موجودی"
                placeholder="نام محصول یا SKU"
                value={query.search ?? ""}
                onChange={(event) => patch({ search: event.target.value })}
                className="sm:w-52"
              />
              {filter(
                "محصول",
                query.productId,
                [
                  ...new Map(
                    variants.map((row) => [row.productId, row.productName]),
                  ),
                ].map(([value, label]) => ({ value, label })),
                (productId) => patch({ productId }),
              )}
              {filter(
                "دسته‌بندی",
                query.categoryId,
                (refs.data?.categories ?? []).map(([value, label]) => ({
                  value,
                  label,
                })),
                (categoryId) => patch({ categoryId }),
              )}
              {filter(
                "کالکشن",
                query.collectionId,
                (refs.data?.collections ?? []).map(([value, label]) => ({
                  value,
                  label,
                })),
                (collectionId) => patch({ collectionId }),
              )}
              {filter(
                "رنگ",
                query.colorId,
                [
                  ...new Map(variants.map((row) => [row.colorId, row.color])),
                ].map(([value, label]) => ({ value, label })),
                (colorId) => patch({ colorId }),
              )}
              {filter(
                "سایز",
                query.sizeId,
                [...new Map(variants.map((row) => [row.sizeId, row.size]))].map(
                  ([value, label]) => ({ value, label }),
                ),
                (sizeId) => patch({ sizeId }),
              )}
              {filter(
                "وضعیت موجودی",
                query.status,
                options(stockLabels),
                (status) =>
                  patch({ status: status as InventoryQuery["status"] }),
              )}
              {filter(
                "وضعیت محصول",
                query.productStatus,
                options(statusLabels),
                (productStatus) =>
                  patch({
                    productStatus:
                      productStatus as InventoryQuery["productStatus"],
                  }),
              )}
              {filter(
                "وضعیت تنوع",
                query.variantStatus,
                options({ active: "فعال", archived: "آرشیوشده" }),
                (variantStatus) =>
                  patch({
                    variantStatus:
                      variantStatus as InventoryQuery["variantStatus"],
                  }),
              )}
              <Choice
                label="مرتب‌سازی"
                value={query.sort ?? "sku"}
                choices={options({
                  sku: "SKU",
                  available: "تعداد قابل فروش",
                  updated: "آخرین تغییر",
                })}
                onChange={(sort) =>
                  patch({ sort: sort as InventoryQuery["sort"] })
                }
              />
              <Button size="sm" variant="outline" onClick={() => setQuery({})}>
                پاک کردن فیلترها
              </Button>
            </div>
          ),
        }}
        isLoading={result.isPending}
        isError={result.isError || refs.isError}
        onRetry={() => {
          void result.refetch();
          void refs.refetch();
        }}
        emptyTitle={
          Object.values(query).some(Boolean)
            ? "نتیجه‌ای یافت نشد"
            : "تنوعی برای مدیریت موجودی وجود ندارد"
        }
      />
    </div>
  );
}

export function InventoryDetail({
  variantId,
  initialAction,
}: {
  variantId: string;
  initialAction?: string;
}) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const [action, setAction] = useState<StockAction | null>(
    initialAction === "receive" ||
      initialAction === "adjust" ||
      initialAction === "threshold"
      ? initialAction
      : null,
  );
  const [history, setHistory] = useState("");
  const result = useQuery({
    queryKey: [...inventoryKey, "detail", actor?.id, variantId],
    queryFn: () => inventory.get(actor, variantId),
    enabled: can(p.inventoryRead),
  });
  const row = result.data;
  if (!row || result.isError)
    return (
      <InventoryQueryState
        pending={result.isPending}
        error={result.error}
        retry={() => void result.refetch()}
      />
    );
  const open = (value: StockAction) =>
    can(stockActions[value].permission) &&
    row.productStatus !== "archived" &&
    row.variantStatus !== "archived" &&
    !row.inconsistent &&
    (value === "receive" || row.record);
  return (
    <div className="mx-auto max-w-6xl min-w-0 space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      <h1 className="text-xl font-bold">موجودی «{row.productName}»</h1>
      <p className="text-sm">
        {row.color} · {row.size} · <bdi dir="ltr">{row.sku}</bdi> ·{" "}
        {statusLabels[row.productStatus]} /{" "}
        {row.variantStatus === "active" ? "تنوع فعال" : "تنوع آرشیوشده"}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild>
          <Link href="/inventory">بازگشت به موجودی</Link>
        </Button>
        {can(p.productsRead) && (
          <Button variant="outline" asChild>
            <Link href={`/products/${encodeURIComponent(row.productId)}`}>
              مشاهده محصول
            </Link>
          </Button>
        )}
        {(Object.keys(stockActions) as StockAction[]).map(
          (value) =>
            open(value) && (
              <Button key={value} onClick={() => setAction(value)}>
                {stockActions[value].label}
              </Button>
            ),
        )}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>
            خلاصهٔ موجودی <StockBadge status={row.stockStatus} />
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p>
            فیزیکی: {number(row.record?.onHand)} · رزروشده:{" "}
            {number(row.record?.reserved)} · قابل فروش: {number(row.available)}
          </p>
          <p>
            آستانه:{" "}
            {row.record?.threshold == null
              ? "تنظیم نشده"
              : number(row.record.threshold)}{" "}
            · نسخه: {number(row.record?.version)}
          </p>
          <p>
            آخرین تغییر:{" "}
            {row.record ? formatPersianDate(row.record.updatedAt) : "—"}
          </p>
          {!row.record && (
            <p>
              موجودی هنوز ثبت نشده است. نخستین ورود، موجودی آغازین را ثبت می‌کند.
            </p>
          )}
          {row.inconsistent && (
            <p role="alert" className="text-destructive">
              جمع تعهدها با رکورد موجودی ناسازگار است. تغییر موجودی مسدود است.
            </p>
          )}
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-2">
        {can(p.inventoryHistoryRead) && (
          <Button
            variant={history === "moves" ? "secondary" : "outline"}
            onClick={() => setHistory("moves")}
          >
            گردش این تنوع
          </Button>
        )}
        {can(p.inventoryReservationsRead) && (
          <Button
            variant={history === "holds" ? "secondary" : "outline"}
            onClick={() => setHistory("holds")}
          >
            رزروهای این تنوع
          </Button>
        )}
        {can(p.inventoryCountsRead) && (
          <Button
            variant={history === "counts" ? "secondary" : "outline"}
            onClick={() => setHistory("counts")}
          >
            شمارش‌های این تنوع
          </Button>
        )}
      </div>
      {history === "moves" && can(p.inventoryHistoryRead) && (
        <MovementHistory variantId={variantId} />
      )}
      {history === "holds" && can(p.inventoryReservationsRead) && (
        <ReservationHistory variantId={variantId} />
      )}
      {history === "counts" && can(p.inventoryCountsRead) && (
        <CountHistory variantId={variantId} />
      )}
      {action && open(action) && (
        <StockForm
          key={action}
          action={action}
          row={row}
          close={() => setAction(null)}
          refresh={() => void result.refetch()}
        />
      )}
    </div>
  );
}
