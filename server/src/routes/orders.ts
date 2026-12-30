import { Context, Hono } from 'hono';
import { z } from 'zod';
import { Order, Quote } from '../../../contract/api';
import { CartRow, cartRows } from '../db/cart';
import { findCoupon } from '../db/coupons';
import { changeStatus, findOrder, ORDER_COLUMNS, OrderRow, toOrder } from '../db/orders';
import { toDollars } from '../db/params';
import { adoptProducts } from '../db/products';
import { ordersView } from '../db/views';
import { Amounts, couponProblem, priceOrder } from '../domain/pricing';
import { App } from '../env';
import { brokeConstraint, HttpError, notFound } from '../http/errors';
import { email, phone, readBody, text } from '../http/input';

/** Keeps one visitor from filling the database. */
const MAX_ORDERS = 200;

const choices = {
  shippingMethod: z.enum(['standard', 'express']).default('standard'),
  couponCode: z.string().trim().toUpperCase().max(30).nullish(),
};
const quoteBody = z.strictObject(choices);
const orderBody = z.strictObject({
  ...choices,
  requestId: z.uuid(),
  paymentMethod: z.enum(['cash', 'card']),
  customer: z.strictObject({
    name: text(80),
    email,
    phone,
    address: text(200),
    city: text(80),
  }),
  /** What the customer saw, so a price that changed meanwhile is never charged unnoticed. */
  expectedTotal: z.number(),
});
/** A test payment. It never asks for card details. */
const paymentBody = z.strictObject({ outcome: z.enum(['approve', 'decline']) });

interface PricedCart {
  rows: CartRow[];
  amounts: Amounts;
  couponCode: string | null;
}

export const orders = new Hono<App>()
  .post('/checkout/quote', async (c) => {
    const { amounts, couponCode } = await priceCart(c, await readBody(c, quoteBody));
    return c.json<Quote>({
      couponCode,
      subtotal: toDollars(amounts.subtotal),
      itemsTotal: toDollars(amounts.itemsTotal),
      couponDiscount: toDollars(amounts.couponDiscount),
      shippingFee: toDollars(amounts.shippingFee),
      total: toDollars(amounts.total),
      untilFreeShipping: toDollars(amounts.untilFreeShipping),
    });
  })
  .get('/orders', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT ${ORDER_COLUMNS} FROM ${ordersView('?1')} o WHERE o.sample = 0
       ORDER BY o.placed_at DESC`,
    )
      .bind(c.var.session.workspaceId)
      .all<OrderRow>();
    return c.json(results.map(toOrder));
  })
  .post('/orders', async (c) => {
    const body = await readBody(c, orderBody);
    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    const earlier = await findByRequest(DB, workspace, body.requestId);
    if (earlier) return c.json(earlier);

    const { rows, amounts, couponCode } = await priceCart(c, body);
    if (Math.round(body.expectedTotal * 100) !== amounts.total) {
      throw new HttpError(409, 'price_changed');
    }
    const placed = await DB.prepare(
      'SELECT count(*) AS placed FROM orders WHERE workspace_id = ? AND sample = 0',
    )
      .bind(workspace)
      .first<number>('placed');
    if ((placed ?? 0) >= MAX_ORDERS) throw new HttpError(409, 'limit_reached');

    const now = Date.now();
    const id = `HLD-${now.toString(36).toUpperCase()}${suffix()}`;
    const items = JSON.stringify(rows);
    try {
      // One transaction: either everything is saved, or nothing.
      await DB.batch([
        adoptProducts(
          DB,
          workspace,
          rows.map((row) => row.id),
        ),
        // The table refuses a stock below zero, which cancels the whole order.
        DB.prepare(
          `UPDATE products SET stock = stock - (item.value ->> 'quantity'), updated_at = ?3
           FROM json_each(?2) AS item
           WHERE products.workspace_id = ?1 AND products.id = item.value ->> 'id'`,
        ).bind(workspace, items, now),
        DB.prepare(
          `INSERT INTO orders (workspace_id, id, request_id, status, placed_at, name, email, phone,
             address, city, shipping_method, payment_method, payment_status, coupon_code, subtotal,
             items_total, coupon_discount, shipping_fee, total)
           VALUES (?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?, ?, ?, ?, ?)`,
        ).bind(
          workspace,
          id,
          body.requestId,
          now,
          body.customer.name,
          body.customer.email,
          body.customer.phone,
          body.customer.address,
          body.customer.city,
          body.shippingMethod,
          body.paymentMethod,
          couponCode,
          amounts.subtotal,
          amounts.itemsTotal,
          amounts.couponDiscount,
          amounts.shippingFee,
          amounts.total,
        ),
        DB.prepare(
          `INSERT INTO order_items
             (workspace_id, order_id, product_id, title, thumbnail, category, price, quantity)
           SELECT ?1, ?2, value ->> 'id', value ->> 'title', value ->> 'thumbnail',
             value ->> 'category', value ->> 'price', value ->> 'quantity'
           FROM json_each(?3)`,
        ).bind(workspace, id, items),
        DB.prepare('DELETE FROM cart_items WHERE workspace_id = ?').bind(workspace),
      ]);
    } catch (error) {
      if (brokeConstraint(error, 'CHECK')) throw new HttpError(409, 'out_of_stock');
      const twin =
        brokeConstraint(error, 'UNIQUE') && (await findByRequest(DB, workspace, body.requestId));
      if (twin) return c.json(twin);
      throw error;
    }
    return c.json(await ownOrder(c, id), 201);
  })
  .get('/orders/:id', async (c) => c.json(await ownOrder(c, c.req.param('id'))))
  .post('/orders/:id/pay', async (c) => {
    const { outcome } = await readBody(c, paymentBody);
    const id = c.req.param('id');
    const order = await ownOrder(c, id);
    const payable =
      order.paymentMethod === 'card' &&
      order.paymentStatus === 'unpaid' &&
      order.status === 'pending';
    if (!payable) throw new HttpError(409, 'not_payable');
    if (outcome === 'decline') throw new HttpError(402, 'payment_declined');
    await c.env.DB.prepare(
      `UPDATE orders SET payment_status = 'paid'
       WHERE workspace_id = ? AND id = ? AND status = 'pending' AND payment_status = 'unpaid'`,
    )
      .bind(c.var.session.workspaceId, id)
      .run();
    return c.json(await ownOrder(c, id));
  })
  .post('/orders/:id/cancel', async (c) => {
    const id = c.req.param('id');
    await ownOrder(c, id);
    const moved = await changeStatus(c.env.DB, c.var.session.workspaceId, [id], 'cancelled');
    if (moved.length === 0) throw new HttpError(409, 'status_not_allowed');
    return c.json(await ownOrder(c, id));
  })
  /** Puts what is still available back in the cart, on top of what is already there. */
  .post('/orders/:id/reorder', async (c) => {
    const order = await ownOrder(c, c.req.param('id'));
    await c.env.DB.prepare(
      `INSERT INTO cart_items (workspace_id, product_id, quantity, added_at)
       SELECT ?1, value ->> 'productId', value ->> 'quantity', ?3 FROM json_each(?2) WHERE true
       ON CONFLICT DO UPDATE SET quantity = quantity + excluded.quantity`,
    )
      .bind(c.var.session.workspaceId, JSON.stringify(order.lines), Date.now())
      .run();
    return c.body(null, 204);
  });

async function priceCart(
  c: Context<App>,
  { shippingMethod, couponCode }: z.output<typeof quoteBody>,
): Promise<PricedCart> {
  const { DB } = c.env;
  const workspace = c.var.session.workspaceId;
  const rows = (await cartRows(DB, workspace))
    .filter(({ stock }) => stock > 0)
    .map((row) => ({ ...row, quantity: Math.min(row.quantity, row.stock) }));
  if (rows.length === 0) throw new HttpError(409, 'cart_empty');

  const coupon = couponCode ? await findCoupon(DB, workspace, couponCode) : null;
  if (couponCode) {
    const { itemsTotal } = priceOrder(rows, shippingMethod, null);
    const problem = couponProblem(coupon, itemsTotal, Date.now());
    if (problem) throw new HttpError(422, problem, ['couponCode']);
  }
  return {
    rows,
    amounts: priceOrder(rows, shippingMethod, coupon),
    couponCode: coupon?.code ?? null,
  };
}

/** Sample orders belong to the admin area only. */
async function ownOrder(c: Context<App>, id: string): Promise<Order> {
  const row = await findOrder(c.env.DB, c.var.session.workspaceId, id);
  if (!row || row.sample === 1) throw notFound();
  return toOrder(row);
}

async function findByRequest(
  db: D1Database,
  workspace: string,
  requestId: string,
): Promise<Order | null> {
  const id = await db
    .prepare('SELECT id FROM orders WHERE workspace_id = ? AND request_id = ?')
    .bind(workspace, requestId)
    .first<string>('id');
  const row = id && (await findOrder(db, workspace, id));
  return row ? toOrder(row) : null;
}

/** Tells apart orders placed in the same millisecond. */
function suffix(): string {
  const [value] = crypto.getRandomValues(new Uint16Array(1));
  return (value % 1296).toString(36).toUpperCase().padStart(2, '0');
}
