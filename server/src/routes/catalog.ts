import { Hono } from 'hono';
import { z } from 'zod';
import { Category, ProductFacets, ProductPage } from '../../../contract/api';
import { contains, Params, toDollars, where } from '../db/params';
import { adoptProducts, findProduct, SUMMARY_COLUMNS, SummaryRow, toSummary } from '../db/products';
import { productsView } from '../db/views';
import { App } from '../env';
import { brokeConstraint, HttpError, notFound } from '../http/errors';
import { flag, readBody, readId, readQuery, text } from '../http/input';
import { ownWorkspace } from '../http/session';

const SORT_COLUMNS = {
  title: 'p.title COLLATE NOCASE',
  category: 'p.category',
  price: 'p.price',
  discount: 'p.discount',
  rating: 'p.rating',
  stock: 'p.stock',
  newest: 'p.created_at',
};

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().max(60).optional(),
  /** Several brands are separated by commas. */
  brand: z.string().max(500).optional(),
  /** Used to refresh saved products, such as the recently viewed ones. */
  ids: z
    .string()
    .regex(/^\d{1,9}(,\d{1,9}){0,99}$/)
    .optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: flag.optional(),
  onSale: flag.optional(),
  sort: z
    .string()
    .regex(/^(title|category|price|discount|rating|stock|newest)-(asc|desc)$/)
    .optional(),
  skip: z.coerce.number().int().min(0).default(0),
  /** Zero returns every match. */
  limit: z.coerce.number().int().min(0).max(1000).default(20),
});

const newReview = z.strictObject({
  rating: z.number().int().min(1).max(5),
  comment: text(1000),
  name: text(80).optional(),
});

export const catalog = new Hono<App>()
  .get('/products', async (c) => {
    const query = readQuery(c, listQuery);
    const params = new Params();
    const view = productsView(params.add(c.var.session.workspaceId));
    const conditions: string[] = [];
    if (query.q)
      conditions.push(contains(['p.title', 'p.brand', 'p.description'], query.q, params));
    if (query.category) conditions.push(`p.category = ${params.add(query.category)}`);
    if (query.brand) {
      const brands = params.add(JSON.stringify(query.brand.split(',')));
      conditions.push(`p.brand IN (SELECT value FROM json_each(${brands}))`);
    }
    if (query.ids) {
      conditions.push(`p.id IN (SELECT value FROM json_each(${params.add(`[${query.ids}]`)}))`);
    }
    if (query.minPrice !== undefined) {
      conditions.push(`p.price >= ${params.add(Math.round(query.minPrice * 100))}`);
    }
    if (query.maxPrice !== undefined) {
      conditions.push(`p.price <= ${params.add(Math.round(query.maxPrice * 100))}`);
    }
    if (query.minRating !== undefined) {
      conditions.push(`p.rating >= ${params.add(query.minRating)}`);
    }
    if (query.inStock) conditions.push('p.stock > 0');
    if (query.onSale) conditions.push('p.discount >= 1');

    const [field, direction] = (query.sort ?? '').split('-');
    const order = query.sort
      ? `${SORT_COLUMNS[field as keyof typeof SORT_COLUMNS]} ${direction}, p.id`
      : 'p.id';
    const { results } = await c.env.DB.prepare(
      `SELECT ${SUMMARY_COLUMNS}, count(*) OVER () AS total FROM ${view} p ${where(conditions)}
       ORDER BY ${order}
       LIMIT ${params.add(query.limit || -1)} OFFSET ${params.add(query.skip)}`,
    )
      .bind(...params.values)
      .all<SummaryRow & { total: number }>();

    // A page past the end has no rows to read the total from.
    let total = results[0]?.total ?? 0;
    if (results.length === 0 && query.skip > 0) {
      const count = await c.env.DB.prepare(
        `SELECT count(*) AS total FROM ${view} p ${where(conditions)}`,
      )
        .bind(...params.values.slice(0, -2))
        .first<number>('total');
      total = count ?? 0;
    }
    return c.json<ProductPage>({
      products: results.map(toSummary),
      total,
      skip: query.skip,
      limit: query.limit,
    });
  })
  .get('/products/facets', async (c) => {
    const { category } = readQuery(c, listQuery.pick({ category: true }));
    const params = new Params();
    const view = productsView(params.add(c.var.session.workspaceId));
    const filter = category ? `WHERE category = ${params.add(category)}` : '';
    const row = await c.env.DB.prepare(
      `SELECT min(price) AS lowest, max(price) AS highest, json_group_array(DISTINCT brand) AS brands
       FROM ${view} ${filter}`,
    )
      .bind(...params.values)
      .first<{ lowest: number | null; highest: number | null; brands: string }>();
    const brands = JSON.parse(row?.brands ?? '[]') as (string | null)[];
    return c.json<ProductFacets>({
      brands: brands.filter((brand) => brand !== null).sort((a, b) => a.localeCompare(b)),
      minPrice: toDollars(row?.lowest ?? 0),
      maxPrice: toDollars(row?.highest ?? 0),
    });
  })
  .get('/products/:id', async (c) => {
    const product = await findProduct(c.env.DB, c.var.session.workspaceId, readId(c));
    if (!product) throw notFound();
    return c.json(product);
  })
  .post('/products/:id/reviews', async (c) => {
    const id = readId(c);
    const review = await readBody(c, newReview);
    if (!(await findProduct(c.env.DB, c.var.session.workspaceId, id))) throw notFound();

    const workspace = await ownWorkspace(c);
    const { account } = c.var.session;
    const author = account?.name ?? review.name;
    if (!author) throw new HttpError(422, 'invalid', ['name']);
    const { DB } = c.env;
    try {
      await DB.batch([
        adoptProducts(DB, workspace, [id]),
        DB.prepare(
          `INSERT INTO reviews
             (workspace_id, product_id, rating, comment, author, email, created_at, verified)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, EXISTS (
             SELECT 1 FROM orders o JOIN order_items i
               ON i.workspace_id = o.workspace_id AND i.order_id = o.id
             WHERE o.workspace_id = ?1 AND o.sample = 0 AND o.status <> 'cancelled'
               AND i.product_id = ?2))`,
        ).bind(
          workspace,
          id,
          review.rating,
          review.comment,
          author,
          account?.email ?? '',
          Date.now(),
        ),
        DB.prepare(
          `UPDATE products SET
             rating = round((rating * review_count + ?3) / (review_count + 1), 2),
             review_count = review_count + 1
           WHERE workspace_id = ?1 AND id = ?2`,
        ).bind(workspace, id, review.rating),
      ]);
    } catch (error) {
      if (brokeConstraint(error, 'UNIQUE')) throw new HttpError(409, 'already_reviewed');
      throw error;
    }
    return c.json(await findProduct(DB, workspace, id), 201);
  })
  .get('/categories', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT category AS slug, count(*) AS count FROM ${productsView('?1')}
       GROUP BY category ORDER BY category`,
    )
      .bind(c.var.session.workspaceId)
      .all<Category>();
    return c.json(results);
  });
