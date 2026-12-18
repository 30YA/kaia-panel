"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { formatPersianDate, formatPersianNumber } from "@/core/utils/persian";
import { captureSessionCache } from "@/core/utils/session-cache";
import { getAccessIdentity } from "@/features/auth/authorization/access";
import { PermissionGate } from "@/features/auth/authorization/PermissionGate";
import type { Permission } from "@/features/auth/authorization/permissions";
import { permissions } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { useAdminAuth } from "@/features/auth/components/AuthProvider";
import type { AdminIdentity } from "@/features/auth/types";
import { MediaThumbnail, TaxonomyMediaDialog } from "@/features/media/MediaUi";
import { URL_KEYS } from "@/shared/components/data-grid/constants/data-grid.constants";
import { DataGrid } from "@/shared/components/data-grid/data-grid";
import type { DataGridColumnDef } from "@/shared/components/data-grid/types";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Toaster } from "@/shared/components/ui/sonner";
import {
  CatalogError,
  type CatalogErrorCode,
  type CatalogPolicy,
  type CatalogService,
} from "../mock-store";
import {
  type CatalogFields,
  type CatalogQuery,
  type CatalogRow,
  type CatalogStatus,
  catalogPageSizes,
} from "../model";
import { CatalogForm } from "./CatalogForm";

type CatalogEntity<S extends CatalogStatus> = Omit<
  CatalogRow<S>,
  "publishedAt"
> & { publishedAt?: string | null };
type CatalogConfig<S extends CatalogStatus, T extends CatalogEntity<S>> = {
  key: "categories" | "collections";
  title: string;
  singular: string;
  description: string;
  statuses: readonly S[];
  policy: CatalogPolicy;
  schema: ZodType<CatalogFields>;
  service: CatalogService<S, T>;
  publication?: {
    permission: Permission;
    run: (
      actor: AdminIdentity | null,
      id: string,
      revision: number,
    ) => Promise<T>;
  };
};

const statusLabel: Record<CatalogStatus | "all", string> = {
  all: "همهٔ وضعیت‌ها",
  active: "فعال",
  archived: "آرشیوشده",
  draft: "پیش‌نویس",
  published: "منتشرشده",
};
const sorts = [
  {
    key: "sortOrder:asc",
    sortBy: "sortOrder",
    direction: "asc",
    label: "ترتیب نمایش",
  },
  { key: "name:asc", sortBy: "name", direction: "asc", label: "نام" },
  {
    key: "updatedAt:desc",
    sortBy: "updatedAt",
    direction: "desc",
    label: "آخرین ویرایش",
  },
] as const;
const errorText: Record<CatalogErrorCode, string> = {
  FORBIDDEN: "مجوز لازم برای این عملیات را ندارید.",
  NOT_FOUND: "این مورد پیدا نشد.",
  VALIDATION_FAILED:
    "اطلاعات واردشده معتبر نیست. برای انتشار، تکمیل توضیحات لازم است.",
  DUPLICATE_SLUG: "این اسلاگ قبلاً استفاده شده است.",
  STALE_REVISION:
    "این مورد تغییر کرده است. فهرست را تازه‌سازی و آخرین نسخه را باز کنید.",
  INVALID_TRANSITION: "این عملیات در وضعیت فعلی مجاز نیست.",
  SLUG_LOCKED: "اسلاگِ مورد فعال یا منتشرشده را نمی‌توان تغییر داد.",
  LINKED_PRODUCTS: "فقط مواردی که محصول مرتبط ندارند قابل آرشیو هستند.",
  UNAVAILABLE: "داده‌های آزمایشی در دسترس نیستند.",
};

const emptyFields: CatalogFields = {
  name: "",
  slug: "",
  description: "",
  sortOrder: 0,
};

type DialogState<T> =
  | { kind: "create" }
  | { kind: "edit" | "archive" | "publish"; row: T };
type Command<T> = { dialog: DialogState<T>; fields?: CatalogFields };
const searchId = "catalog-search";

function getErrorMessage(error: unknown) {
  return error instanceof CatalogError
    ? errorText[error.code]
    : "عملیات انجام نشد. دوباره تلاش کنید.";
}

export function CatalogManager<
  S extends CatalogStatus,
  T extends CatalogEntity<S>,
>({ config }: { config: CatalogConfig<S, T> }) {
  const { state } = useAdminAuth();
  const identity = getAccessIdentity(state);
  if (!identity) return null;
  // Do not preserve form or mutation state across staff identities or effective grants.
  return (
    <CatalogWorkspace
      key={JSON.stringify([identity.id, [...identity.permissions].sort()])}
      config={config}
    />
  );
}

function CatalogWorkspace<S extends CatalogStatus, T extends CatalogEntity<S>>({
  config,
}: {
  config: CatalogConfig<S, T>;
}) {
  const { state } = useAdminAuth();
  const { can } = usePermissions();
  const actor = getAccessIdentity(state);
  const client = useQueryClient();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const [mediaTarget, setMediaTarget] = useState<T | null>(null);
  const [dialog, setDialog] = useState<DialogState<T> | null>(null);
  const [actionError, setActionError] = useState("");
  const [pending, setPending] = useState(false);
  const running = useRef(false);

  const search = (searchParams.get(URL_KEYS.search) ?? "").slice(0, 100);
  const status =
    config.statuses.find((value) => value === searchParams.get("status")) ??
    "all";
  const sortOption =
    sorts.find(
      ({ key }) =>
        key ===
        `${searchParams.get(URL_KEYS.sort)}:${searchParams.get(URL_KEYS.direction)}`,
    ) ?? sorts[0];
  const { sortBy, direction: sortDirection } = sortOption;
  const pageSize =
    catalogPageSizes.find(
      (value) => value === Number(searchParams.get(URL_KEYS.pageSize)),
    ) ?? 10;
  const rawPage = Number(searchParams.get(URL_KEYS.page));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const query: CatalogQuery<S> = {
    search,
    status,
    sortBy,
    sortDirection,
    page,
    pageSize,
  };
  const key = ["admin-catalog", config.key, actor?.id] as const;
  const list = useQuery({
    queryKey: [...key, "list", query],
    queryFn: () => config.service.list(actor, query),
    enabled: can(config.policy.read),
  });

  function changeParams(patch: Record<string, string | null>) {
    const params = new URLSearchParams(window.location.search);
    for (const [param, value] of Object.entries(patch)) {
      if (value) params.set(param, value);
      else params.delete(param);
    }
    const next = params.toString();
    window.history.replaceState(
      null,
      "",
      next ? `${pathname}?${next}` : pathname,
    );
  }

  const mutation = useMutation({
    mutationFn: async ({
      command,
      isCurrent,
    }: {
      command: Command<T>;
      isCurrent: () => boolean;
    }) => {
      if (!isCurrent()) throw new CatalogError("FORBIDDEN");
      const identity = getAccessIdentity(state);
      const target = command.dialog;
      if (target.kind === "create" && command.fields)
        return config.service.create(identity, command.fields);
      if (target.kind === "edit" && command.fields)
        return config.service.update(
          identity,
          target.row.id,
          target.row.revision,
          command.fields,
        );
      if (target.kind === "archive")
        return config.service.archive(
          identity,
          target.row.id,
          target.row.revision,
        );
      if (target.kind === "publish" && config.publication)
        return config.publication.run(
          identity,
          target.row.id,
          target.row.revision,
        );
      throw new CatalogError("VALIDATION_FAILED");
    },
  });

  async function submit(command: Command<T>) {
    if (running.current) return;
    const permission =
      command.dialog.kind === "publish"
        ? config.publication?.permission
        : config.policy[
            command.dialog.kind === "edit" ? "update" : command.dialog.kind
          ];
    if (!permission || !can(permission)) {
      setActionError(errorText.FORBIDDEN);
      return;
    }
    running.current = true;
    setPending(true);
    setActionError("");
    const isCurrent = captureSessionCache(client);
    try {
      await mutation.mutateAsync({ command, isCurrent });
      if (!isCurrent()) return;
      await Promise.all([
        client.invalidateQueries({ queryKey: key }),
        client.invalidateQueries({ queryKey: ["admin-products"] }),
        client.invalidateQueries({ queryKey: ["admin-inventory"] }),
      ]);
      if (!isCurrent()) return;
      setDialog(null);
      toast.success(
        command.dialog.kind === "archive"
          ? "آرشیو شد."
          : command.dialog.kind === "publish"
            ? "کالکشن منتشر شد."
            : "تغییرات ذخیره شد.",
      );
    } catch (error) {
      if (isCurrent()) setActionError(getErrorMessage(error));
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  function begin(next: DialogState<T>) {
    setActionError("");
    setDialog(next);
  }

  function close() {
    setDialog(null);
    requestAnimationFrame(() => document.getElementById(searchId)?.focus());
  }

  const columns: DataGridColumnDef<T>[] = [
    {
      id: "image",
      header: "تصویر",
      cell: ({ row }) => (
        <MediaThumbnail
          assetId={row.original.image?.assetId}
          alt={row.original.image?.alt}
        />
      ),
    },
    {
      accessorKey: "name",
      header: "نام",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "slug",
      header: "اسلاگ",
      cell: ({ row }) => <bdi dir="ltr">{row.original.slug}</bdi>,
    },
    {
      accessorKey: "productCount",
      header: "محصولات مرتبط",
      cell: ({ row }) =>
        row.original.productCount === null
          ? "نامشخص"
          : formatPersianNumber(row.original.productCount),
    },
    {
      accessorKey: "status",
      header: "وضعیت",
      cell: ({ row }) => (
        <Badge
          variant={row.original.status === "archived" ? "outline" : "secondary"}
        >
          {statusLabel[row.original.status]}
        </Badge>
      ),
    },
    {
      accessorKey: "sortOrder",
      header: "ترتیب نمایش",
      cell: ({ row }) => formatPersianNumber(row.original.sortOrder),
    },
    ...(config.publication
      ? [
          {
            id: "publishedAt",
            header: "انتشار",
            cell: ({ row }) =>
              row.original.publishedAt
                ? formatPersianDate(row.original.publishedAt)
                : "—",
          } satisfies DataGridColumnDef<T>,
        ]
      : []),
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
      cell: ({ row: { original: item } }) => {
        const editable =
          item.status !== "archived" && can(config.policy.update);
        const archivable =
          item.status !== "archived" && can(config.policy.archive);
        const publishable =
          item.status === "draft" &&
          config.publication &&
          can(config.publication.permission);
        if (!editable && !archivable && !publishable)
          return <span title="عملیات در دسترس نیست">—</span>;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`عملیات ${item.name}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {editable && (
                <DropdownMenuItem
                  onSelect={() => begin({ kind: "edit", row: item })}
                >
                  ویرایش
                </DropdownMenuItem>
              )}
              {editable && can(permissions.mediaRead) && (
                <DropdownMenuItem onSelect={() => setMediaTarget(item)}>
                  انتخاب تصویر
                </DropdownMenuItem>
              )}
              {publishable && (
                <DropdownMenuItem
                  onSelect={() => begin({ kind: "publish", row: item })}
                >
                  انتشار
                </DropdownMenuItem>
              )}
              {archivable && (
                <DropdownMenuItem
                  onSelect={() => begin({ kind: "archive", row: item })}
                >
                  آرشیو
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  const activeFilters = Boolean(search || status !== "all");
  const controls = (
    <div className="flex w-full flex-wrap gap-2">
      <Input
        id={searchId}
        aria-label="جستجوی نام یا اسلاگ"
        placeholder="جستجوی نام یا اسلاگ"
        className="min-w-0 sm:w-56"
        value={search}
        maxLength={100}
        onChange={(event) =>
          changeParams({
            [URL_KEYS.search]: event.target.value,
            [URL_KEYS.page]: null,
          })
        }
      />
      <Select
        dir="rtl"
        value={status}
        onValueChange={(value) =>
          changeParams({
            status: value === "all" ? null : value,
            [URL_KEYS.page]: null,
          })
        }
      >
        <SelectTrigger aria-label="فیلتر وضعیت">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(["all", ...config.statuses] as const).map((value) => (
            <SelectItem key={value} value={value}>
              {statusLabel[value]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        dir="rtl"
        value={sortOption.key}
        onValueChange={(value) => {
          const selected = sorts.find(({ key }) => key === value);
          if (!selected) return;
          changeParams({
            [URL_KEYS.sort]: selected.sortBy,
            [URL_KEYS.direction]: selected.direction,
            [URL_KEYS.page]: null,
          });
        }}
      >
        <SelectTrigger aria-label="مرتب‌سازی">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sorts.map(({ key, label }) => (
            <SelectItem key={key} value={key}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="outline"
        size="sm"
        onClick={() =>
          changeParams({
            [URL_KEYS.search]: null,
            status: null,
            [URL_KEYS.page]: null,
            [URL_KEYS.sort]: null,
            [URL_KEYS.direction]: null,
          })
        }
      >
        پاک کردن فیلترها
      </Button>
    </div>
  );

  const editing = dialog?.kind === "create" || dialog?.kind === "edit";
  const confirming = dialog?.kind === "publish" || dialog?.kind === "archive";
  const archiveBlocked =
    dialog?.kind === "archive" && dialog.row.productCount !== 0;

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{config.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {config.description}
          </p>
        </div>
        <PermissionGate
          policy={{ mode: "single", permission: config.policy.create }}
        >
          <Button onClick={() => begin({ kind: "create" })}>
            {config.singular} جدید
          </Button>
        </PermissionGate>
      </div>
      <DataGrid
        data={list.data?.items ?? []}
        columns={columns}
        getRowId={(row) => row.id}
        serverSide
        totalRows={list.data?.total ?? 0}
        pageIndex={(list.data?.page ?? page) - 1}
        pageSize={pageSize}
        onPaginationChange={({ pageIndex, pageSize: nextSize }) =>
          changeParams({
            [URL_KEYS.page]:
              nextSize === pageSize && pageIndex > 0
                ? String(pageIndex + 1)
                : null,
            [URL_KEYS.pageSize]: nextSize === 10 ? null : String(nextSize),
          })
        }
        enablePagination={(list.data?.total ?? 0) > 10}
        enableSearch={false}
        enableExport={false}
        enableSelection={false}
        enableSorting={false}
        enableColumnFilters={false}
        enableColumnVisibility={false}
        toolbar={{ startContent: controls }}
        isLoading={list.isPending}
        isFetching={list.isFetching}
        isError={list.isError}
        emptyTitle={activeFilters ? "نتیجه‌ای یافت نشد" : "موردی ثبت نشده است"}
        emptyDescription={
          activeFilters
            ? "جستجو یا فیلترها را تغییر دهید."
            : "موارد ثبت‌شده در این فهرست نمایش داده می‌شوند."
        }
        errorTitle="دریافت فهرست ممکن نشد"
        errorDescription={getErrorMessage(list.error)}
        onRetry={() => void list.refetch()}
      />
      {mediaTarget && (
        <TaxonomyMediaDialog
          kind={config.key}
          id={mediaTarget.id}
          label={mediaTarget.name}
          selected={mediaTarget.image?.assetId}
          onClose={() => setMediaTarget(null)}
        />
      )}
      {editing && (
        <CatalogForm
          title={
            dialog.kind === "create"
              ? `${config.singular} جدید`
              : `ویرایش ${config.singular}`
          }
          initial={
            dialog.kind === "edit"
              ? {
                  name: dialog.row.name,
                  slug: dialog.row.slug,
                  description: dialog.row.description,
                  sortOrder: dialog.row.sortOrder,
                }
              : emptyFields
          }
          slugLocked={dialog.kind === "edit" && dialog.row.status !== "draft"}
          schema={config.schema}
          pending={pending}
          error={actionError}
          onClose={close}
          onSave={(fields) => void submit({ dialog, fields })}
        />
      )}
      {confirming && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open && !pending) close();
          }}
        >
          <AlertDialogContent
            className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
            dir="rtl"
          >
            <AlertDialogHeader>
              <AlertDialogTitle>
                {dialog.kind === "archive" ? "آرشیو" : "انتشار"} «
                {dialog.row.name}»
              </AlertDialogTitle>
              <AlertDialogDescription>
                {dialog.kind === "publish"
                  ? "کالکشن منتشر و اسلاگ آن ثابت می‌شود."
                  : dialog.row.productCount === null
                    ? "تعداد محصولات مرتبط مشخص نیست و آرشیو ممکن نیست."
                    : archiveBlocked
                      ? `این مورد ${formatPersianNumber(dialog.row.productCount)} محصول مرتبط دارد و آرشیو مسدود است.`
                      : "این مورد محصول مرتبط ندارد. با آرشیو از فهرست فعال خارج می‌شود و در این فاز قابل بازیابی نیست."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {actionError && (
              <p role="alert" className="text-sm text-destructive">
                {actionError}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>انصراف</AlertDialogCancel>
              {!archiveBlocked && (
                <Button
                  variant={
                    dialog.kind === "archive" ? "destructive" : "default"
                  }
                  disabled={pending}
                  onClick={() => void submit({ dialog })}
                >
                  {pending ? "در حال ثبت" : "تأیید"}
                </Button>
              )}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
