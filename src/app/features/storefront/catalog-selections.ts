import { ProductSummary } from '../../core/models/product.model';

export interface CategorySummary {
  slug: string;
  count: number;
  /** Thumbnail of the category's best-rated product. */
  image: string;
}

type Products = readonly ProductSummary[];

export function inStock(products: Products): ProductSummary[] {
  return products.filter((product) => product.stock > 0);
}

export function byRating(products: Products): ProductSummary[] {
  return [...products].sort((a, b) => b.rating - a.rating);
}

export function byDiscount(products: Products): ProductSummary[] {
  return [...products].sort((a, b) => b.discountPercentage - a.discountPercentage);
}

/** Keeps the first product of each category, so one category cannot fill a whole section. */
export function onePerCategory(products: Products): ProductSummary[] {
  const seen = new Set<string>();
  return products.filter(({ category }) => !seen.has(category) && seen.add(category));
}

/** Every category, largest first. */
export function summarizeCategories(products: Products): CategorySummary[] {
  const categories = new Map<string, CategorySummary>();
  for (const { category, thumbnail } of byRating(products)) {
    const existing = categories.get(category);
    if (existing) existing.count++;
    else categories.set(category, { slug: category, count: 1, image: thumbnail });
  }
  return [...categories.values()].sort((a, b) => b.count - a.count);
}
