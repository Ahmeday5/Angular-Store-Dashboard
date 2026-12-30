import { Page, ProductSummary } from '@contract/api';

export type { Category, Product, ProductFacets, ProductSummary, Review } from '@contract/api';

export type SortField = 'title' | 'category' | 'price' | 'discount' | 'rating' | 'stock';
export type SortDirection = 'asc' | 'desc';
export type ProductSort = `${SortField}-${SortDirection}`;

export interface ProductFilters {
  search?: string;
  category?: string;
  brands?: readonly string[];
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  onSale?: boolean;
}

export interface ProductQuery extends ProductFilters {
  sort?: ProductSort;
  page: number;
  pageSize: number;
}

export interface ProductList extends Page {
  products: ProductSummary[];
}

export interface ReviewDraft {
  rating: number;
  comment: string;
  /** Only without an account. */
  name?: string;
}

/** What the product form sends. */
export interface ProductDraft {
  title: string;
  description: string;
  category: string;
  brand: string;
  price: number;
  discountPercentage: number;
  stock: number;
  sku: string;
  weight: number;
  dimensions: { width: number; height: number; depth: number };
  warrantyInformation: string;
  shippingInformation: string;
  returnPolicy: string;
  minimumOrderQuantity: number;
  tags: string[];
  images: string[];
}
