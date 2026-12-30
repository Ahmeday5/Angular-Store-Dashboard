import { SUMMARY_COLUMNS, SummaryRow } from './products';
import { productsView } from './views';

export type CartRow = SummaryRow & { quantity: number };

/** Cart lines with today's price and stock. Deleted products drop out. */
export async function cartRows(db: D1Database, workspace: string): Promise<CartRow[]> {
  const { results } = await db
    .prepare(
      `SELECT ${SUMMARY_COLUMNS}, k.quantity FROM cart_items k
       JOIN ${productsView('?1')} p ON p.id = k.product_id
       WHERE k.workspace_id = ?1 ORDER BY k.added_at, k.product_id`,
    )
    .bind(workspace)
    .all<CartRow>();
  return results;
}
