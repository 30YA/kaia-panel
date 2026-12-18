import { normalizePersianSearch } from "../../core/utils/persian";

const tehranDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Tehran",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const persianDay = new Intl.DateTimeFormat("en-u-ca-persian", {
  timeZone: "Asia/Tehran",
  day: "numeric",
});
export type Period =
  | "today"
  | "yesterday"
  | "week"
  | "month"
  | "current"
  | "custom";
export const dayInTehran = (instant: string | Date) =>
  tehranDay.format(typeof instant === "string" ? new Date(instant) : instant);
export function shiftDay(day: string, offset: number) {
  return new Date(Date.parse(`${day}T12:00:00Z`) + 86_400_000 * offset)
    .toISOString()
    .slice(0, 10);
}
export function periodRange(period: Period, now: Date) {
  const today = dayInTehran(now);
  switch (period) {
    case "today":
      return { from: today, to: today };
    case "yesterday":
      return { from: shiftDay(today, -1), to: shiftDay(today, -1) };
    case "week":
      return { from: shiftDay(today, -6), to: today };
    case "month":
      return { from: shiftDay(today, -29), to: today };
    case "current":
      return {
        from: shiftDay(today, 1 - Number(persianDay.format(now))),
        to: today,
      };
    case "custom":
      return {};
  }
}
export type Range = { from?: string; to?: string };
export function inPeriod(instant: string | null, range: Range) {
  if (!instant) return !range.from && !range.to;
  const day = dayInTehran(instant);
  return (!range.from || day >= range.from) && (!range.to || day <= range.to);
}
export function parseMoneyInput(input: string): number | undefined {
  const normalized = normalizePersianSearch(input).replace(/[٬,]/g, "");
  const value = Number(normalized);
  return /^\d+$/.test(normalized) && Number.isSafeInteger(value)
    ? value
    : undefined;
}
