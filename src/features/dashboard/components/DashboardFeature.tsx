import { DashboardFinance } from "@/features/finance/components/FinanceOverview";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { getDashboardOverview } from "../service";
import { RevenueChart } from "./RevenueChart";
import { StatsCards } from "./StatsCards";

export async function DashboardFeature() {
  const result = await getDashboardOverview();
  const overview =
    result.ok && result.overview.state === "ready"
      ? result.overview
      : undefined;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:space-y-6 sm:px-6 sm:py-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
          داشبورد
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          نمای کلی فروش و عملیات فروشگاه کایا
        </p>
      </div>
      {result.ok ? (
        <>
          <StatsCards metrics={overview?.metrics} />
          <DashboardFinance />
          <Card>
            <CardHeader>
              <CardTitle>روند فروش</CardTitle>
            </CardHeader>
            <CardContent>
              {overview?.sales.length ? (
                <RevenueChart data={overview.sales} />
              ) : (
                <p className="text-sm text-muted-foreground">
                  داده‌ای برای نمایش روند فروش در دسترس نیست.
                </p>
              )}
            </CardContent>
          </Card>
        </>
      ) : (
        <Card role="alert">
          <CardContent>دریافت اطلاعات داشبورد امکان‌پذیر نیست.</CardContent>
        </Card>
      )}
    </div>
  );
}
