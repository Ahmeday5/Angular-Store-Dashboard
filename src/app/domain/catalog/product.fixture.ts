import { ProductSummary } from './product.model';

/** A product for unit tests. */
export function buildProduct(changes: Partial<ProductSummary> = {}): ProductSummary {
  return {
    id: 1,
    title: 'Desk lamp',
    category: 'home-decoration',
    price: 20,
    discountPercentage: 0,
    rating: 4.5,
    stock: 5,
    thumbnail: 'https://cdn.dummyjson.com/lamp.webp',
    brand: 'Halden',
    ...changes,
  };
}
