export interface ProductDimensions {
  width: number;
  height: number;
  depth: number;
}

export interface ProductReview {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
  reviewerEmail: string;
}

export interface ProductMeta {
  createdAt: string;
  updatedAt: string;
  barcode: string;
  qrCode: string;
}

/** Product as returned by DummyJSON. `price` is what the customer pays, after the discount. */
export interface Product {
  id: number;
  title: string;
  description: string;
  category: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  tags: string[];
  /** Missing on some products, such as groceries. */
  brand?: string;
  sku: string;
  weight: number;
  dimensions: ProductDimensions;
  warrantyInformation: string;
  shippingInformation: string;
  availabilityStatus: string;
  reviews: ProductReview[];
  returnPolicy: string;
  minimumOrderQuantity: number;
  meta: ProductMeta;
  thumbnail: string;
  images: string[];
}

/** The fields needed to list, save, or buy a product. */
export type ProductSummary = Pick<
  Product,
  | 'id'
  | 'title'
  | 'category'
  | 'price'
  | 'discountPercentage'
  | 'rating'
  | 'stock'
  | 'thumbnail'
  | 'brand'
>;

/** A product with the record dates the admin area needs. */
export type DatedProduct = ProductSummary & Pick<Product, 'meta'>;

export type SortField = 'title' | 'category' | 'price' | 'discount' | 'rating' | 'stock';
export type SortDirection = 'asc' | 'desc';
export type ProductSort = `${SortField}-${SortDirection}`;

export interface ProductQuery {
  search?: string;
  category?: string;
  sort?: ProductSort;
  page: number;
  pageSize: number;
}

export interface ProductListResponse<T = ProductSummary> {
  products: T[];
  total: number;
  skip: number;
  limit: number;
}
