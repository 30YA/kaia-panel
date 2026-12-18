"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { formatPersianNumber } from "@/core/utils/persian";
import { captureSessionCache } from "@/core/utils/session-cache";
import { getAccessIdentity } from "@/features/auth/authorization/access";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { useAdminAuth } from "@/features/auth/components/AuthProvider";
import { sizeGuidesPath } from "@/features/auth/redirect";
import { CatalogError } from "@/features/catalog-taxonomy/mock-store";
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
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { Textarea } from "@/shared/components/ui/textarea";
import {
  type GuideFields,
  guideFields,
  measurementLabels,
  parseLocalizedMeasurement,
  type SizeGuide,
} from "../model";
import { attributePermissions, attributeServices } from "../service";
import { attributeError, attributeQueryKey } from "./AttributeList";

type References = Awaited<ReturnType<typeof attributeServices.references>>;
type Draft = Omit<GuideFields, "rows"> & {
  rows: { sizeId: string; values: Record<string, string> }[];
};
type Removal = { kind: "column" | "row"; id: string; label: string };
const measurementKeys = ["chest", "length", "shoulder", "sleeve"] as const;

export function SizeGuideEditor({ id }: { id?: string }) {
  const { state } = useAdminAuth();
  const identity = getAccessIdentity(state);
  if (!identity) return null;
  return (
    <EditorData
      key={JSON.stringify([id, identity.id, [...identity.permissions].sort()])}
      id={id}
    />
  );
}

function EditorData({ id }: { id?: string }) {
  const { state } = useAdminAuth();
  const actor = getAccessIdentity(state);
  const references = useQuery({
    queryKey: [...attributeQueryKey, "references", actor?.id],
    queryFn: () => attributeServices.references(actor),
  });
  const guide = useQuery({
    queryKey: [...attributeQueryKey, "guide", actor?.id, id],
    queryFn: () => attributeServices.guides.getById(actor, id ?? ""),
    enabled: Boolean(id),
  });

  if (references.isError || guide.isError)
    return (
      <div className="space-y-3 p-4">
        <h1 className="text-xl font-bold">دریافت راهنمای سایز ممکن نشد</h1>
        <p role="alert">{attributeError(guide.error ?? references.error)}</p>
        <Button
          variant="outline"
          onClick={() => {
            void references.refetch();
            if (id) void guide.refetch();
          }}
        >
          تلاش دوباره
        </Button>{" "}
        <Button asChild variant="outline">
          <Link href={sizeGuidesPath}>بازگشت</Link>
        </Button>
      </div>
    );
  if (!references.data || (id && !guide.data))
    return <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />;
  if (
    guide.data &&
    (guide.data.status !== "active" || guide.data.usageCount !== 0)
  ) {
    return (
      <div className="space-y-3 p-4">
        <h1 className="text-xl font-bold">{guide.data.name}</h1>
        <p role="alert">
          ویرایش راهنمای آرشیوشده یا دارای وابستگی در دسترس نیست. تغییر راهنمای
          مشترک ممکن است اندازه‌های چند محصول را تغییر دهد.
        </p>
        <Button asChild variant="outline">
          <Link href={sizeGuidesPath}>بازگشت</Link>
        </Button>
      </div>
    );
  }
  return <GuideForm initial={guide.data} references={references.data} />;
}

function initialDraft(existing?: SizeGuide): Draft {
  return {
    name: existing?.name ?? "",
    description: existing?.description ?? "",
    compatibleCategoryIds: existing?.compatibleCategoryIds ?? [],
    measurementUnit: "cm",
    measurementBasis: "garment",
    measurements: existing?.measurements ?? [],
    rows:
      existing?.rows.map(({ sizeId, values }) => ({
        sizeId,
        values: Object.fromEntries(
          Object.entries(values).map(([id, value]) => [id, String(value)]),
        ),
      })) ?? [],
    measurementInstructions: existing?.measurementInstructions ?? "",
  };
}

function GuideForm({
  initial,
  references,
}: {
  initial?: SizeGuide;
  references: References;
}) {
  const router = useRouter();
  const { state } = useAdminAuth();
  const { can } = usePermissions();
  const client = useQueryClient();
  const [opened] = useState(initial);
  const [original] = useState(() => initialDraft(opened));
  const [draft, setDraft] = useState(original);
  const [selectedSize, setSelectedSize] = useState("");
  const [selectedColumn, setSelectedColumn] = useState("");
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const [discard, setDiscard] = useState(false);
  const [removal, setRemoval] = useState<Removal | null>(null);
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const permission = opened
    ? attributePermissions.update
    : attributePermissions.create;

  const dirty = JSON.stringify(draft) !== JSON.stringify(original);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const sizes = new Map(references.sizes.map((size) => [size.id, size]));
  const columns = [...draft.measurements].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id),
  );
  const rows = [...draft.rows].sort(
    (a, b) =>
      (sizes.get(a.sizeId)?.sortOrder ?? Infinity) -
        (sizes.get(b.sizeId)?.sortOrder ?? Infinity) ||
      a.sizeId.localeCompare(b.sizeId),
  );
  const availableSizes = references.sizes.filter(
    (size) =>
      size.status === "active" &&
      !draft.rows.some(({ sizeId }) => sizeId === size.id),
  );
  const availableColumns = measurementKeys.filter(
    (key) => !columns.some((column) => column.key === key),
  );

  function addColumn() {
    const key = availableColumns.find((key) => key === selectedColumn);
    if (!key) return;
    const originalColumn = original.measurements.find(
      (column) => column.key === key,
    );
    const column = originalColumn ?? {
      id: `measurement-${key}`,
      key,
      label: measurementLabels[key],
      sortOrder: columns.length
        ? Math.min(9999, columns[columns.length - 1].sortOrder + 1)
        : 0,
    };
    setDraft({ ...draft, measurements: [...draft.measurements, column] });
    setSelectedColumn("");
  }

  function remove(target: Removal) {
    if (target.kind === "column") {
      setDraft({
        ...draft,
        measurements: draft.measurements.filter(({ id }) => id !== target.id),
        rows: draft.rows.map((row) => ({
          ...row,
          values: Object.fromEntries(
            Object.entries(row.values).filter(([id]) => id !== target.id),
          ),
        })),
      });
    } else {
      setDraft({
        ...draft,
        rows: draft.rows.filter(({ sizeId }) => sizeId !== target.id),
      });
    }
  }

  function requestRemoval(target: Removal) {
    const hasData =
      target.kind === "row"
        ? Object.values(
            draft.rows.find(({ sizeId }) => sizeId === target.id)?.values ?? {},
          ).some((value) => value.trim())
        : draft.rows.some(({ values }) => values[target.id]?.trim());
    if (hasData) setRemoval(target);
    else remove(target);
  }

  const mutation = useMutation({
    mutationFn: async (operation: () => Promise<SizeGuide>) => operation(),
  });

  async function save() {
    if (busy.current) return;
    const actor = getAccessIdentity(state);
    if (!actor || !can(permission)) {
      setError("مجوز ذخیرهٔ این راهنما را ندارید.");
      return;
    }
    const result = guideFields.safeParse({
      ...draft,
      rows: draft.rows.map(({ sizeId, values }) => ({
        sizeId,
        values: Object.fromEntries(
          Object.entries(values)
            .filter(([, value]) => value.trim())
            .map(([id, value]) => [id, parseLocalizedMeasurement(value)]),
        ),
      })),
    });
    if (!result.success) {
      const fieldIssues: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const [part, index, field, id] = issue.path;
        const row =
          part === "rows" && typeof index === "number"
            ? draft.rows[index]
            : undefined;
        fieldIssues[
          row && field === "values"
            ? `cell-${row.sizeId}-${String(id)}`
            : String(part)
        ] ??= issue.message;
      }
      setPreview(false);
      setIssues(fieldIssues);
      setError("فیلدهای مشخص‌شده را بررسی کنید.");
      return;
    }
    busy.current = true;
    setPending(true);
    setIssues({});
    setError("");
    const current = captureSessionCache(client);
    try {
      await mutation.mutateAsync(() => {
        if (!current()) throw new CatalogError("FORBIDDEN");
        return opened
          ? attributeServices.guides.update(
              actor,
              opened.id,
              opened.revision,
              result.data,
            )
          : attributeServices.guides.create(actor, result.data);
      });
      if (!current()) return;
      await Promise.all([
        client.invalidateQueries({ queryKey: attributeQueryKey }),
        client.invalidateQueries({ queryKey: ["admin-products"] }),
        client.invalidateQueries({ queryKey: ["admin-inventory"] }),
      ]);
      if (!current()) return;
      toast.success("راهنمای سایز ذخیره شد.");
      router.push(sizeGuidesPath);
    } catch (reason) {
      if (current()) setError(attributeError(reason));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <form
      className="mx-auto w-full max-w-6xl min-w-0 space-y-5 p-4 sm:p-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <h1 className="text-xl font-bold">
        {opened ? "ویرایش راهنمای سایز" : "راهنمای سایز جدید"}
      </h1>
      <fieldset
        disabled={pending}
        className="grid min-w-0 gap-4 rounded-lg border p-4"
      >
        <legend className="px-1 font-medium">اطلاعات عمومی</legend>
        <div className="grid gap-1">
          <Label htmlFor="guide-name">نام راهنما</Label>
          <Input
            id="guide-name"
            value={draft.name}
            onChange={(event) =>
              setDraft({ ...draft, name: event.target.value })
            }
            aria-invalid={Boolean(issues.name)}
          />
          {issues.name && (
            <p className="text-sm text-destructive">{issues.name}</p>
          )}
        </div>
        <div className="grid gap-1">
          <Label htmlFor="guide-description">توضیحات</Label>
          <Textarea
            id="guide-description"
            value={draft.description}
            onChange={(event) =>
              setDraft({ ...draft, description: event.target.value })
            }
          />
          {issues.description && (
            <p className="text-sm text-destructive">{issues.description}</p>
          )}
        </div>
        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">
            دسته‌بندی‌های سازگار
          </legend>
          {references.categories
            .filter(
              ({ status, id }) =>
                status === "active" || draft.compatibleCategoryIds.includes(id),
            )
            .map(({ id, name, status }) => (
              <Label key={id} className="flex items-center gap-2">
                <Checkbox
                  checked={draft.compatibleCategoryIds.includes(id)}
                  onCheckedChange={(checked) => {
                    if (checked && status !== "active") return;
                    setDraft({
                      ...draft,
                      compatibleCategoryIds: checked
                        ? [...draft.compatibleCategoryIds, id]
                        : draft.compatibleCategoryIds.filter(
                            (value) => value !== id,
                          ),
                    });
                  }}
                />
                {name}
                {status === "archived" ? " (آرشیوشده)" : ""}
              </Label>
            ))}
          {issues.compatibleCategoryIds && (
            <p className="text-sm text-destructive">
              {issues.compatibleCategoryIds}
            </p>
          )}
        </fieldset>
        <p className="text-sm text-muted-foreground">
          واحد سانتی‌متر · مبنا اندازهٔ خود لباس
        </p>
      </fieldset>
      <fieldset
        disabled={pending}
        className="grid min-w-0 gap-3 rounded-lg border p-4"
      >
        <legend className="px-1 font-medium">ستون‌های اندازه‌گیری</legend>
        <div className="flex flex-wrap gap-2">
          <Select
            dir="rtl"
            value={selectedColumn}
            onValueChange={setSelectedColumn}
            disabled={pending || availableColumns.length === 0}
          >
            <SelectTrigger aria-label="نوع اندازه‌گیری">
              <SelectValue placeholder="نوع اندازه‌گیری" />
            </SelectTrigger>
            <SelectContent>
              {availableColumns.map((key) => (
                <SelectItem key={key} value={key}>
                  {measurementLabels[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            disabled={!selectedColumn || pending}
            onClick={addColumn}
          >
            افزودن ستون
          </Button>
        </div>
        {columns.map((column) => (
          <div className="flex flex-wrap items-end gap-2" key={column.id}>
            <div className="grid min-w-28 flex-1 gap-1">
              <Label htmlFor={`label-${column.id}`}>
                عنوان {measurementLabels[column.key]}
              </Label>
              <Input
                id={`label-${column.id}`}
                value={column.label}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    measurements: draft.measurements.map((entry) =>
                      entry.id === column.id
                        ? { ...entry, label: event.target.value }
                        : entry,
                    ),
                  })
                }
              />
            </div>
            <div className="grid w-28 gap-1">
              <Label htmlFor={`order-${column.id}`}>ترتیب ستون</Label>
              <Input
                id={`order-${column.id}`}
                type="number"
                min={0}
                max={9999}
                step={1}
                value={column.sortOrder}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    measurements: draft.measurements.map((entry) =>
                      entry.id === column.id
                        ? { ...entry, sortOrder: Number(event.target.value) }
                        : entry,
                    ),
                  })
                }
              />
            </div>
            <Button
              type="button"
              variant="outline"
              aria-label={`حذف ستون ${column.label}`}
              onClick={() =>
                requestRemoval({
                  kind: "column",
                  id: column.id,
                  label: column.label,
                })
              }
            >
              حذف ستون
            </Button>
          </div>
        ))}
        {issues.measurements && (
          <p className="text-sm text-destructive">{issues.measurements}</p>
        )}
      </fieldset>
      <fieldset
        disabled={pending}
        className="grid min-w-0 gap-3 rounded-lg border p-4"
      >
        <legend className="px-1 font-medium">جدول اندازه‌ها</legend>
        <div className="flex flex-wrap gap-2">
          <Select
            dir="rtl"
            value={selectedSize}
            onValueChange={setSelectedSize}
            disabled={pending || availableSizes.length === 0}
          >
            <SelectTrigger aria-label="انتخاب سایز">
              <SelectValue placeholder="انتخاب سایز" />
            </SelectTrigger>
            <SelectContent>
              {availableSizes.map(({ id, code, displayName }) => (
                <SelectItem key={id} value={id}>
                  <bdi>{code}</bdi>
                  {displayName !== code ? ` · ${displayName}` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            disabled={pending || !selectedSize}
            onClick={() => {
              if (!availableSizes.some((size) => size.id === selectedSize))
                return;
              setDraft({
                ...draft,
                rows: [...draft.rows, { sizeId: selectedSize, values: {} }],
              });
              setSelectedSize("");
            }}
          >
            افزودن ردیف سایز
          </Button>
          <Button
            type="button"
            variant={preview ? "secondary" : "outline"}
            aria-pressed={preview}
            onClick={() => setPreview(!preview)}
          >
            {preview ? "بازگشت به ویرایش جدول" : "پیش‌نمایش جدول"}
          </Button>
        </div>
        <Table
          aria-label={preview ? "پیش‌نمایش اندازه‌های لباس" : "اندازه‌های لباس"}
        >
          <TableHeader>
            <TableRow>
              <TableHead scope="col">سایز</TableHead>
              {columns.map((column) => (
                <TableHead scope="col" key={column.id}>
                  {column.label} (سانتی‌متر)
                </TableHead>
              ))}
              {!preview && <TableHead scope="col">عملیات</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const code = sizes.get(row.sizeId)?.code ?? row.sizeId;
              return (
                <TableRow key={row.sizeId}>
                  <TableCell>
                    <bdi dir="ltr">{code}</bdi>
                  </TableCell>
                  {columns.map((column) => {
                    const input = row.values[column.id] ?? "";
                    const issueId = `cell-${row.sizeId}-${column.id}`;
                    const measurement = parseLocalizedMeasurement(input);
                    return (
                      <TableCell key={column.id} className="min-w-32 align-top">
                        {preview ? (
                          measurement !== undefined &&
                          Number.isFinite(measurement) ? (
                            formatPersianNumber(measurement)
                          ) : (
                            "—"
                          )
                        ) : (
                          <>
                            <Input
                              dir="ltr"
                              inputMode="decimal"
                              aria-label={`${column.label}، سایز ${code}`}
                              value={input}
                              aria-invalid={Boolean(issues[issueId])}
                              aria-describedby={
                                issues[issueId] ? issueId : undefined
                              }
                              onChange={(event) =>
                                setDraft({
                                  ...draft,
                                  rows: draft.rows.map((entry) =>
                                    entry.sizeId === row.sizeId
                                      ? {
                                          ...entry,
                                          values: {
                                            ...entry.values,
                                            [column.id]: event.target.value,
                                          },
                                        }
                                      : entry,
                                  ),
                                })
                              }
                            />
                            {issues[issueId] && (
                              <p
                                id={issueId}
                                className="mt-1 whitespace-normal text-xs text-destructive"
                              >
                                {issues[issueId]}
                              </p>
                            )}
                          </>
                        )}
                      </TableCell>
                    );
                  })}
                  {!preview && (
                    <TableCell>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={`حذف ردیف سایز ${code}`}
                        onClick={() =>
                          requestRemoval({
                            kind: "row",
                            id: row.sizeId,
                            label: code,
                          })
                        }
                      >
                        حذف ردیف
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {issues.rows && (
          <p className="text-sm text-destructive">{issues.rows}</p>
        )}
      </fieldset>
      <div className="grid gap-1">
        <Label htmlFor="guide-instructions">روش اندازه‌گیری</Label>
        <Textarea
          id="guide-instructions"
          value={draft.measurementInstructions}
          disabled={pending}
          onChange={(event) =>
            setDraft({ ...draft, measurementInstructions: event.target.value })
          }
        />
        {issues.measurementInstructions && (
          <p className="text-sm text-destructive">
            {issues.measurementInstructions}
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "در حال ذخیره" : "ذخیره راهنما"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() =>
            dirty ? setDiscard(true) : router.push(sizeGuidesPath)
          }
        >
          انصراف
        </Button>
      </div>
      <AlertDialog
        open={Boolean(removal) || discard}
        onOpenChange={(open) => {
          if (!open) {
            setRemoval(null);
            setDiscard(false);
          }
        }}
      >
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {removal ? `حذف «${removal.label}» از جدول` : "خروج بدون ذخیره"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {removal
                ? "مقادیر واردشده در این بخش از فرم حذف می‌شوند."
                : "تغییرات ذخیره نشده‌اند."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (removal) remove(removal);
                else router.push(sizeGuidesPath);
              }}
            >
              {removal ? "حذف از جدول" : "خروج بدون ذخیره"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}
