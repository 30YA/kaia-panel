"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useCatalogActor } from "@/features/products/components/catalog-ui";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { orders } from "../service";
import { hrefFor, orderError, orderKey, qty } from "./order-ui";
import styles from "./print.module.css";

export function OrderPrint({
  id,
  kind,
}: {
  id: string;
  kind: "picking" | "packing";
}) {
  const actor = useCatalogActor();
  const result = useQuery({
    queryKey: [...orderKey, "print", actor?.id, id, kind],
    queryFn: () => orders.print(actor, id, kind),
    enabled: actor !== null,
  });
  if (result.isPending)
    return <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />;
  if (result.isError)
    return (
      <p role="alert" className="p-4">
        {orderError(result.error)}
      </p>
    );
  const { address, number, items } = result.data;
  const picking = kind === "picking";
  return (
    <div dir="rtl" className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button onClick={() => window.print()}>چاپ</Button>
        <Button asChild variant="outline">
          <Link href={hrefFor(id)}>بازگشت به سفارش</Link>
        </Button>
      </div>
      <article className={`${styles.sheet} space-y-4 rounded-lg border p-4`}>
        <h1 className="text-xl font-bold">
          {picking ? "فهرست برداشت" : "برگه بسته‌بندی"}
        </h1>
        <p>
          شماره سفارش <bdi>{number}</bdi>
        </p>
        {address && (
          <address className="space-y-1 not-italic">
            <p>
              {address.recipient} · <bdi>{address.phone ?? "—"}</bdi>
            </p>
            <p>
              {address.province}، {address.city}، {address.address}
            </p>
            <p>
              کدپستی <bdi>{address.postalCode ?? "—"}</bdi>
            </p>
            {address.instructions && <p>{address.instructions}</p>}
          </address>
        )}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>قلم</TableHead>
              <TableHead>SKU</TableHead>
              <TableHead>رنگ / سایز</TableHead>
              <TableHead>تعداد</TableHead>
              {picking && (
                <>
                  <TableHead>برداشت</TableHead>
                  <TableHead>بازبینی</TableHead>
                </>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.name}</TableCell>
                <TableCell>
                  <bdi>{item.sku ?? "—"}</bdi>
                </TableCell>
                <TableCell>
                  {item.color ?? "—"} / {item.size ?? "—"}
                </TableCell>
                <TableCell>{qty(item.quantity)}</TableCell>
                {picking && (
                  <>
                    <TableCell>{qty(item.picked)}</TableCell>
                    <TableCell>
                      <span
                        aria-hidden="true"
                        className="inline-block size-3.5 rounded-xs border border-current"
                      />
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </article>
    </div>
  );
}
