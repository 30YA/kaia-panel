"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { formatPersianDate, formatPersianNumber } from "@/core/utils/persian";
import { PermissionGate } from "@/features/auth/authorization/PermissionGate";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import {
  ProductStockSummary,
  useProductInventory,
} from "@/features/inventory/components/ProductInventory";
import { MediaThumbnail } from "@/features/media/MediaUi";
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
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Toaster } from "@/shared/components/ui/sonner";
import type { Product } from "../model";
import { type ProductQuery, products } from "../service";
import {
  Choice,
  catalogDependencies,
  PriceLabel,
  productKey,
  statusLabels,
  useCatalogActor,
  useCatalogCommand,
  useCatalogReferences,
} from "./catalog-ui";

export function ProductList() {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const task = useCatalogCommand();
  const [archive, setArchive] = useState<Product | null>(null);
  const refs = useCatalogReferences(actor);
  const params = useSearchParams();
  const state = params.get("status");
  const sort = params.get("sort");
  const query: ProductQuery = {
    search: params.get("search") ?? "",
    categoryId: params.get("category") ?? undefined,
    collectionId: params.get("collection") ?? undefined,
    status:
      state === "draft" || state === "published" || state === "archived"
        ? state
        : undefined,
    page: Number(params.get("page")) || 1,
    pageSize: Number(params.get("pageSize")) || 10,
    sort: sort === "name" || sort === "price" ? sort : "updatedAt",
  };
  const list = useQuery({
    queryKey: [...productKey, actor?.id, query],
    queryFn: () => products.list(actor, query),
  });
  const stocks = useProductInventory(
    list.data?.items.map(({ id }) => id) ?? [],
  );
  function update(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const search = next.toString();
    window.history.replaceState(
      null,
      "",
      search ? `/products?${search}` : "/products",
    );
  }
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      {task.error && (
        <p role="alert" className="text-sm text-destructive">
          {task.error}
        </p>
      )}
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">محصولات</h1>
          <p className="text-sm text-muted-foreground">
            اطلاعات کاتالوگ، تنوع‌ها و وضعیت انتشار را بررسی کنید.
          </p>
        </div>
        <PermissionGate
          policy={{ mode: "single", permission: p.productsCreate }}
        >
          <Button asChild>
            <Link href="/products/new">محصول جدید</Link>
          </Button>
        </PermissionGate>
      </div>
      <DataGrid
        data={list.data?.items ?? []}
        getRowId={(row) => row.id}
        columns={[
          {
            id: "image",
            header: "تصویر",
            cell: ({ row }) => (
              <MediaThumbnail assetId={row.original.media.primaryId} />
            ),
          },
          {
            accessorKey: "name",
            header: "محصول",
            cell: ({ row }) => (
              <Link
                className="font-medium underline-offset-4 hover:underline"
                href={`/products/${encodeURIComponent(row.original.id)}`}
              >
                {row.original.name}
              </Link>
            ),
          },
          {
            accessorKey: "slug",
            header: "اسلاگ",
            cell: ({ row }) => <bdi dir="ltr">{row.original.slug}</bdi>,
          },
          {
            id: "category",
            header: "دسته‌بندی",
            cell: ({ row }) =>
              refs.data?.categories.find(
                (item) => item.id === row.original.categoryId,
              )?.name ?? row.original.categoryId,
          },
          {
            id: "collections",
            header: "کالکشن‌ها",
            cell: ({ row }) =>
              row.original.collectionIds
                .map(
                  (id) =>
                    refs.data?.collections.find((item) => item.id === id)
                      ?.name ?? id,
                )
                .join("، ") || "—",
          },
          {
            id: "status",
            header: "وضعیت",
            cell: ({ row }) => (
              <Badge variant="outline">
                {statusLabels[row.original.status]}
              </Badge>
            ),
          },
          {
            id: "price",
            header: "قیمت",
            cell: ({ row }) => <PriceLabel product={row.original} />,
          },
          {
            id: "variants",
            header: "تنوع",
            cell: ({ row }) =>
              formatPersianNumber(row.original.variants.length),
          },
          {
            id: "inventory",
            header: "موجودی",
            cell: ({ row }) =>
              can(p.inventoryRead) ? (
                <ProductStockSummary
                  rows={stocks.data?.filter(
                    (item) => item.productId === row.original.id,
                  )}
                />
              ) : (
                "—"
              ),
          },
          {
            id: "updatedAt",
            header: "آخرین ویرایش",
            cell: ({ row }) =>
              row.original.updatedAt
                ? formatPersianDate(row.original.updatedAt)
                : "—",
          },
          {
            id: "actions",
            header: "عملیات",
            cell: ({ row }) => {
              const item = row.original;
              const href = `/products/${encodeURIComponent(item.id)}`;
              return (
                <div className="flex flex-wrap gap-2">
                  <Link className="underline" href={href}>
                    {can(p.productsUpdate) && item.status !== "archived"
                      ? "ویرایش"
                      : "مشاهده"}
                  </Link>
                  <Link className="underline" href={`${href}/preview`}>
                    پیش‌نمایش
                  </Link>
                  {can(p.productsPublish) && item.status === "draft" && (
                    <Link
                      className="underline"
                      href={`${href}?section=publication`}
                    >
                      بررسی انتشار
                    </Link>
                  )}
                  {can(p.productsArchive) && item.status !== "archived" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setArchive(item)}
                    >
                      آرشیو
                    </Button>
                  )}
                </div>
              );
            },
          },
        ]}
        serverSide
        totalRows={list.data?.total ?? 0}
        pageIndex={(list.data?.page ?? 1) - 1}
        pageSize={list.data?.pageSize ?? 10}
        onPaginationChange={({ pageIndex, pageSize }) =>
          update({
            page: pageIndex ? String(pageIndex + 1) : undefined,
            pageSize: String(pageSize),
          })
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
                aria-label="جستجوی محصول یا SKU"
                placeholder="نام، اسلاگ یا SKU"
                value={query.search}
                maxLength={100}
                onChange={(event) =>
                  update({ search: event.target.value, page: undefined })
                }
                className="sm:w-56"
              />
              <Choice
                label="فیلتر دسته‌بندی"
                value={query.categoryId ?? "all"}
                choices={[
                  { value: "all", label: "همهٔ دسته‌بندی‌ها" },
                  ...(refs.data?.categories ?? []).map(({ id, name }) => ({
                    value: id,
                    label: name,
                  })),
                ]}
                onChange={(value) =>
                  update({
                    category: value === "all" ? undefined : value,
                    page: undefined,
                  })
                }
              />
              <Choice
                label="فیلتر کالکشن"
                value={query.collectionId ?? "all"}
                choices={[
                  { value: "all", label: "همهٔ کالکشن‌ها" },
                  ...(refs.data?.collections ?? []).map(({ id, name }) => ({
                    value: id,
                    label: name,
                  })),
                ]}
                onChange={(value) =>
                  update({
                    collection: value === "all" ? undefined : value,
                    page: undefined,
                  })
                }
              />
              <Choice
                label="فیلتر وضعیت"
                value={query.status ?? "all"}
                choices={[
                  { value: "all", label: "همهٔ وضعیت‌ها" },
                  ...Object.entries(statusLabels).map(([value, label]) => ({
                    value,
                    label,
                  })),
                ]}
                onChange={(value) =>
                  update({
                    status: value === "all" ? undefined : value,
                    page: undefined,
                  })
                }
              />
              <Choice
                label="مرتب‌سازی"
                value={query.sort}
                choices={[
                  { value: "updatedAt", label: "آخرین ویرایش" },
                  { value: "name", label: "نام" },
                  { value: "price", label: "قیمت" },
                ]}
                onChange={(value) => update({ sort: value, page: undefined })}
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  update({
                    search: undefined,
                    category: undefined,
                    collection: undefined,
                    status: undefined,
                    sort: undefined,
                    page: undefined,
                  })
                }
              >
                پاک کردن فیلترها
              </Button>
            </div>
          ),
        }}
        isLoading={list.isPending}
        isError={list.isError || refs.isError}
        onRetry={() => {
          void list.refetch();
          void refs.refetch();
        }}
        emptyTitle={
          query.search || query.categoryId || query.collectionId || query.status
            ? "نتیجه‌ای یافت نشد"
            : "محصولی ثبت نشده است"
        }
      />
      <AlertDialog
        open={archive !== null}
        onOpenChange={(open) => {
          if (!open) setArchive(null);
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>آرشیو «{archive?.name}»</AlertDialogTitle>
            <AlertDialogDescription>
              {archive &&
                `وضعیت فعلی: ${statusLabels[archive.status]}. نمایش محصول متوقف می‌شود. شناسه، تنوع‌ها، SKU و رسانه‌های مشترک حفظ می‌شوند.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            {archive && (
              <AlertDialogAction
                disabled={task.pending}
                onClick={() =>
                  void task.run(
                    p.productsArchive,
                    (actor) =>
                      products.archive(actor, archive.id, archive.revision),
                    undefined,
                    catalogDependencies,
                  )
                }
              >
                تأیید آرشیو
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
