"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { permissions as p } from "@/features/auth/authorization/permissions";
import { usePermissions } from "@/features/auth/authorization/usePermissions";
import { OrderFinance } from "@/features/finance/components/OrderFinance";
import { MediaThumbnail } from "@/features/media/MediaUi";
import { useCatalogActor } from "@/features/products/components/catalog-ui";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Toaster } from "@/shared/components/ui/sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { type OrderAction, type OrderDetail, orders } from "../service";
import { OrderActionForm } from "./OrderActions";
import {
  actionLabels,
  cancelLabels,
  commitmentLabels,
  hrefFor,
  issueLabels,
  money,
  orderError,
  orderKey,
  orderLabels,
  paymentLabels,
  qty,
  stageLabels,
  when,
} from "./order-ui";

export function OrderDetailPage({ id }: { id: string }) {
  const actor = useCatalogActor();
  const { can } = usePermissions();
  const query = useQuery({
    queryKey: [...orderKey, "detail", actor?.id, id],
    queryFn: () => orders.get(actor, id),
    enabled: can(p.ordersRead),
  });
  const [action, setAction] = useState<{
    type: OrderAction;
    issueId?: string;
  } | null>(null);
  if (query.isPending)
    return <Skeleton className="m-4 h-40" aria-label="در حال بارگذاری" />;
  if (!query.data || query.isError)
    return (
      <div className="space-y-3 p-4">
        <h1 className="text-xl font-bold">{orderError(query.error)}</h1>
        <Button variant="outline" onClick={() => void query.refetch()}>
          بازخوانی
        </Button>{" "}
        <Button asChild variant="outline">
          <Link href="/orders">بازگشت به سفارش‌ها</Link>
        </Button>
      </div>
    );
  const order = query.data;
  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-4 p-4 sm:p-6">
      <Toaster dir="rtl" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">
            سفارش <bdi>{order.number}</bdi>
          </h1>
          <p className="text-sm text-muted-foreground">
            ثبت: {when(order.createdAt)} · نسخه {qty(order.version)}
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/orders">بازگشت به سفارش‌ها</Link>
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">{orderLabels[order.orderStatus]}</Badge>
        <Badge variant="outline">{paymentLabels[order.paymentStatus]}</Badge>
        <Badge variant="outline">{stageLabels[order.stage]}</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        {order.allowed
          .filter((type) => type !== "resolveIssue")
          .map((type) => (
            <Button
              key={type}
              size="sm"
              variant={type === "cancel" ? "destructive" : "outline"}
              onClick={() => setAction({ type })}
            >
              {actionLabels[type]}
            </Button>
          ))}
        {can(p.ordersPrint) && (
          <Button asChild size="sm" variant="outline">
            <Link href={`${hrefFor(order.id)}/print?kind=picking`}>
              چاپ فهرست برداشت
            </Link>
          </Button>
        )}
        {can(p.ordersPrint) &&
          can(p.ordersCustomerDetailsRead) &&
          order.address && (
            <Button asChild size="sm" variant="outline">
              <Link href={`${hrefFor(order.id)}/print?kind=packing`}>
                چاپ برگه بسته‌بندی
              </Link>
            </Button>
          )}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>اقلام خرید</CardTitle>
        </CardHeader>
        <CardContent>
          <Items order={order} />
        </CardContent>
      </Card>
      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>گیرنده و نشانی خرید</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {order.customer && (
              <p>
                {order.customer.displayName} ·{" "}
                <bdi>{order.customer.phone ?? "شماره ثبت نشده"}</bdi>
              </p>
            )}
            {order.address ? (
              <>
                <p>
                  {order.address.recipient} ·{" "}
                  <bdi>{order.address.phone ?? "شماره ثبت نشده"}</bdi>
                </p>
                <p>
                  {order.address.province}، {order.address.city}،{" "}
                  {order.address.address}
                </p>
                <p>
                  کدپستی: <bdi>{order.address.postalCode ?? "نامشخص"}</bdi>
                </p>
                <p>{order.address.instructions}</p>
              </>
            ) : (
              <p>
                {can(p.ordersCustomerDetailsRead)
                  ? "نشانی تاریخی در دادهٔ مرجع موجود نیست."
                  : "اطلاعات گیرنده محدود به نقش مجاز است."}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>خلاصه مالی و وضعیت پرداخت</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              جمع اقلام: {money(order.finance.subtotal)} · تخفیف کالا:{" "}
              {money(order.finance.productDiscount)} · تخفیف کد:{" "}
              {money(order.finance.couponDiscount)}
            </p>
            <p>
              ارسال: {money(order.finance.shipping)} · مبلغ سفارش:{" "}
              {money(order.finance.total)}
            </p>
            {!(can(p.financeRead) && can(p.financeSummaryRead)) && (
              <p>پرداخت ثبت‌شده در خرید {money(order.finance.paid)}</p>
            )}
            <p>
              روش: {order.payment.method ?? "نامشخص"} · مرجع:{" "}
              <bdi>
                {can(p.paymentsSensitiveRead)
                  ? (order.payment.reference ?? "نامشخص")
                  : "محدود"}
              </bdi>
            </p>
            <p>زمان تأیید: {when(order.payment.verifiedAt)}</p>
            {order.inconsistent && (
              <p role="alert" className="text-destructive">
                خلاصهٔ مالی و اقلام سازگار نیستند و عملیات آماده‌سازی مسدود است.
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>آماده‌سازی و ارسال</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              روش ارسال: {order.shipping?.title ?? "نامشخص"} ·{" "}
              {order.shipping?.eta ?? "زمان تقریبی نامشخص"}
            </p>
            <p>
              {stageLabels[order.stage]} · تعداد بسته‌ها:{" "}
              {qty(order.packing?.packages)}
            </p>
            {order.packing && (
              <p>
                بسته‌بندی: <bdi>{order.packing.actor}</bdi> ·{" "}
                {when(order.packing.at)}
              </p>
            )}
            {order.shipment && (
              <>
                <p>
                  حمل‌کننده: {order.shipment.carrier ?? "نامشخص"} · کد رهگیری:{" "}
                  <bdi>{order.shipment.tracking ?? "نامشخص"}</bdi>
                </p>
                <p>
                  ارسال: {when(order.shipment.shippedAt)} · تحویل:{" "}
                  {when(order.shipment.deliveredAt)}
                </p>
              </>
            )}
            {order.cancellation && (
              <p>
                {order.cancellation.status === "executed"
                  ? "لغو ثبت شد"
                  : "درخواست لغو در انتظار بررسی"}{" "}
                · {cancelLabels[order.cancellation.reason]}
                {order.cancellation.financialFollowUp &&
                  !(can(p.financeRead) && can(p.financeSummaryRead)) &&
                  " · پیگیری مالی لازم است"}
                {order.cancellation.note && ` · ${order.cancellation.note}`}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>تعهد موجودی</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>{commitmentLabels[order.evidence.state]}</p>
            {order.evidence.items.map((item) => (
              <p key={item.itemId}>
                تنوع <bdi>{item.variantId ?? "نامشخص"}</bdi> · نیاز:{" "}
                {qty(item.required)} · رزرو مرتبط: {qty(item.held)}{" "}
                {item.references.length > 0 && (
                  <bdi>{item.references.join("، ")}</bdi>
                )}
              </p>
            ))}
            <p className="text-muted-foreground">
              عملیات این صفحه موجودی را کسر یا رزرو را آزاد نمی‌کند.
            </p>
          </CardContent>
        </Card>
      </div>
      <OrderFinance id={id} />
      <Card>
        <CardHeader>
          <CardTitle>مشکلات عملیاتی</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!order.issues.length && <p>مشکلی ثبت نشده است.</p>}
          {order.issues.map((issue) => (
            <div key={issue.id} className="flex flex-wrap items-center gap-2">
              <Badge variant={issue.resolvedAt ? "outline" : "destructive"}>
                {issue.resolvedAt ? "رفع‌شده" : "باز"}
              </Badge>
              <span>
                {issueLabels[issue.reason]} · {issue.note}{" "}
                {issue.resolution && `· ${issue.resolution}`}
              </span>
              {!issue.resolvedAt && order.allowed.includes("resolveIssue") && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setAction({ type: "resolveIssue", issueId: issue.id })
                  }
                >
                  ثبت رفع مشکل
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
      {can(p.ordersNotesRead) && (
        <Card>
          <CardHeader>
            <CardTitle>یادداشت‌های داخلی</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {!order.notes.length && <p>یادداشتی ثبت نشده است.</p>}
            {order.notes.map((note) => (
              <div key={note.id}>
                <p className="whitespace-pre-wrap break-words">
                  {note.content}
                </p>
                <p className="text-muted-foreground">
                  <bdi>{note.authorId}</bdi> · {when(note.createdAt)}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>تاریخچه سفارش</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm">
            {order.events.map((event) => (
              <li key={event.id}>
                <span>
                  {event.kind.startsWith("source.")
                    ? `سابقهٔ مرجع: ${event.after ? (stageLabels[event.after as keyof typeof stageLabels] ?? orderLabels[event.after as keyof typeof orderLabels] ?? event.after) : "—"}`
                    : (actionLabels[event.kind as OrderAction] ??
                      "رویداد")}{" "}
                  · {when(event.at)}
                </span>
                {event.actorId && (
                  <>
                    {" "}
                    · <bdi>{event.actorId}</bdi>
                  </>
                )}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
      {action && (
        <OrderActionForm
          key={action.type}
          order={order}
          action={action.type}
          issueId={action.issueId}
          close={() => setAction(null)}
          refresh={() => void query.refetch()}
        />
      )}
    </div>
  );
}

function Items({ order }: { order: OrderDetail }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>تصویر</TableHead>
          <TableHead>نام تاریخی</TableHead>
          <TableHead>SKU</TableHead>
          <TableHead>رنگ / سایز</TableHead>
          <TableHead>تعداد</TableHead>
          <TableHead>واحد</TableHead>
          <TableHead>تخفیف</TableHead>
          <TableHead>جمع</TableHead>
          <TableHead>برداشت</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {order.items.map((item) => (
          <TableRow key={item.id}>
            <TableCell>
              <MediaThumbnail
                alt={item.image?.alt ?? "تصویر تاریخی موجود نیست"}
              />
            </TableCell>
            <TableCell>
              {item.productId &&
              order.existingProducts.includes(item.productId) ? (
                <Link
                  className="underline"
                  href={`/products/${encodeURIComponent(item.productId)}`}
                >
                  {item.name}
                </Link>
              ) : (
                item.name
              )}
            </TableCell>
            <TableCell>
              <bdi>{item.sku ?? "—"}</bdi>
            </TableCell>
            <TableCell>
              {item.color ?? "—"} / <bdi>{item.size ?? "—"}</bdi>
            </TableCell>
            <TableCell>{qty(item.quantity)}</TableCell>
            <TableCell>{money(item.unitPrice)}</TableCell>
            <TableCell>{money(item.discount)}</TableCell>
            <TableCell>{money(item.lineTotal)}</TableCell>
            <TableCell>
              {qty(order.picked[item.id])}
              {order.issues.some(
                (issue) => issue.itemId === item.id && !issue.resolvedAt,
              ) && (
                <Badge variant="destructive" className="ms-2">
                  مشکل باز
                </Badge>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
