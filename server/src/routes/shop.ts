import { Hono } from 'hono';
import { z } from 'zod';
import { AssistantReply, ShopConfig } from '../../../contract/api';
import { toDollars, toIso } from '../db/params';
import { SUMMARY_COLUMNS, SummaryRow, toSummary } from '../db/products';
import { productsView } from '../db/views';
import { askAssistant } from '../domain/assistant';
import { FREE_SHIPPING_FROM, SHIPPING_FEES } from '../domain/pricing';
import { App } from '../env';
import { notFound } from '../http/errors';
import { limit } from '../http/guards';
import { readBody, text } from '../http/input';

const question = z.strictObject({
  messages: z
    .array(z.strictObject({ role: z.enum(['user', 'assistant']), content: text(500) }))
    .min(1)
    .max(8)
    .refine((messages) => messages.at(-1)?.role === 'user'),
});

export const shop = new Hono<App>()
  .get('/config', async (c) => {
    const { results } = await c.env.DB.prepare('SELECT * FROM exchange_rates').all<{
      currency: string;
      rate: number;
      updated_at: number;
    }>();
    return c.json<ShopConfig>({
      shipping: {
        standard: toDollars(SHIPPING_FEES.standard),
        express: toDollars(SHIPPING_FEES.express),
      },
      freeShippingFrom: toDollars(FREE_SHIPPING_FROM),
      rates: Object.fromEntries([['USD', 1], ...results.map((row) => [row.currency, row.rate])]),
      ratesUpdatedAt: toIso(Math.min(...results.map((row) => row.updated_at))),
    });
  })
  .get('/images/:id', async (c) => {
    const image = await c.env.DB.prepare('SELECT type, data FROM images WHERE id = ?')
      .bind(c.req.param('id'))
      .first<{ type: string; data: number[] }>();
    if (!image) throw notFound();
    return c.body(new Uint8Array(image.data), 200, {
      'Content-Type': image.type,
      'Content-Security-Policy': "default-src 'none'",
      'Cache-Control': 'private, max-age=31536000, immutable',
    });
  })
  .post('/assistant', async (c) => {
    await limit(c, c.env.ASSISTANT_LIMIT);
    const { messages } = await readBody(c, question);
    const { results } = await c.env.DB.prepare(
      `SELECT ${SUMMARY_COLUMNS} FROM ${productsView('?1')} p WHERE p.stock > 0 ORDER BY p.id`,
    )
      .bind(c.var.session.workspaceId)
      .all<SummaryRow>();
    const products = results.map(toSummary);
    const { reply, ids } = await askAssistant(c.env.AI, messages, products);
    return c.json<AssistantReply>({
      reply,
      products: ids.flatMap((id) => products.find((product) => product.id === id) ?? []),
    });
  });
