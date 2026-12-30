import { SalesReport as SalesAnswer } from '@contract/api';
import { parseDateText, toDateText } from '@core/dates/date-text';

export interface SalesDay {
  date: Date;
  revenue: number;
  orders: number;
}

export type ProductSales = SalesAnswer['products'][number];
export type CategorySales = SalesAnswer['categories'][number];

/** As the server sends it, with real dates. */
export interface SalesReport extends Omit<SalesAnswer, 'days' | 'previousDays'> {
  /** One entry per day, oldest first, including days without sales. */
  days: SalesDay[];
  /** The same number of days, right before `days`. */
  previousDays: SalesDay[];
}

/** Calendar dates like `2026-01-31`, both included. */
export interface DateRange {
  from: string;
  to: string;
}

export function toSalesReport(answer: SalesAnswer): SalesReport {
  return {
    ...answer,
    days: answer.days.map(toSalesDay),
    previousDays: answer.previousDays.map(toSalesDay),
  };
}

/** The last `length` days, today included. */
export function lastDays(length: number, today = new Date()): DateRange {
  const first = new Date(today.getFullYear(), today.getMonth(), today.getDate() - length + 1);
  return { from: toDateText(first), to: toDateText(today) };
}

/** The longest range the server reports on. */
const MAX_DAYS = 366;

/** Null when a date is missing, or the range is backwards or too long. */
export function toRange(from: string | undefined, to: string | undefined): DateRange | null {
  const [first, last] = [parseDateText(from), parseDateText(to)];
  if (!first || !last) return null;
  // Rounded, because a day is an hour shorter or longer when the clocks change.
  const days = Math.round((last.getTime() - first.getTime()) / 86_400_000) + 1;
  return days >= 1 && days <= MAX_DAYS ? { from: toDateText(first), to: toDateText(last) } : null;
}

/** `0.25` for a quarter more than before, or null when there is nothing to compare with. */
export function changeRatio(current: number, previous: number): number | null {
  return previous > 0 ? current / previous - 1 : null;
}

function toSalesDay({ date, ...sales }: SalesAnswer['days'][number]): SalesDay {
  return { ...sales, date: parseDateText(date) ?? new Date(date) };
}
