"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import {
  Choice,
  useCatalogActor,
} from "@/features/products/components/catalog-ui";
import { DataGrid } from "@/shared/components/data-grid/data-grid";
import type { DataGridColumnDef } from "@/shared/components/data-grid/types";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Toaster } from "@/shared/components/ui/sonner";
import {
  type Query,
  type Resource,
  type Row,
  resourceGrants,
} from "../projections";
import { parseMoneyInput } from "../reporting";
import { finance, financeKey } from "../service";
import {
  actionLabels,
  choices,
  count,
  errorText,
  FinanceHeading,
  FinanceStatus,
  hrefFor,
  issueTypesFa,
  lookup,
  reasons,
  refundTypes,
  routes,
  statuses,
  time,
  titles,
  toman,
  useFinanceCommand,
} from "./finance-ui";

function readFilters(params: Pick<URLSearchParams, "get">): Query {
  const string = (key: string) => params.get(key) || undefined;
  const day = (key: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(params.get(key) ?? "") ? string(key) : undefined;
  const number = (key: string) => parseMoneyInput(params.get(key) ?? "");
  return {
    status: string("status"),
    type: string("type"),
    method: string("method"),
    provider: string("provider"),
    reconciliation: string("reconciliation"),
    from: day("from"),
    to: day("to"),
    minimum: number("minimum"),
    maximum: number("maximum"),
    oldest: params.get("sort") === "oldest",
    page: number("page"),
    pageSize: number("pageSize"),
  };
}

function download(content: string, resource: Resource) {
  const url = URL.createObjectURL(
    new Blob([content], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `kaia-${resource}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function listColumns(
  resource: Resource,
  showCustomer: boolean,
  showReference: boolean,
): DataGridColumnDef<Row>[] {
  const col = (
    id: string,
    title: string,
    display: (row: Row) => React.ReactNode,
  ): DataGridColumnDef<Row> => ({
    id,
    header: title,
    cell: ({ row }) => display(row.original),
  });
  const related = col("order", "سفارش", (row) => (
    <bdi>{row.orderNumber ?? "—"}</bdi>
  ));
  const provider = col("provider", "درگاه", () => "درگاه آزمایشی");
  const amount = col("amount", "مبلغ تأییدشده", (row) => toman(row.amount));
  const reference = col("reference", "مرجع", (row) => (
    <bdi>{row.reference ?? "—"}</bdi>
  ));
  const detail = [
    col("status", "وضعیت", (row) => (
      <FinanceStatus resource={resource} value={row.status} />
    )),
    col("time", "تاریخ و ساعت", (row) => time(row.at)),
    col("action", "عملیات", (row) => (
      <Link className="underline" href={hrefFor(resource, row.id)}>
        مشاهدهٔ جزئیات
      </Link>
    )),
  ];
  const byResource: Record<Resource, DataGridColumnDef<Row>[]> = {
    payments: [
      related,
      ...(showCustomer
        ? [col("customer", "مشتری", (row) => row.customer ?? "—")]
        : []),
      amount,
      col("requested", "مبلغ درخواست", (row) => toman(row.expected)),
      col("method", "روش", () => "آنلاین"),
      provider,
      col("reconciliation", "تطبیق", (row) =>
        row.reconciliation === "review" ? "نیازمند بررسی" : "بدون مغایرت باز",
      ),
      ...(showReference ? [reference] : []),
    ],
    refunds: [
      related,
      col("payment", "پرداخت", (row) => <bdi>{row.paymentId}</bdi>),
      col("amount", "مبلغ", (row) => toman(row.amount)),
      col("type", "نوع", (row) => lookup(refundTypes, row.type)),
      col("reason", "دلیل", (row) => lookup(reasons, row.reason)),
      col("requester", "درخواست‌کننده", (row) => row.requester ?? "—"),
      col("approver", "تأییدکننده", (row) => <bdi>{row.approver ?? "—"}</bdi>),
    ],
    issues: [
      col("type", "نوع مغایرت", (row) => lookup(issueTypesFa, row.type)),
      related,
      col("severity", "اهمیت", (row) =>
        row.severity === "critical" ? "بالا" : "عادی",
      ),
      col("expected", "انتظار", (row) => toman(row.expected)),
      col("actual", "واقعی", (row) => toman(row.amount)),
      col("difference", "اختلاف", (row) => toman(row.difference)),
    ],
    settlements: [
      provider,
      ...(showReference ? [reference] : []),
      col("expected", "انتظار", (row) => toman(row.expected)),
      col("settled", "تسویه‌شده", (row) => toman(row.amount)),
      col("difference", "اختلاف", (row) => toman(row.difference)),
    ],
  };
  return [
    col("id", "شناسه", (row) => (
      <Link className="underline" href={hrefFor(resource, row.id)}>
        <bdi>
          {resource === "issues" ? lookup(issueTypesFa, row.type) : row.id}
        </bdi>
      </Link>
    )),
    ...byResource[resource],
    ...detail,
  ];
}

export function FinanceList({ resource }: { resource: Resource }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const params = useSearchParams();
  const filters = readFilters(params);
  const scope = useId();
  const [search, setSearch] = useState({ value: "", revision: 0 });
  const [downloadError, setDownloadError] = useState("");
  const task = useFinanceCommand();
  const query = { ...filters, search: search.value };
  const result = useQuery({
    queryKey: [
      ...financeKey,
      resource,
      actor?.id,
      scope,
      search.revision,
      filters,
    ],
    queryFn: () => finance.list(actor, resource, query),
    enabled: can(p.financeRead) && can(resourceGrants[resource]),
    gcTime: 30_000,
  });
  function update(
    patch: Record<string, string | number | undefined>,
    resetPage = true,
  ) {
    const next = new URLSearchParams(window.location.search);
    if (resetPage) next.delete("page");
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === "" || value === "all")
        next.delete(key);
      else next.set(key, String(value));
    }
    const qs = next.toString();
    window.history.replaceState(
      null,
      "",
      qs ? `${routes[resource]}?${qs}` : routes[resource],
    );
  }
  function filter(
    key: keyof Query,
    label: string,
    values: Record<string, string>,
  ) {
    return (
      <Choice
        label={label}
        value={String(filters[key] ?? "all")}
        choices={[{ value: "all", label }, ...choices(values)]}
        onChange={(value) => update({ [key]: value })}
      />
    );
  }
  const filtersCount =
    Object.entries(filters).filter(
      ([key, value]) =>
        value !== undefined &&
        value !== false &&
        key !== "page" &&
        key !== "pageSize",
    ).length + Number(Boolean(search.value));
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <FinanceHeading
        title={titles[resource]}
        resource={resource}
        financeLink={can(p.financeSummaryRead)}
      />
      {resource === "refunds" &&
        can(p.paymentsRead) &&
        can(p.refundsRequest) && (
          <Button asChild>
            <Link href="/payments?status=confirmed">
              انتخاب پرداخت برای بازپرداخت
            </Link>
          </Button>
        )}
      {resource === "issues" && can(p.paymentsReconcile) && (
        <Button
          disabled={task.pending}
          onClick={() =>
            void task.run(
              p.paymentsReconcile,
              (staff) =>
                finance.command(staff, {
                  type: "reconcile",
                  commandId: crypto.randomUUID(),
                }),
              undefined,
              [financeKey],
            )
          }
        >
          {actionLabels.reconcile}
        </Button>
      )}
      {(task.error || downloadError) && (
        <p role="alert" className="text-destructive">
          {task.error || downloadError}
        </p>
      )}
      <DataGrid
        data={result.data?.items ?? []}
        getRowId={(row) => row.id}
        columns={listColumns(
          resource,
          can(p.ordersCustomerDetailsRead),
          can(p.paymentsSensitiveRead),
        )}
        serverSide
        pageIndex={(result.data?.page ?? 1) - 1}
        pageSize={result.data?.pageSize ?? 10}
        totalRows={result.data?.total ?? 0}
        onPaginationChange={({ pageIndex, pageSize }) =>
          update({ page: pageIndex + 1, pageSize }, false)
        }
        enableSelection={false}
        enableSearch={false}
        enableSorting={false}
        enableColumnFilters={false}
        enableExport={false}
        isLoading={result.isPending}
        isError={result.isError}
        errorDescription={errorText(result.error)}
        onRetry={() => void result.refetch()}
        emptyTitle={
          filtersCount
            ? "نتیجه‌ای برای فیلترهای کنونی یافت نشد"
            : "رکوردی ثبت نشده است"
        }
        toolbar={{
          startContent: (
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <Input
                aria-label="جست‌وجوی مالی"
                placeholder="جست‌وجوی مالی"
                className="w-full sm:w-50"
                value={search.value}
                onChange={(event) => {
                  const value = event.target.value;
                  setSearch({ value, revision: search.revision + 1 });
                  update({});
                }}
              />
              {filter(
                "status",
                "وضعیت",
                resource === "refunds"
                  ? {
                      active: "همهٔ موارد در انتظار",
                      approval: "در انتظار بررسی یا تأیید",
                      ...statuses.refunds,
                    }
                  : resource === "issues"
                    ? { active: "همهٔ مغایرت‌های باز", ...statuses.issues }
                    : statuses[resource],
              )}
              {(resource === "payments" || resource === "settlements") &&
                filter(
                  "provider",
                  "درگاه",
                  Object.fromEntries(
                    (result.data?.providers ?? []).map((value) => [
                      value,
                      "درگاه آزمایشی",
                    ]),
                  ),
                )}
              {resource === "payments" && (
                <>
                  {filter("method", "روش پرداخت", { online: "آنلاین" })}
                  {filter("reconciliation", "وضعیت تطبیق", {
                    review: "نیازمند بررسی",
                    clear: "بدون مغایرت باز",
                  })}
                </>
              )}
              {resource === "refunds" &&
                filter("type", "نوع بازپرداخت", refundTypes)}
              {resource === "issues" &&
                filter("type", "نوع مغایرت", issueTypesFa)}
              <Input
                type="date"
                aria-label="از تاریخ"
                className="w-36"
                value={filters.from ?? ""}
                onChange={(event) => update({ from: event.target.value })}
              />
              <Input
                type="date"
                aria-label="تا تاریخ"
                className="w-36"
                value={filters.to ?? ""}
                onChange={(event) => update({ to: event.target.value })}
              />
              {resource === "payments" &&
                (["minimum", "maximum"] as const).map((field) => (
                  <Input
                    key={field}
                    inputMode="numeric"
                    aria-label={
                      field === "minimum" ? "کمترین مبلغ" : "بیشترین مبلغ"
                    }
                    placeholder={
                      field === "minimum" ? "کمترین مبلغ" : "بیشترین مبلغ"
                    }
                    className="w-29"
                    value={
                      filters[field] === undefined ? "" : String(filters[field])
                    }
                    onChange={(event) =>
                      update({ [field]: parseMoneyInput(event.target.value) })
                    }
                  />
                ))}
              <Choice
                label="ترتیب"
                value={filters.oldest ? "oldest" : "latest"}
                choices={choices({ latest: "جدیدترین", oldest: "قدیمی‌ترین" })}
                onChange={(value) =>
                  update({ sort: value === "oldest" ? value : undefined })
                }
              />
              {filtersCount > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch({ value: "", revision: search.revision + 1 });
                    window.history.replaceState(null, "", routes[resource]);
                  }}
                >
                  پاک‌کردن {count(filtersCount)} فیلتر
                </Button>
              )}
            </div>
          ),
          endContent: can(p.financeExport) && (
            <Button
              variant="outline"
              onClick={() => {
                setDownloadError("");
                void finance.export(actor, resource, query).then(
                  (content) => download(content, resource),
                  (error) => setDownloadError(errorText(error)),
                );
              }}
            >
              خروجی CSV همهٔ نتایج فیلترشده
            </Button>
          ),
        }}
      />
      <Toaster dir="rtl" />
    </div>
  );
}
