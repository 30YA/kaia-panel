"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { formatPersianDate, formatPersianNumber } from "@/core/utils/persian";
import { captureSessionCache } from "@/core/utils/session-cache";
import { getAccessIdentity } from "@/features/auth/authorization/access";
import { PermissionGate } from "@/features/auth/authorization/PermissionGate";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { useAdminAuth } from "@/features/auth/components/AuthProvider";
import type { AdminIdentity } from "@/features/auth/types";
import { CatalogError } from "@/features/catalog-taxonomy/mock-store";
import { catalogPageSizes } from "@/features/catalog-taxonomy/model";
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
import type { AttributeStatus, Color } from "../model";
import {
  type AttributeQuery,
  type AttributeService,
  attributePermissions,
  attributeServices,
} from "../service";

type Row = Pick<
  Color,
  "id" | "status" | "updatedAt" | "usageCount" | "revision"
>;
export const attributeQueryKey = ["admin-product-attributes"] as const;

export function attributeError(error: unknown) {
  if (!(error instanceof CatalogError))
    return "عملیات انجام نشد. دوباره تلاش کنید.";
  switch (error.code) {
    case "FORBIDDEN":
      return "مجوز لازم برای این عملیات را ندارید.";
    case "DUPLICATE_SLUG":
      return "این اسلاگ یا کد قبلاً استفاده شده است.";
    case "LINKED_PRODUCTS":
      return "این مورد وابستگی دارد یا وضعیت وابستگی مشخص نیست.";
    case "VALIDATION_FAILED":
      return "اطلاعات یا ارجاع‌های فرم معتبر نیستند.";
    case "STALE_REVISION":
      return "این مورد تغییر کرده است. آخرین نسخه را باز کنید.";
    case "NOT_FOUND":
      return "مورد درخواستی پیدا نشد.";
    case "UNAVAILABLE":
      return "داده‌های آزمایشی در دسترس نیستند.";
    default:
      return "این عملیات در وضعیت فعلی مجاز نیست.";
  }
}

type Config<T extends Row, F> = {
  key: "colors" | "sizes" | "size-guides";
  title: string;
  singular: string;
  description: string;
  service: AttributeService<F, T>;
  name: (row: T) => string;
  columns: (labels: ReadonlyMap<string, string>) => DataGridColumnDef<T>[];
} & (
  | {
      editor: (args: {
        item: T | null;
        pending: boolean;
        error: string;
        onClose: () => void;
        onSave: (fields: F) => void;
      }) => ReactNode;
      routes?: never;
    }
  | { routes: { create: string; edit: (id: string) => string }; editor?: never }
);

const sorts = [
  { id: "sortOrder", label: "ترتیب نمایش" },
  { id: "name", label: "نام" },
  { id: "updatedAt", label: "آخرین ویرایش" },
] as const;

export function AttributeList<T extends Row, F>({
  config,
}: {
  config: Config<T, F>;
}) {
  const { state } = useAdminAuth();
  const identity = getAccessIdentity(state);
  if (!identity) return null;
  return (
    <Workspace
      key={JSON.stringify([identity.id, [...identity.permissions].sort()])}
      config={config}
    />
  );
}

function Workspace<T extends Row, F>({ config }: { config: Config<T, F> }) {
  const { state } = useAdminAuth();
  const { can } = usePermissions();
  const actor = getAccessIdentity(state);
  const client = useQueryClient();
  const params = useSearchParams();
  const pathname = usePathname();
  const [editing, setEditing] = useState<{ item: T | null } | null>(null);
  const [archiving, setArchiving] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const locked = useRef(false);

  const search = (params.get(URL_KEYS.search) ?? "").slice(0, 100);
  const statusValue = params.get("status");
  const status: AttributeStatus | "all" =
    statusValue === "active" || statusValue === "archived"
      ? statusValue
      : "all";
  const sortable = config.routes ? sorts.slice(1) : sorts;
  const sortBy =
    sortable.find(({ id }) => id === params.get(URL_KEYS.sort))?.id ??
    sortable[0].id;
  const pageSize =
    catalogPageSizes.find(
      (size) => size === Number(params.get(URL_KEYS.pageSize)),
    ) ?? 10;
  const page = Number(params.get(URL_KEYS.page)) || 1;
  const categoryId = config.routes
    ? (params.get("category") ?? undefined)
    : undefined;
  const query: AttributeQuery = {
    search,
    status,
    sortBy,
    sortDirection: sortBy === "updatedAt" ? "desc" : "asc",
    page,
    pageSize,
    categoryId,
  };
  const list = useQuery({
    queryKey: [...attributeQueryKey, config.key, actor?.id, query],
    queryFn: () => config.service.list(actor, query),
    enabled: can(attributePermissions.read),
  });
  const refs = useQuery({
    queryKey: [...attributeQueryKey, "references", actor?.id],
    queryFn: () => attributeServices.references(actor),
    enabled: Boolean(config.routes) && can(attributePermissions.read),
  });
  const labels = new Map(
    refs.data?.categories.map(({ id, name }) => [id, name]),
  );

  function change(patch: Record<string, string | null>) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const queryString = next.toString();
    window.history.replaceState(
      null,
      "",
      queryString ? `${pathname}?${queryString}` : pathname,
    );
  }

  const mutation = useMutation({
    mutationFn: async (operation: () => Promise<T>) => operation(),
  });
  async function submit(
    action: "create" | "update" | "archive",
    operation: (actor: AdminIdentity) => Promise<T>,
  ) {
    if (locked.current) return;
    const identity = getAccessIdentity(state);
    if (!identity || !can(attributePermissions[action])) {
      setError("مجوز لازم برای این عملیات را ندارید.");
      return;
    }
    locked.current = true;
    setPending(true);
    setError("");
    const current = captureSessionCache(client);
    try {
      await mutation.mutateAsync(() => {
        if (!current()) throw new CatalogError("FORBIDDEN");
        return operation(identity);
      });
      if (!current()) return;
      await Promise.all([
        client.invalidateQueries({ queryKey: attributeQueryKey }),
        client.invalidateQueries({ queryKey: ["admin-products"] }),
        client.invalidateQueries({ queryKey: ["admin-inventory"] }),
      ]);
      if (!current()) return;
      setEditing(null);
      setArchiving(null);
      toast.success(action === "archive" ? "آرشیو شد." : "تغییرات ذخیره شد.");
    } catch (reason) {
      if (current()) setError(attributeError(reason));
    } finally {
      locked.current = false;
      setPending(false);
    }
  }

  function close() {
    setEditing(null);
    setArchiving(null);
    requestAnimationFrame(() =>
      document.getElementById("attribute-search")?.focus(),
    );
  }

  const columns: DataGridColumnDef<T>[] = [
    ...config.columns(labels),
    {
      id: "usageCount",
      header: "تعداد استفاده",
      cell: ({ row }) =>
        row.original.usageCount === null
          ? "نامشخص"
          : formatPersianNumber(row.original.usageCount),
    },
    {
      id: "status",
      header: "وضعیت",
      cell: ({ row }) => (
        <Badge
          variant={row.original.status === "active" ? "secondary" : "outline"}
        >
          {row.original.status === "active" ? "فعال" : "آرشیوشده"}
        </Badge>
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
      cell: ({ row: { original: item } }) => {
        const editable = can(attributePermissions.update);
        const archivable = can(attributePermissions.archive);
        if (item.status !== "active" || (!editable && !archivable)) return "—";
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`عملیات ${config.name(item)}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {editable &&
                (config.routes ? (
                  <DropdownMenuItem asChild>
                    <Link href={config.routes.edit(item.id)}>ویرایش</Link>
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem
                    onSelect={() => {
                      setEditing({ item });
                      setError("");
                    }}
                  >
                    ویرایش
                  </DropdownMenuItem>
                ))}
              {archivable && (
                <DropdownMenuItem
                  onSelect={() => {
                    setArchiving(item);
                    setError("");
                  }}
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
  const filtered = Boolean(search || categoryId || status !== "all");
  const control = (
    <div className="flex flex-wrap gap-2">
      <Input
        id="attribute-search"
        className="min-w-0 sm:w-56"
        aria-label="جستجو در فهرست"
        value={search}
        maxLength={100}
        placeholder="جستجو"
        onChange={(event) =>
          change({
            [URL_KEYS.search]: event.target.value,
            [URL_KEYS.page]: null,
          })
        }
      />
      <Select
        dir="rtl"
        value={status}
        onValueChange={(value) =>
          change({
            status: value === "all" ? null : value,
            [URL_KEYS.page]: null,
          })
        }
      >
        <SelectTrigger aria-label="فیلتر وضعیت">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">همهٔ وضعیت‌ها</SelectItem>
          <SelectItem value="active">فعال</SelectItem>
          <SelectItem value="archived">آرشیوشده</SelectItem>
        </SelectContent>
      </Select>
      {config.routes && (
        <Select
          dir="rtl"
          value={categoryId ?? "all"}
          onValueChange={(value) =>
            change({
              category: value === "all" ? null : value,
              [URL_KEYS.page]: null,
            })
          }
        >
          <SelectTrigger aria-label="فیلتر دسته‌بندی">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همهٔ دسته‌بندی‌ها</SelectItem>
            {refs.data?.categories.map(({ id, name }) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Select
        dir="rtl"
        value={sortBy}
        onValueChange={(value) =>
          change({ [URL_KEYS.sort]: value, [URL_KEYS.page]: null })
        }
      >
        <SelectTrigger aria-label="مرتب‌سازی">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sortable.map(({ id, label }) => (
            <SelectItem key={id} value={id}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        size="sm"
        variant="outline"
        onClick={() =>
          change({
            [URL_KEYS.search]: null,
            status: null,
            category: null,
            [URL_KEYS.page]: null,
            [URL_KEYS.sort]: null,
          })
        }
      >
        پاک کردن فیلترها
      </Button>
    </div>
  );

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
          policy={{ mode: "single", permission: attributePermissions.create }}
        >
          {config.routes ? (
            <Button asChild>
              <Link href={config.routes.create}>{config.singular} جدید</Link>
            </Button>
          ) : (
            <Button
              onClick={() => {
                setEditing({ item: null });
                setError("");
              }}
            >
              {config.singular} جدید
            </Button>
          )}
        </PermissionGate>
      </div>
      <DataGrid
        data={list.data?.items ?? []}
        columns={columns}
        getRowId={(row) => row.id}
        serverSide
        totalRows={list.data?.total ?? 0}
        pageIndex={(list.data?.page ?? 1) - 1}
        pageSize={pageSize}
        onPaginationChange={({ pageIndex, pageSize: next }) =>
          change({
            [URL_KEYS.page]:
              next === pageSize && pageIndex > 0 ? String(pageIndex + 1) : null,
            [URL_KEYS.pageSize]: next === 10 ? null : String(next),
          })
        }
        enablePagination={(list.data?.total ?? 0) > 10}
        enableSearch={false}
        enableSelection={false}
        enableSorting={false}
        enableExport={false}
        enableColumnFilters={false}
        enableColumnVisibility={false}
        toolbar={{ startContent: control }}
        isLoading={list.isPending || (Boolean(config.routes) && refs.isPending)}
        isFetching={list.isFetching}
        isError={list.isError || (Boolean(config.routes) && refs.isError)}
        emptyTitle={filtered ? "نتیجه‌ای یافت نشد" : "موردی ثبت نشده است"}
        errorTitle="دریافت فهرست ممکن نشد"
        errorDescription={attributeError(list.error ?? refs.error)}
        onRetry={() => {
          void list.refetch();
          if (config.routes) void refs.refetch();
        }}
      />
      {editing &&
        config.editor?.({
          item: editing.item,
          error,
          pending,
          onClose: close,
          onSave: (fields) => {
            const item = editing.item;
            void submit(item ? "update" : "create", (identity) =>
              item
                ? config.service.update(
                    identity,
                    item.id,
                    item.revision,
                    fields,
                  )
                : config.service.create(identity, fields),
            );
          },
        })}
      {archiving && (
        <AlertDialog
          open
          onOpenChange={(open) => {
            if (!open && !pending) close();
          }}
        >
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>
                آرشیو «{config.name(archiving)}»
              </AlertDialogTitle>
              <AlertDialogDescription>
                {archiving.usageCount === 0
                  ? "آرشیو این مورد را از انتخاب‌های فعال خارج می‌کند."
                  : archiving.usageCount === null
                    ? "وابستگی‌ها نامشخص‌اند و آرشیو مسدود است."
                    : `این مورد ${formatPersianNumber(archiving.usageCount)} وابستگی دارد و آرشیو مسدود است.`}
              </AlertDialogDescription>
            </AlertDialogHeader>
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={pending}>انصراف</AlertDialogCancel>
              {archiving.usageCount === 0 && (
                <Button
                  variant="destructive"
                  disabled={pending}
                  onClick={() =>
                    void submit("archive", (identity) =>
                      config.service.archive(
                        identity,
                        archiving.id,
                        archiving.revision,
                      ),
                    )
                  }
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
