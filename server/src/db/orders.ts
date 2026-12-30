import {
  AdminOrder,
  Order,
  OrderLine,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingMethod,
} from '../../../contract/api';
import { BASE_WORKSPACE } from '../http/session';
import { toDollars, toIso } from './params';
import { ordersView, sampleShift } from './views';

/** Every status an order can move to, and the one it has to come from. */
const COMES_FROM: Record<OrderStatus, OrderStatus | null> = {
  pending: null,
  shipped: 'pending',
  delivered: 'shipped',
  cancelled: 'pending',
};

export interface OrderRow {
  id: string;
  sample: number;
  status: OrderStatus;
  placed_at: number;
  shipped_at: number | null;
  delivered_at: number | null;
  cancelled_at: number | null;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  shipping_method: ShippingMethod;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  coupon_code: string | null;
  subtotal: number;
  items_total: number;
  coupon_discount: number;
  shipping_fee: number;
  total: number;
  lines: string;
}

/** To be used with `ordersView` under the name `o`. */
export const ORDER_COLUMNS = `o.*, (
  SELECT json_group_array(json_object('productId', i.product_id, 'title', i.title,
    'thumbnail', i.thumbnail, 'price', i.price, 'quantity', i.quantity))
  FROM order_items i WHERE i.workspace_id = o.workspace_id AND i.order_id = o.id
) AS lines`;

export function toOrder(row: OrderRow): Order {
  return {
    id: row.id,
    placedAt: toIso(row.placed_at),
    shippedAt: toIsoOrNull(row.shipped_at),
    deliveredAt: toIsoOrNull(row.delivered_at),
    cancelledAt: toIsoOrNull(row.cancelled_at),
    status: row.status,
    customer: {
      name: row.name,
      email: row.email,
      phone: row.phone,
      address: row.address,
      city: row.city,
    },
    shippingMethod: row.shipping_method,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    couponCode: row.coupon_code,
    subtotal: toDollars(row.subtotal),
    itemsTotal: toDollars(row.items_total),
    couponDiscount: toDollars(row.coupon_discount),
    shippingFee: toDollars(row.shipping_fee),
    total: toDollars(row.total),
    lines: (JSON.parse(row.lines) as OrderLine[]).map((line) => ({
      ...line,
      price: toDollars(line.price),
    })),
  };
}

function toIsoOrNull(time: number | null): string | null {
  return time === null ? null : toIso(time);
}

export function toAdminOrder(row: OrderRow): AdminOrder {
  return { ...toOrder(row), sample: row.sample === 1 };
}

export function findOrder(db: D1Database, workspace: string, id: string): Promise<OrderRow | null> {
  return db
    .prepare(`SELECT ${ORDER_COLUMNS} FROM ${ordersView('?1')} o WHERE o.id = ?2`)
    .bind(workspace, id)
    .first<OrderRow>();
}

/**
 * Moves orders to a status and returns the ids that moved. The others were missing, not at the
 * step before it, or waiting for a card payment. Cancelling puts the products back in stock.
 */
export async function changeStatus(
  db: D1Database,
  workspace: string,
  ids: readonly string[],
  status: OrderStatus,
): Promise<string[]> {
  const from = COMES_FROM[status];
  if (!from) return [];
  const now = Date.now();
  const chosen = JSON.stringify(ids);
  const statements = adoptOrders(db, workspace, chosen, now);

  if (status === 'cancelled') {
    // Sample orders never took anything from the stock.
    statements.push(
      db
        .prepare(
          `UPDATE products SET stock = stock + back.quantity
           FROM (
             SELECT i.product_id, sum(i.quantity) AS quantity
             FROM order_items i JOIN orders o USING (workspace_id)
             WHERE o.id = i.order_id AND o.workspace_id = ?1 AND o.sample = 0
               AND o.status = ?3 AND o.id IN (SELECT value FROM json_each(?2))
             GROUP BY i.product_id
           ) AS back
           WHERE products.workspace_id = ?1 AND products.id = back.product_id`,
        )
        .bind(workspace, chosen, from),
    );
  }
  statements.push(
    db
      .prepare(
        `UPDATE orders SET status = ?4, ${status}_at = ?5,
           payment_status = CASE
             WHEN ?4 = 'delivered' THEN 'paid'
             WHEN ?4 = 'cancelled' AND payment_status = 'paid' THEN 'refunded'
             ELSE payment_status END
         WHERE workspace_id = ?1 AND status = ?3 AND id IN (SELECT value FROM json_each(?2))
           AND placed_at <= ?5
           AND (?4 <> 'shipped' OR payment_method = 'cash' OR payment_status = 'paid')
         RETURNING id`,
      )
      .bind(workspace, chosen, from, status, now),
  );
  const results = await db.batch<{ id: string }>(statements);
  return results[results.length - 1].results.map(({ id }) => id);
}

/** Copies starting orders into the workspace with the dates they show now. */
function adoptOrders(
  db: D1Database,
  workspace: string,
  ids: string,
  now: number,
): D1PreparedStatement[] {
  const same = `id, sample, status, name, email, phone, address, city, shipping_method,
    payment_method, payment_status, coupon_code, subtotal, items_total, coupon_discount,
    shipping_fee, total`;
  const items = 'order_id, product_id, title, thumbnail, category, price, quantity';
  return [
    db
      .prepare(
        `INSERT INTO orders
           (workspace_id, ${same}, placed_at, shipped_at, delivered_at, cancelled_at)
         SELECT ?1, ${same}, placed_at + ?3, shipped_at + ?3, delivered_at + ?3, cancelled_at + ?3
         FROM orders
         WHERE workspace_id = '${BASE_WORKSPACE}' AND id IN (SELECT value FROM json_each(?2))
           AND placed_at + ?3 <= ?4
         ON CONFLICT DO NOTHING`,
      )
      .bind(workspace, ids, sampleShift(now), now),
    db
      .prepare(
        `INSERT INTO order_items (workspace_id, ${items})
         SELECT ?1, ${items} FROM order_items
         WHERE workspace_id = '${BASE_WORKSPACE}'
           AND order_id IN (SELECT id FROM orders WHERE workspace_id = ?1
             AND id IN (SELECT value FROM json_each(?2)))
         ON CONFLICT DO NOTHING`,
      )
      .bind(workspace, ids),
  ];
}
