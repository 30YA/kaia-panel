"use client";

import { useQuery } from "@tanstack/react-query";
import { ImageOff } from "lucide-react";
import { useState } from "react";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Toaster } from "@/shared/components/ui/sonner";
import {
  Choice,
  Field,
  mediaKey,
  productKey,
  useCatalogActor,
  useCatalogCommand,
} from "../products/components/catalog-ui";
import type { MediaAsset, TaxonomyKind } from "../products/model";
import { products } from "../products/service";
import {
  inspectImage,
  previewUrl,
  releasePreview,
  setPreview,
} from "./local-preview";

export function MediaThumbnail({
  assetId,
  alt,
}: {
  assetId?: string | null;
  alt?: string;
}) {
  const preview = assetId && previewUrl(assetId);
  return preview ? (
    // biome-ignore lint/performance/noImgElement: This image is a local object URL, outside Next image optimization.
    <img
      src={preview}
      alt={alt ?? ""}
      className="size-16 rounded border object-contain"
    />
  ) : (
    <span
      className="inline-flex size-10 items-center justify-center rounded border text-muted-foreground"
      title={alt || "پیش‌نمایش موجود نیست"}
    >
      <ImageOff aria-hidden="true" size={18} />
      <span className="sr-only">پیش‌نمایش موجود نیست</span>
    </span>
  );
}

export function MediaLibrary() {
  const actor = useCatalogActor();
  return actor ? (
    <MediaWorkspace key={JSON.stringify([actor.id, actor.permissions])} />
  ) : null;
}

function MediaWorkspace() {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const task = useCatalogCommand();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [file, setFile] = useState<File | null>(null);
  const [alt, setAlt] = useState("");
  const [dialog, setDialog] = useState<"new" | "edit" | null>(null);
  const [selected, setSelected] = useState<MediaAsset | null>(null);
  const [name, setName] = useState("");
  const [archive, setArchive] = useState<
    (MediaAsset & { usageCount: number | null }) | null
  >(null);
  const [details, setDetails] = useState<MediaAsset | null>(null);
  const list = useQuery({
    queryKey: [...mediaKey, actor?.id, search, status],
    queryFn: () =>
      products.listMedia(
        actor,
        search,
        status === "active" || status === "archived" ? status : undefined,
      ),
  });
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">رسانه‌ها</h1>
          <p className="text-sm text-muted-foreground">
            دارایی‌های مرجع و پیش‌نمایش محلی تصاویر کاتالوگ
          </p>
        </div>
        {can(p.mediaUpload) && (
          <Button
            onClick={() => {
              setFile(null);
              setAlt("");
              setDialog("new");
            }}
          >
            تصویر محلی جدید
          </Button>
        )}
      </div>
      <DataGrid
        data={list.data ?? []}
        getRowId={(row) => row.id}
        columns={[
          {
            id: "image",
            header: "تصویر",
            cell: ({ row }) => (
              <MediaThumbnail
                assetId={row.original.id}
                alt={row.original.alt}
              />
            ),
          },
          {
            accessorKey: "name",
            header: "نام",
            cell: ({ row }) => (
              <Button variant="link" onClick={() => setDetails(row.original)}>
                {row.original.name}
              </Button>
            ),
          },
          { accessorKey: "alt", header: "متن جایگزین" },
          {
            id: "usage",
            header: "وابستگی",
            cell: ({ row }) => row.original.usageCount ?? "نامشخص",
          },
          {
            id: "status",
            header: "وضعیت",
            cell: ({ row }) =>
              row.original.status === "active" ? "فعال" : "آرشیوشده",
          },
          {
            id: "actions",
            header: "عملیات",
            cell: ({ row }) =>
              row.original.status === "active" && (
                <div className="flex gap-2">
                  {can(p.mediaUpdate) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelected(row.original);
                        setName(row.original.name);
                        setAlt(row.original.alt);
                        setDialog("edit");
                      }}
                    >
                      ویرایش
                    </Button>
                  )}
                  {can(p.mediaDelete) && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setArchive(row.original)}
                    >
                      آرشیو
                    </Button>
                  )}
                </div>
              ),
          },
        ]}
        enableSearch={false}
        enableSelection={false}
        enableColumnFilters={false}
        enableExport={false}
        toolbar={{
          startContent: (
            <div className="flex flex-wrap gap-2">
              <Input
                aria-label="جستجوی رسانه"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <Choice
                label="وضعیت رسانه"
                value={status}
                onChange={setStatus}
                choices={[
                  { value: "all", label: "همه" },
                  { value: "active", label: "فعال" },
                  { value: "archived", label: "آرشیوشده" },
                ]}
              />
            </div>
          ),
        }}
        isLoading={list.isPending}
        isError={list.isError}
        onRetry={() => void list.refetch()}
        emptyTitle={search ? "نتیجه‌ای یافت نشد" : "رسانه‌ای ثبت نشده است"}
      />
      {task.error && (
        <p role="alert" className="text-destructive">
          {task.error}
        </p>
      )}
      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open && !task.pending) setDialog(null);
        }}
      >
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>
              {dialog === "new" ? "تصویر محلی جدید" : "ویرایش رسانه"}
            </DialogTitle>
            <DialogDescription>
              فایل روی سرور ذخیره نمی‌شود. پیش‌نمایش محلی با بازخوانی صفحه از بین
              می‌رود.
            </DialogDescription>
          </DialogHeader>
          {dialog === "new" ? (
            <div className="grid gap-1">
              <Label htmlFor="catalog-file">
                فایل PNG، JPEG یا WebP تا ۵ مگابایت
              </Label>
              <Input
                id="catalog-file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={task.pending}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </div>
          ) : (
            <Field
              id="media-name"
              label="نام فایل"
              value={name}
              onChange={setName}
              disabled={task.pending}
            />
          )}
          <Field
            id="media-alt"
            label="متن جایگزین"
            value={alt}
            onChange={setAlt}
            disabled={task.pending}
          />
          {task.error && (
            <p role="alert" className="text-destructive">
              {task.error}
            </p>
          )}
          <Button
            disabled={task.pending || (dialog === "new" && !file)}
            onClick={() => {
              if (dialog === "new" && file)
                void task.run(
                  p.mediaUpload,
                  async (identity, current) => {
                    const metadata = await inspectImage(file);
                    if (!current()) return;
                    const asset = await products.createMedia(identity, {
                      ...metadata,
                      name: file.name,
                      alt,
                    });
                    if (current()) setPreview(asset.id, file);
                  },
                  () => setDialog(null),
                  [mediaKey, productKey],
                );
              if (dialog === "edit" && selected)
                void task.run(
                  p.mediaUpdate,
                  (identity) =>
                    products.updateMedia(
                      identity,
                      selected.id,
                      selected.revision,
                      { name, alt },
                    ),
                  () => setDialog(null),
                  [mediaKey, productKey],
                );
            }}
          >
            {task.pending ? "در حال ثبت" : "ذخیره"}
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog
        open={details !== null}
        onOpenChange={(open) => {
          if (!open) setDetails(null);
        }}
      >
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>{details?.name}</DialogTitle>
            <DialogDescription>{details?.alt}</DialogDescription>
          </DialogHeader>
          <MediaThumbnail assetId={details?.id} alt={details?.alt} />
          <p className="text-sm">
            {details?.width && details.height
              ? `${details.width} × ${details.height} پیکسل`
              : "ابعاد تصویر در مرجع ثبت نشده است."}
          </p>
          <p className="text-sm text-muted-foreground">
            {details?.source === "handoff"
              ? "فایل مرجع Storefront در این مخزن موجود نیست."
              : "پیش‌نمایش فقط در صفحهٔ فعلی مرورگر موجود است."}
          </p>
        </DialogContent>
      </Dialog>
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
              {archive?.usageCount === 0
                ? "این مورد از انتخاب‌های جدید خارج می‌شود."
                : "رسانه دارای وابستگی است یا تعداد ارجاع‌ها مشخص نیست."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            {archive?.usageCount === 0 && (
              <AlertDialogAction
                onClick={() =>
                  void task.run(
                    p.mediaDelete,
                    (identity) =>
                      products.archiveMedia(
                        identity,
                        archive.id,
                        archive.revision,
                      ),
                    () => releasePreview(archive.id),
                    [mediaKey, productKey],
                  )
                }
              >
                آرشیو
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function TaxonomyMediaDialog({
  kind,
  id,
  label,
  selected,
  onClose,
}: {
  kind: TaxonomyKind;
  id: string;
  label: string;
  selected?: string;
  onClose: () => void;
}) {
  const actor = useCatalogActor();
  const task = useCatalogCommand();
  const list = useQuery({
    queryKey: [...mediaKey, actor?.id, "active"],
    queryFn: () => products.listMedia(actor, "", "active"),
  });
  const [assetId, setAssetId] = useState(selected ?? "none");
  const permission =
    kind === "categories" ? p.categoriesUpdate : p.collectionsUpdate;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !task.pending) onClose();
      }}
    >
      <DialogContent dir="rtl">
        <DialogHeader>
          <DialogTitle>تصویر «{label}»</DialogTitle>
          <DialogDescription>
            تصویر را از کتابخانهٔ مشترک انتخاب کنید.
          </DialogDescription>
        </DialogHeader>
        {list.isError ? (
          <Button variant="outline" onClick={() => void list.refetch()}>
            تلاش دوباره
          </Button>
        ) : (
          <Choice
            label="دارایی رسانه‌ای"
            value={assetId}
            onChange={setAssetId}
            disabled={list.isPending || task.pending}
            choices={[
              { value: "none", label: "بدون تصویر" },
              ...(list.data ?? []).map((asset) => ({
                value: asset.id,
                label: asset.name,
              })),
            ]}
          />
        )}
        <MediaThumbnail assetId={assetId} />
        {task.error && (
          <p role="alert" className="text-destructive">
            {task.error}
          </p>
        )}
        <Button
          disabled={list.isPending || list.isError || task.pending}
          onClick={() =>
            void task.run(
              permission,
              (identity) =>
                products.assignTaxonomyMedia(
                  identity,
                  kind,
                  id,
                  assetId === "none" ? null : assetId,
                ),
              onClose,
              [["admin-catalog", kind], productKey, mediaKey],
            )
          }
        >
          ذخیره تصویر
        </Button>
      </DialogContent>
    </Dialog>
  );
}
