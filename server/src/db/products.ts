import { Product, ProductSummary, Review } from '../../../contract/api';
import { BASE_WORKSPACE } from '../http/session';
import { toDollars, toIso } from './params';
import { productsView } from './views';

export const SUMMARY_COLUMNS =
  'p.id, p.title, p.category, p.price, p.discount, p.rating, p.stock, p.thumbnail, p.brand';

export interface SummaryRow {
  id: number;
  title: string;
  category: string;
  price: number;
  discount: number;
  rating: number;
  stock: number;
  thumbnail: string;
  brand: string | null;
}

interface ProductRow extends SummaryRow {
  description: string;
  sku: string;
  weight: number;
  width: number;
  height: number;
  depth: number;
  warranty: string;
  shipping: string;
  returns: string;
  min_order: number;
  barcode: string;
  qr_code: string;
  tags: string;
  images: string;
  created_at: number;
  updated_at: number;
}

interface ReviewRow {
  rating: number;
  comment: string;
  author: string;
  verified: number;
  created_at: number;
}

export function toSummary(row: SummaryRow): ProductSummary {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    price: toDollars(row.price),
    discountPercentage: row.discount,
    rating: row.rating,
    stock: row.stock,
    thumbnail: row.thumbnail,
    ...(row.brand && { brand: row.brand }),
  };
}

export async function findProduct(
  db: D1Database,
  workspace: string,
  id: number,
): Promise<Product | null> {
  const [products, reviews] = await db.batch([
    db.prepare(`SELECT * FROM ${productsView('?1')} WHERE id = ?2`).bind(workspace, id),
    db
      .prepare(
        `SELECT rating, comment, author, verified, created_at FROM reviews
         WHERE product_id = ?2 AND workspace_id IN (?1, '${BASE_WORKSPACE}')
         ORDER BY workspace_id = '${BASE_WORKSPACE}', created_at DESC`,
      )
      .bind(workspace, id),
  ]);
  const row = products.results[0] as ProductRow | undefined;
  if (!row) return null;
  return {
    ...toSummary(row),
    description: row.description,
    tags: JSON.parse(row.tags) as string[],
    sku: row.sku,
    weight: row.weight,
    dimensions: { width: row.width, height: row.height, depth: row.depth },
    warrantyInformation: row.warranty,
    shippingInformation: row.shipping,
    returnPolicy: row.returns,
    minimumOrderQuantity: row.min_order,
    meta: {
      createdAt: toIso(row.created_at),
      updatedAt: toIso(row.updated_at),
      barcode: row.barcode,
      qrCode: row.qr_code,
    },
    images: JSON.parse(row.images) as string[],
    reviews: (reviews.results as ReviewRow[]).map(toReview),
  };
}

/** Copies starting products into the workspace, so they can be changed there. */
export function adoptProducts(
  db: D1Database,
  workspace: string,
  ids: readonly number[],
): D1PreparedStatement {
  const columns = `id, title, description, category, brand, price, discount, rating, review_count,
    stock, sku, weight, width, height, depth, warranty, shipping, returns, min_order, barcode,
    qr_code, tags, images, thumbnail, deleted, created_at, updated_at`;
  return db
    .prepare(
      `INSERT INTO products (workspace_id, ${columns})
       SELECT ?1, ${columns} FROM products
       WHERE workspace_id = '${BASE_WORKSPACE}' AND id IN (SELECT value FROM json_each(?2))
       ON CONFLICT DO NOTHING`,
    )
    .bind(workspace, JSON.stringify(ids));
}

function toReview(row: ReviewRow): Review {
  return {
    rating: row.rating,
    comment: row.comment,
    date: toIso(row.created_at),
    reviewerName: row.author,
    verified: row.verified === 1,
  };
}
