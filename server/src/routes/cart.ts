import { Hono } from 'hono';
import { z } from 'zod';
import { Cart } from '../../../contract/api';
import { cartRows } from '../db/cart';
import { SUMMARY_COLUMNS, SummaryRow, toSummary } from '../db/products';
import { productsView } from '../db/views';
import { App } from '../env';
import { notFound } from '../http/errors';
import { readBody, readId } from '../http/input';
import { ownWorkspace } from '../http/session';

const quantityBody = z.strictObject({ quantity: z.number().int().min(0).max(10_000) });

export const cart = new Hono<App>()
  .get('/cart', async (c) => c.json(await readCart(c.env.DB, c.var.session.workspaceId)))
  /** Limited to the stock. Zero removes the product. */
  .put('/cart/:id', async (c) => {
    const id = readId(c);
    const { quantity } = await readBody(c, quantityBody);
    const { DB } = c.env;
    const stock = await DB.prepare(`SELECT stock FROM ${productsView('?1')} WHERE id = ?2`)
      .bind(c.var.session.workspaceId, id)
      .first<number>('stock');
    if (stock === null) throw notFound();

    const workspace = await ownWorkspace(c);
    const allowed = Math.min(quantity, stock);
    if (allowed === 0) {
      await DB.prepare('DELETE FROM cart_items WHERE workspace_id = ? AND product_id = ?')
        .bind(workspace, id)
        .run();
    } else {
      await DB.prepare(
        `INSERT INTO cart_items (workspace_id, product_id, quantity, added_at) VALUES (?, ?, ?, ?)
         ON CONFLICT DO UPDATE SET quantity = excluded.quantity`,
      )
        .bind(workspace, id, allowed, Date.now())
        .run();
    }
    return c.json(await readCart(DB, workspace));
  })
  .delete('/cart', async (c) => {
    await c.env.DB.prepare('DELETE FROM cart_items WHERE workspace_id = ?')
      .bind(c.var.session.workspaceId)
      .run();
    return c.body(null, 204);
  })
  .get('/wishlist', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT ${SUMMARY_COLUMNS} FROM wishlist_items w
       JOIN ${productsView('?1')} p ON p.id = w.product_id
       WHERE w.workspace_id = ?1 ORDER BY w.added_at DESC, w.product_id`,
    )
      .bind(c.var.session.workspaceId)
      .all<SummaryRow>();
    return c.json(results.map(toSummary));
  })
  .put('/wishlist/:id', async (c) => {
    const id = readId(c);
    const exists = await c.env.DB.prepare(`SELECT 1 FROM ${productsView('?1')} WHERE id = ?2`)
      .bind(c.var.session.workspaceId, id)
      .first();
    if (!exists) throw notFound();
    await c.env.DB.prepare(
      `INSERT INTO wishlist_items (workspace_id, product_id, added_at) VALUES (?, ?, ?)
       ON CONFLICT DO NOTHING`,
    )
      .bind(await ownWorkspace(c), id, Date.now())
      .run();
    return c.body(null, 204);
  })
  .delete('/wishlist/:id', async (c) => {
    await c.env.DB.prepare('DELETE FROM wishlist_items WHERE workspace_id = ? AND product_id = ?')
      .bind(c.var.session.workspaceId, readId(c))
      .run();
    return c.body(null, 204);
  });

async function readCart(db: D1Database, workspace: string): Promise<Cart> {
  const rows = await cartRows(db, workspace);
  return {
    lines: rows
      .filter(({ stock }) => stock > 0)
      .map((row) => ({ product: toSummary(row), quantity: Math.min(row.quantity, row.stock) })),
    unavailable: rows.filter(({ stock }) => stock === 0).map(toSummary),
  };
}
