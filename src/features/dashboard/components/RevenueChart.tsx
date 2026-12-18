"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { formatToman } from "@/core/utils/persian";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/shared/components/ui/chart";
import type { SalesPoint } from "../service";

const chartConfig = {
  grossToman: {
    label: "فروش ناخالص",
    color: "var(--chart-5)",
  },
  netToman: {
    label: "فروش خالص",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

export function RevenueChart({ data }: { data: SalesPoint[] }) {
  return (
    <ChartContainer config={chartConfig} className="h-[260px] w-full">
      <AreaChart
        accessibilityLayer
        data={data}
        margin={{ top: 4, right: 4, left: -16, bottom: 0 }}
      >
        <defs>
          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-grossToman)"
              stopOpacity={0.15}
            />
            <stop
              offset="95%"
              stopColor="var(--color-grossToman)"
              stopOpacity={0}
            />
          </linearGradient>
          <linearGradient id="colorExpenses" x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor="var(--color-netToman)"
              stopOpacity={0.15}
            />
            <stop
              offset="95%"
              stopColor="var(--color-netToman)"
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          className="stroke-border/40"
        />
        <XAxis
          dataKey="period"
          tickLine={false}
          axisLine={false}
          tick={{ fontSize: 11 }}
          tickMargin={8}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          tick={{ fontSize: 11 }}
          tickFormatter={formatToman}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value) => formatToman(Number(value))}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="grossToman"
          stroke="var(--color-grossToman)"
          strokeWidth={2}
          fill="url(#colorRevenue)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
        <Area
          type="monotone"
          dataKey="netToman"
          stroke="var(--color-netToman)"
          strokeWidth={2}
          fill="url(#colorExpenses)"
          dot={false}
          activeDot={{ r: 4, strokeWidth: 0 }}
        />
      </AreaChart>
    </ChartContainer>
  );
}
