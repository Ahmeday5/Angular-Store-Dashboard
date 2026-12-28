import { ProductSummary } from './product.model';

/** Copies only the summary fields, so full products are not written to storage. */
export function toProductSummary(product: ProductSummary): ProductSummary {
  const { id, title, category, price, discountPercentage, rating, stock, thumbnail, brand } =
    product;
  return { id, title, category, price, discountPercentage, rating, stock, thumbnail, brand };
}

export function isProductSummary(value: unknown): value is ProductSummary {
  if (typeof value !== 'object' || value === null) return false;
  const product = value as Partial<Record<keyof ProductSummary, unknown>>;
  return (
    typeof product.title === 'string' &&
    typeof product.category === 'string' &&
    typeof product.thumbnail === 'string' &&
    [product.id, product.price, product.discountPercentage, product.rating, product.stock].every(
      (field) => typeof field === 'number' && field >= 0,
    )
  );
}
