import { ProductSummary } from '../../core/models/product.model';
import { StockLevel, stockLevel } from '../../core/utils/stock';

export interface CategoryStats {
  slug: string;
  products: number;
  units: number;
  averageRating: number;
}

export interface RatingBand {
  label: string;
  count: number;
}

export interface CatalogStats {
  products: number;
  units: number;
  averageRating: number;
  ratedFourPlus: number;
  stockLevels: Record<StockLevel, number>;
  /** Most products first. */
  categories: CategoryStats[];
  ratingBands: RatingBand[];
}

const BAND_SIZE = 0.5;
const MAX_RATING = 5;

export function catalogStats(products: readonly ProductSummary[]): CatalogStats {
  const stockLevels: Record<StockLevel, number> = { out: 0, low: 0, healthy: 0 };
  for (const product of products) stockLevels[stockLevel(product.stock)]++;

  return {
    products: products.length,
    units: totalUnits(products),
    averageRating: averageRating(products),
    ratedFourPlus: products.filter((product) => product.rating >= 4).length,
    stockLevels,
    categories: categoryStats(products),
    ratingBands: ratingBands(products),
  };
}

export function categoryStats(products: readonly ProductSummary[]): CategoryStats[] {
  const groups = new Map<string, ProductSummary[]>();
  for (const product of products) {
    const group = groups.get(product.category);
    if (group) group.push(product);
    else groups.set(product.category, [product]);
  }
  return [...groups]
    .map(([slug, group]) => ({
      slug,
      products: group.length,
      units: totalUnits(group),
      averageRating: averageRating(group),
    }))
    .sort((a, b) => b.products - a.products);
}

/** Half-point bands from the lowest rating up. A perfect 5 belongs to the top band. */
function ratingBands(products: readonly ProductSummary[]): RatingBand[] {
  if (products.length === 0) return [];
  const bandOf = (rating: number) =>
    Math.min(Math.floor(rating / BAND_SIZE), MAX_RATING / BAND_SIZE - 1);
  const first = Math.min(...products.map((product) => bandOf(product.rating)));

  const bands: RatingBand[] = [];
  for (let band = first; band * BAND_SIZE < MAX_RATING; band++) {
    bands.push({
      label: `${(band * BAND_SIZE).toFixed(1)}–${((band + 1) * BAND_SIZE).toFixed(1)}`,
      count: products.filter((product) => bandOf(product.rating) === band).length,
    });
  }
  return bands;
}

function totalUnits(products: readonly ProductSummary[]): number {
  return products.reduce((total, product) => total + product.stock, 0);
}

function averageRating(products: readonly ProductSummary[]): number {
  if (products.length === 0) return 0;
  return products.reduce((total, product) => total + product.rating, 0) / products.length;
}
