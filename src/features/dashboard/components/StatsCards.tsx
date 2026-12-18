import {
  Boxes,
  CircleDollarSign,
  Clock,
  ShoppingBag,
  Ticket,
  Users,
  Wallet,
} from "lucide-react";
import { formatPersianNumber, formatToman } from "@/core/utils/persian";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import type { DashboardMetrics } from "../service";

const stats = [
  {
    key: "grossToman",
    title: "فروش ناخالص",
    icon: CircleDollarSign,
    format: formatToman,
  },
  { key: "netToman", title: "فروش خالص", icon: Wallet, format: formatToman },
  {
    key: "orders",
    title: "تعداد سفارش‌ها",
    icon: ShoppingBag,
    format: formatPersianNumber,
  },
  {
    key: "pendingOrders",
    title: "سفارش‌های در انتظار پردازش",
    icon: Clock,
    format: formatPersianNumber,
  },
  {
    key: "lowStockProducts",
    title: "محصولات کم‌موجود",
    icon: Boxes,
    format: formatPersianNumber,
  },
  {
    key: "newCustomers",
    title: "مشتریان جدید",
    icon: Users,
    format: formatPersianNumber,
  },
  {
    key: "openTickets",
    title: "تیکت‌های باز",
    icon: Ticket,
    format: formatPersianNumber,
  },
] as const;

export function StatsCards({ metrics }: { metrics?: DashboardMetrics }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.key} className="relative overflow-hidden">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                <stat.icon
                  aria-hidden="true"
                  className="size-4 text-muted-foreground"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {metrics ? (
              <p className="text-2xl font-bold tracking-tight">
                {stat.format(metrics[stat.key])}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                داده‌ای در دسترس نیست
              </p>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
