import { BASE_WORKSPACE } from '../http/session';

const DAY_MS = 86_400_000;
/** The day that tools/build-seed.mjs dates the sample orders back from. */
const SAMPLE_ANCHOR = Date.UTC(2026, 0, 1);

/**
 * What one visitor sees of a table: their own rows, and the starting rows they have not replaced.
 * `workspace` is the placeholder of the visitor's workspace id.
 */
function visible(table: string, key: string, workspace: string): string {
  return `SELECT * FROM ${table} t
    WHERE t.workspace_id = ${workspace}
       OR (t.workspace_id = '${BASE_WORKSPACE}' AND NOT EXISTS (
            SELECT 1 FROM ${table} own
            WHERE own.workspace_id = ${workspace} AND own.${key} = t.${key}))`;
}

export function productsView(workspace: string): string {
  return `(SELECT * FROM (${visible('products', 'id', workspace)}) WHERE deleted = 0)`;
}

export function couponsView(workspace: string): string {
  return `(SELECT c.*, (
      SELECT count(*) FROM orders o
      WHERE o.workspace_id = ${workspace} AND o.coupon_code = c.code AND o.status <> 'cancelled'
    ) AS uses
    FROM (${visible('coupons', 'code', workspace)}) c WHERE c.deleted = 0)`;
}

/**
 * Sample orders move forward one day every day, so they never look old. Those dated later today
 * appear once their time comes.
 */
export function ordersView(workspace: string, now = Date.now()): string {
  const shift = sampleShift(now);
  const moved = (column: string) =>
    `CASE workspace_id WHEN '${BASE_WORKSPACE}' THEN ${column} + ${shift} ELSE ${column} END AS ${column}`;
  return `(SELECT * FROM (
    SELECT workspace_id, id, request_id, sample, status, name, email, phone, address, city,
      shipping_method, payment_method, payment_status, coupon_code, subtotal, items_total,
      coupon_discount, shipping_fee, total,
      ${['placed_at', 'shipped_at', 'delivered_at', 'cancelled_at'].map(moved).join(', ')}
    FROM (${visible('orders', 'id', workspace)})
  ) WHERE placed_at <= ${now})`;
}

export function sampleShift(now: number): number {
  return Math.floor((now - SAMPLE_ANCHOR) / DAY_MS) * DAY_MS;
}
