import { Hono } from 'hono';
import { z } from 'zod';
import {
  AdminOrderPage,
  AdminSummary,
  CustomerPage,
  CustomerSummary,
  OrderStatus,
} from '../../../contract/api';
import { changeStatus, findOrder, ORDER_COLUMNS, OrderRow, toAdminOrder } from '../db/orders';
import { contains, Params, toDollars, toIso, where } from '../db/params';
import { ordersView, productsView } from '../db/views';
import { DEMO_STAFF } from '../domain/demo-staff';
import { App } from '../env';
import { HttpError, notFound } from '../http/errors';
import { limit } from '../http/guards';
import { paging, readBody, readQuery } from '../http/input';
import { requireStaff, signInStaff, signOutStaff } from '../http/session';
import { describe } from './account';
import { adminCoupons } from './admin-coupons';
import { adminProducts } from './admin-products';
import { adminReports } from './admin-reports';

const STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'] as const;
const LOW_STOCK_MAX = 10;

const credentials = z.strictObject({
  username: z.string().max(60),
  password: z.string().max(100),
});
const orderQuery = z.object({
  q: z.string().trim().max(100).optional(),
  status: z.enum(STATUSES).optional(),
  customer: z.string().trim().toLowerCase().max(120).optional(),
  ...paging,
});
const customerQuery = z.object({
  q: z.string().trim().max(100).optional(),
  sort: z.enum(['spent', 'orders', 'recent', 'name']).default('recent'),
  ...paging,
});
const statusBody = z.strictObject({
  ids: z.array(z.string().max(40)).min(1).max(100),
  status: z.enum(['shipped', 'delivered', 'cancelled']),
});

const CUSTOMER_SORTS = {
  spent: 'spent DESC',
  orders: 'orders DESC',
  recent: 'last_order DESC',
  name: 'name COLLATE NOCASE',
};

export const admin = new Hono<App>()
  .post('/login', async (c) => {
    await limit(c, c.env.LOGIN_LIMIT);
    const { username, password } = await readBody(c, credentials);
    const member = DEMO_STAFF.find(
      (candidate) => candidate.username === username && candidate.password === password,
    );
    if (!member) throw new HttpError(401, 'wrong_credentials');
    await signInStaff(c, member.username);
    return c.json(describe(c.var.session));
  })
  .post('/logout', async (c) => {
    await signOutStaff(c);
    return c.body(null, 204);
  })
  // Everything below needs a signed-in member of staff.
  .use('*', requireStaff())
  .get('/summary', async (c) => {
    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    const [counts, stock] = await DB.batch([
      DB.prepare(`SELECT status, count(*) AS count FROM ${ordersView('?1')} GROUP BY status`).bind(
        workspace,
      ),
      DB.prepare(
        `SELECT count(*) AS products, total(stock = 0) AS outOfStock,
           total(stock BETWEEN 1 AND ${LOW_STOCK_MAX}) AS lowStock
         FROM ${productsView('?1')}`,
      ).bind(workspace),
    ]);
    const byStatus = new Map(
      (counts.results as { status: OrderStatus; count: number }[]).map((row) => [
        row.status,
        row.count,
      ]),
    );
    return c.json<AdminSummary>({
      orders: Object.fromEntries(
        STATUSES.map((status) => [status, byStatus.get(status) ?? 0]),
      ) as Record<OrderStatus, number>,
      ...(stock.results[0] as Omit<AdminSummary, 'orders'>),
    });
  })
  .get('/orders', async (c) => {
    const query = readQuery(c, orderQuery);
    const params = new Params();
    const view = ordersView(params.add(c.var.session.workspaceId));
    const conditions: string[] = [];
    if (query.q) conditions.push(contains(['o.id', 'o.name', 'o.email'], query.q, params));
    if (query.status) conditions.push(`o.status = ${params.add(query.status)}`);
    if (query.customer) conditions.push(`lower(o.email) = ${params.add(query.customer)}`);

    const { DB } = c.env;
    const filter = where(conditions);
    const count = DB.prepare(`SELECT count(*) AS total FROM ${view} o ${filter}`).bind(
      ...params.values,
    );
    const page = DB.prepare(
      `SELECT ${ORDER_COLUMNS} FROM ${view} o ${filter} ORDER BY o.placed_at DESC, o.id DESC
       LIMIT ${params.add(query.limit)} OFFSET ${params.add(query.skip)}`,
    ).bind(...params.values);
    const [totals, rows] = await DB.batch([count, page]);
    return c.json<AdminOrderPage>({
      orders: (rows.results as OrderRow[]).map(toAdminOrder),
      total: (totals.results[0] as { total: number }).total,
      skip: query.skip,
      limit: query.limit,
    });
  })
  .get('/orders/:id', async (c) => {
    const row = await findOrder(c.env.DB, c.var.session.workspaceId, c.req.param('id'));
    if (!row) throw notFound();
    return c.json(toAdminOrder(row));
  })
  /** One order or many. Answers with the ids that moved, so the app can report the rest. */
  .post('/orders/status', async (c) => {
    const { ids, status } = await readBody(c, statusBody);
    if (status === 'cancelled' && c.var.session.staff?.role !== 'admin') {
      throw new HttpError(403, 'forbidden');
    }
    const updated = await changeStatus(c.env.DB, c.var.session.workspaceId, ids, status);
    return c.json({ updated });
  })
  .get('/customers', async (c) => {
    const query = readQuery(c, customerQuery);
    const params = new Params();
    const view = ordersView(params.add(c.var.session.workspaceId));
    const filter = query.q ? `WHERE ${contains(['name', 'email', 'city'], query.q, params)}` : '';
    // With max(), SQLite takes the other columns from the same row: the latest order.
    const { results } = await c.env.DB.prepare(
      `SELECT *, count(*) OVER () AS total FROM (
         SELECT name, email, phone, city, count(*) AS orders, max(placed_at) AS last_order,
           sum(CASE status WHEN 'cancelled' THEN 0 ELSE total END) AS spent
         FROM ${view} GROUP BY lower(email)
       ) ${filter}
       ORDER BY ${CUSTOMER_SORTS[query.sort]}, email
       LIMIT ${params.add(query.limit)} OFFSET ${params.add(query.skip)}`,
    )
      .bind(...params.values)
      .all<Omit<CustomerSummary, 'lastOrderAt'> & { last_order: number; total: number }>();
    return c.json<CustomerPage>({
      customers: results.map(({ name, email, phone, city, orders, spent, last_order }) => ({
        name,
        email,
        phone,
        city,
        orders,
        spent: toDollars(spent),
        lastOrderAt: toIso(last_order),
      })),
      total: results[0]?.total ?? 0,
      skip: query.skip,
      limit: query.limit,
    });
  })
  .route('/products', adminProducts)
  .route('/coupons', adminCoupons)
  .route('/reports', adminReports);
