"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { useCatalogActor } from "@/features/products/components/catalog-ui";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { totals } from "../model";
import { type InventoryRow, inventory } from "../service";
import { inventoryKey, number, StockBadge } from "./inventory-ui";

export function useProductInventory(ids: readonly string[]) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  return useQuery({
    queryKey: [...inventoryKey, "products", actor?.id, ids],
    queryFn: () => inventory.productStocks(actor, ids),
    enabled: can(p.inventoryRead) && ids.length > 0,
  });
}
export function ProductStockSummary({ rows }: { rows?: InventoryRow[] }) {
  if (!rows) return "نامشخص";
  const active = rows.filter((row) => row.variantStatus === "active");
  if (!active.length) return "بدون تنوع فعال";
  const stat = totals(active);
  return (
    <>
      قابل فروش: {number(stat.unknown > 0 ? null : stat.available)} · ناموجود:{" "}
      {number(stat.out)}
      {stat.unknown > 0 && ` · نامشخص: ${number(stat.unknown)}`}
    </>
  );
}

export function ProductInventory({ id }: { id: string }) {
  const { can } = usePermissions();
  const query = useProductInventory([id]);
  if (!can(p.inventoryRead)) return null;
  return (
    <section className="space-y-2 rounded-lg border p-4">
      <h2 className="font-semibold">موجودی تنوع‌ها</h2>
      <p className="text-sm">
        <ProductStockSummary rows={query.data} />
      </p>
      {query.isError && (
        <p role="alert">
          دریافت موجودی ممکن نشد.{" "}
          <button
            type="button"
            className="underline"
            onClick={() => void query.refetch()}
          >
            تلاش دوباره
          </button>
        </p>
      )}
      {query.data?.length ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>فیزیکی</TableHead>
              <TableHead>رزروشده</TableHead>
              <TableHead>قابل فروش</TableHead>
              <TableHead>وضعیت</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.map((row) => (
              <TableRow key={row.variantId}>
                <TableCell>
                  <Link
                    className="underline"
                    href={`/inventory/${encodeURIComponent(row.variantId)}`}
                  >
                    <bdi>{row.sku}</bdi>
                  </Link>
                </TableCell>
                <TableCell>{number(row.record?.onHand)}</TableCell>
                <TableCell>{number(row.record?.reserved)}</TableCell>
                <TableCell>{number(row.available)}</TableCell>
                <TableCell>
                  <StockBadge status={row.stockStatus} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : null}
    </section>
  );
}
