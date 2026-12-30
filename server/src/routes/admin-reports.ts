import { Hono } from 'hono';
import { z } from 'zod';
import { SalesReport, SalesTotals } from '../../../contract/api';
import { toDollars } from '../db/params';
import { ordersView } from '../db/views';
import { App } from '../env';
import { HttpError } from '../http/errors';
import { readQuery } from '../http/input';
import { requireStaff } from '../http/session';

const DAY_MS = 86_400_000;
const MAX_DAYS = 366;
const BEST_SELLERS = 10;

const reportQuery = z.object({
  /** First and last day, both included. */
  from: z.iso.date(),
  to: z.iso.date(),
  /** As `Date.getTimezoneOffset()` gives it, so days start at the reader's midnight. */
  offset: z.coerce.number().int().min(-840).max(840).default(0),
});

interface TotalsRow {
  revenue: number;
  orders: number;
  units: number;
}

export const adminReports = new Hono<App>()
  .use('*', requireStaff('admin'))
  /** Cancelled orders do not count. Categories and products leave out shipping and coupons. */
  .get('/sales', async (c) => {
    const { from, to, offset } = readQuery(c, reportQuery);
    const offsetMs = offset * 60_000;
    const start = Date.parse(from) + offsetMs;
    const end = Date.parse(to) + offsetMs + DAY_MS;
    const length = Math.round((end - start) / DAY_MS);
    if (length < 1 || length > MAX_DAYS) throw new HttpError(422, 'invalid', ['from', 'to']);

    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    const orders = `SELECT * FROM ${ordersView('?1')}
      WHERE status <> 'cancelled' AND placed_at >= ?2 AND placed_at < ?3`;
    const items = `(${orders}) o JOIN order_items i
      ON i.workspace_id = o.workspace_id AND i.order_id = o.id`;
    const sales = 'sum(i.price * i.quantity) AS revenue, sum(i.quantity) AS units';
    const totals = `SELECT coalesce(sum(total), 0) AS revenue, count(*) AS orders,
        coalesce(sum((SELECT sum(quantity) FROM order_items i
          WHERE i.workspace_id = o.workspace_id AND i.order_id = o.id)), 0) AS units
      FROM (${orders}) o`;

    const [current, previous, days, categories, products] = await DB.batch([
      DB.prepare(totals).bind(workspace, start, end),
      DB.prepare(totals).bind(workspace, start - length * DAY_MS, start),
      DB.prepare(
        `SELECT date((placed_at - ?4) / 1000, 'unixepoch') AS date, sum(total) AS revenue,
           count(*) AS orders
         FROM (${orders}) GROUP BY 1`,
      ).bind(workspace, start - length * DAY_MS, end, offsetMs),
      DB.prepare(
        `SELECT i.category AS slug, ${sales} FROM ${items} GROUP BY i.category
         ORDER BY revenue DESC`,
      ).bind(workspace, start, end),
      DB.prepare(
        `SELECT i.product_id AS productId, i.title, i.thumbnail, ${sales} FROM ${items}
         GROUP BY i.product_id ORDER BY revenue DESC LIMIT ${BEST_SELLERS}`,
      ).bind(workspace, start, end),
    ]);

    const byDate = new Map(
      (days.results as SalesReport['days']).map((day) => [day.date, day] as const),
    );
    // Days without orders are included, so the chart has no gaps.
    const calendar = (first: number) =>
      Array.from({ length }, (_, index) => {
        const date = new Date(first + index * DAY_MS).toISOString().slice(0, 10);
        const day = byDate.get(date);
        return { date, revenue: toDollars(day?.revenue ?? 0), orders: day?.orders ?? 0 };
      });
    return c.json<SalesReport>({
      totals: toTotals(current.results[0] as TotalsRow),
      previous: toTotals(previous.results[0] as TotalsRow),
      days: calendar(Date.parse(from)),
      previousDays: calendar(Date.parse(from) - length * DAY_MS),
      categories: inDollars(categories.results as SalesReport['categories']),
      products: inDollars(products.results as SalesReport['products']),
    });
  });

function toTotals({ revenue, orders, units }: TotalsRow): SalesTotals {
  return {
    revenue: toDollars(revenue),
    orders,
    units,
    averageOrder: orders === 0 ? 0 : toDollars(Math.round(revenue / orders)),
  };
}

function inDollars<T extends { revenue: number }>(rows: T[]): T[] {
  return rows.map((row) => ({ ...row, revenue: toDollars(row.revenue) }));
}
