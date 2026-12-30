import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import { adoptProducts, findProduct } from '../db/products';
import { App } from '../env';
import { HttpError, notFound } from '../http/errors';
import { money, readBody, readId, text } from '../http/input';
import { BASE_WORKSPACE, requireStaff } from '../http/session';

/** These keep one visitor from filling the database. */
const MAX_PRODUCTS = 100;
const MAX_IMAGES = 40;
const MAX_IMAGE_BYTES = 300_000;

/** The only places the site's security policy loads pictures from. */
const picture = z
  .string()
  .max(300)
  .regex(/^(https:\/\/cdn\.dummyjson\.com\/[\w./%-]+|\/api\/images\/[\da-f-]{36})$/);
const size = z.number().min(0).max(100_000).default(0);

const productBody = z.strictObject({
  title: text(120),
  description: text(2000),
  category: z
    .string()
    .max(60)
    .regex(/^[a-z\d]+(-[a-z\d]+)*$/),
  brand: z.string().trim().max(60).nullish(),
  /** After the discount. */
  price: money.refine((cents) => cents > 0),
  discountPercentage: z.number().min(0).max(95).default(0),
  stock: z.number().int().min(0).max(100_000),
  sku: z.string().trim().max(40).default(''),
  weight: size,
  dimensions: z.strictObject({ width: size, height: size, depth: size }).prefault({}),
  warrantyInformation: text(100),
  shippingInformation: text(100),
  returnPolicy: text(100),
  minimumOrderQuantity: z.number().int().min(1).max(10_000).default(1),
  tags: z.array(text(30)).max(10).default([]),
  images: z.array(picture).min(1).max(8),
});

const COLUMNS = [
  'title',
  'description',
  'category',
  'brand',
  'price',
  'discount',
  'stock',
  'sku',
  'weight',
  'width',
  'height',
  'depth',
  'warranty',
  'shipping',
  'returns',
  'min_order',
  'tags',
  'images',
  'thumbnail',
  'updated_at',
];

export const adminProducts = new Hono<App>()
  .use('*', requireStaff('admin'))
  .post('/', async (c) => {
    const product = await readBody(c, productBody);
    const workspace = c.var.session.workspaceId;
    const now = Date.now();
    // Deleted products count too, so their ids are never used again.
    const id = await c.env.DB.prepare(
      `INSERT INTO products (workspace_id, id, created_at, ${COLUMNS.join(', ')})
       SELECT ?, (SELECT max(id) + 1 FROM products WHERE workspace_id IN (?1, '${BASE_WORKSPACE}')),
         ?, ${COLUMNS.map(() => '?').join(', ')}
       WHERE (SELECT count(*) FROM products WHERE workspace_id = ?1 AND id NOT IN (
         SELECT id FROM products WHERE workspace_id = '${BASE_WORKSPACE}')) < ${MAX_PRODUCTS}
       RETURNING id`,
    )
      .bind(workspace, now, ...columnValues(product, now))
      .first<number>('id');
    if (id === null) throw new HttpError(409, 'limit_reached');
    return c.json(await findProduct(c.env.DB, workspace, id), 201);
  })
  .put('/:id', async (c) => {
    const id = readId(c);
    const product = await readBody(c, productBody);
    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    const [, { meta }] = await DB.batch([
      adoptProducts(DB, workspace, [id]),
      DB.prepare(
        `UPDATE products SET ${COLUMNS.map((column) => `${column} = ?`).join(', ')}
         WHERE workspace_id = ? AND id = ? AND deleted = 0`,
      ).bind(...columnValues(product, Date.now()), workspace, id),
    ]);
    if (meta.changes === 0) throw notFound();
    return c.json(await findProduct(DB, workspace, id));
  })
  /** The row stays, marked as deleted, so it keeps hiding the starting product. */
  .delete('/:id', async (c) => {
    const id = readId(c);
    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    const [, { meta }] = await DB.batch([
      adoptProducts(DB, workspace, [id]),
      DB.prepare(
        'UPDATE products SET deleted = 1 WHERE workspace_id = ? AND id = ? AND deleted = 0',
      ).bind(workspace, id),
    ]);
    if (meta.changes === 0) throw notFound();
    return c.body(null, 204);
  })
  /** The body is the picture itself. The app makes it smaller before sending it. */
  .post(
    '/images',
    bodyLimit({
      maxSize: MAX_IMAGE_BYTES,
      onError: () => {
        throw new HttpError(413, 'image_too_large');
      },
    }),
    async (c) => {
      const data = new Uint8Array(await c.req.arrayBuffer());
      const type = pictureType(data);
      if (!type) throw new HttpError(415, 'image_expected');
      const id = crypto.randomUUID();
      const { meta } = await c.env.DB.prepare(
        `INSERT INTO images (id, workspace_id, type, data) SELECT ?1, ?2, ?3, ?4
         WHERE (SELECT count(*) FROM images WHERE workspace_id = ?2) < ${MAX_IMAGES}`,
      )
        .bind(id, c.var.session.workspaceId, type, data)
        .run();
      if (meta.changes === 0) throw new HttpError(409, 'limit_reached');
      return c.json({ url: `/api/images/${id}` }, 201);
    },
  );

/** In the order of COLUMNS. */
function columnValues(product: z.output<typeof productBody>, now: number): unknown[] {
  return [
    product.title,
    product.description,
    product.category,
    product.brand || null,
    product.price,
    product.discountPercentage,
    product.stock,
    product.sku || `${product.category.slice(0, 3)}-${now.toString(36)}`.toUpperCase(),
    product.weight,
    product.dimensions.width,
    product.dimensions.height,
    product.dimensions.depth,
    product.warrantyInformation,
    product.shippingInformation,
    product.returnPolicy,
    product.minimumOrderQuantity,
    JSON.stringify(product.tags),
    JSON.stringify(product.images),
    product.images[0],
    now,
  ];
}

/** Read from the first bytes, because the declared type can be anything. */
function pictureType(data: Uint8Array): string | null {
  const start = String.fromCharCode(...data.slice(0, 12));
  if (start.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  if (start.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  return start.startsWith('RIFF') && start.endsWith('WEBP') ? 'image/webp' : null;
}
