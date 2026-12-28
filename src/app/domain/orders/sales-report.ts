import { Order } from './order.model';

export interface SalesDay {
  date: Date;
  revenue: number;
  orders: number;
}

export interface SalesTotals {
  revenue: number;
  orders: number;
  averageOrder: number;
}

export interface ProductSales {
  productId: number;
  title: string;
  thumbnail: string;
  units: number;
  revenue: number;
}

export interface SalesReport {
  /** One entry per day, oldest first, including days without sales. */
  days: SalesDay[];
  /** The same number of days, right before `days`. */
  previousDays: SalesDay[];
  totals: SalesTotals;
  previousTotals: SalesTotals;
  /** Highest revenue first. */
  products: ProductSales[];
}

/** Sales for the last `length` days, today included. Cancelled orders do not count. */
export function salesReport(
  orders: readonly Order[],
  length: number,
  today = new Date(),
): SalesReport {
  const calendar = Array.from({ length: length * 2 }, (_, index): SalesDay => {
    // Built from the calendar date, so a clock change cannot skip or repeat a day.
    const offset = length * 2 - 1 - index;
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    return { date, revenue: 0, orders: 0 };
  });
  const byDate = new Map(calendar.map((day) => [day.date.toDateString(), day]));
  const days = calendar.slice(length);
  const products = new Map<number, ProductSales>();

  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    const placedAt = new Date(order.placedAt);
    const day = byDate.get(placedAt.toDateString());
    if (!day) continue;
    day.revenue += order.total;
    day.orders++;
    if (day.date >= days[0].date) addProducts(products, order);
  }

  const previousDays = calendar.slice(0, length);
  return {
    days,
    previousDays,
    totals: totalsOf(days),
    previousTotals: totalsOf(previousDays),
    products: [...products.values()].sort((a, b) => b.revenue - a.revenue),
  };
}

/** `0.25` for a quarter more than before, or null when there is nothing to compare with. */
export function changeRatio(current: number, previous: number): number | null {
  return previous > 0 ? current / previous - 1 : null;
}

function addProducts(products: Map<number, ProductSales>, order: Order): void {
  for (const { productId, title, thumbnail, price, quantity } of order.lines) {
    const sales = products.get(productId) ?? { productId, title, thumbnail, units: 0, revenue: 0 };
    sales.units += quantity;
    sales.revenue += price * quantity;
    products.set(productId, sales);
  }
}

function totalsOf(days: readonly SalesDay[]): SalesTotals {
  const revenue = days.reduce((sum, day) => sum + day.revenue, 0);
  const orders = days.reduce((sum, day) => sum + day.orders, 0);
  return { revenue, orders, averageOrder: orders > 0 ? revenue / orders : 0 };
}
