/** Shapes exchanged by the app and the API. Amounts are in US dollars and dates are ISO strings. */

export type StaffRole = 'admin' | 'staff';
export type OrderStatus = 'pending' | 'shipped' | 'delivered' | 'cancelled';
export type ShippingMethod = 'standard' | 'express';
export type PaymentMethod = 'cash' | 'card';
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';
export type CouponKind = 'percent' | 'fixed' | 'shipping';

/** Body of every failed request. `fields` names the values that were not accepted. */
export interface ApiFailure {
  error: string;
  fields?: string[];
}

export interface Page {
  total: number;
  skip: number;
  limit: number;
}

export interface ProductSummary {
  id: number;
  title: string;
  category: string;
  /** What the customer pays, after the discount. */
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  thumbnail: string;
  brand?: string;
}

export interface Review {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
  /** The reviewer bought the product. */
  verified: boolean;
}

export interface Product extends ProductSummary {
  description: string;
  tags: string[];
  sku: string;
  weight: number;
  dimensions: { width: number; height: number; depth: number };
  warrantyInformation: string;
  shippingInformation: string;
  returnPolicy: string;
  minimumOrderQuantity: number;
  meta: { createdAt: string; updatedAt: string; barcode: string; qrCode: string };
  images: string[];
  reviews: Review[];
}

export interface ProductPage extends Page {
  products: ProductSummary[];
}

export interface Category {
  slug: string;
  count: number;
}

export interface ProductFacets {
  brands: string[];
  minPrice: number;
  maxPrice: number;
}

export interface CartLine {
  product: ProductSummary;
  quantity: number;
}

export interface Cart {
  lines: CartLine[];
  /** Added earlier, and sold out since. */
  unavailable: ProductSummary[];
}

export interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}

export interface OrderAmounts {
  /** Before any discount. */
  subtotal: number;
  /** After product discounts. */
  itemsTotal: number;
  couponDiscount: number;
  shippingFee: number;
  total: number;
}

export interface Quote extends OrderAmounts {
  couponCode: string | null;
  /** Still to spend for free standard shipping. Zero once it is reached. */
  untilFreeShipping: number;
}

export interface OrderLine {
  productId: number;
  title: string;
  thumbnail: string;
  price: number;
  quantity: number;
}

export interface Order extends OrderAmounts {
  id: string;
  placedAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  status: OrderStatus;
  customer: CustomerDetails;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  couponCode: string | null;
  lines: OrderLine[];
}

export interface AdminOrder extends Order {
  /** Made-up order, rather than one placed by the visitor. */
  sample: boolean;
}

export interface AdminOrderPage extends Page {
  orders: AdminOrder[];
}

export interface Address {
  id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  city: string;
}

export interface Coupon {
  code: string;
  kind: CouponKind;
  /** Percent, or dollars for a fixed amount. Zero for free shipping. */
  value: number;
  minTotal: number;
  maxUses: number | null;
  expiresAt: string | null;
  active: boolean;
  uses: number;
}

export interface CustomerSummary {
  name: string;
  email: string;
  phone: string;
  city: string;
  orders: number;
  /** Cancelled orders do not count. */
  spent: number;
  lastOrderAt: string;
}

export interface CustomerPage extends Page {
  customers: CustomerSummary[];
}

export interface SalesTotals {
  revenue: number;
  orders: number;
  units: number;
  averageOrder: number;
}

export interface SalesReport {
  totals: SalesTotals;
  /** The same number of days just before the chosen ones. */
  previous: SalesTotals;
  /** One entry per day, oldest first, including days without sales. */
  days: { date: string; revenue: number; orders: number }[];
  previousDays: { date: string; revenue: number; orders: number }[];
  categories: { slug: string; revenue: number; units: number }[];
  products: {
    productId: number;
    title: string;
    thumbnail: string;
    revenue: number;
    units: number;
  }[];
}

export interface AdminSummary {
  orders: Record<OrderStatus, number>;
  products: number;
  lowStock: number;
  outOfStock: number;
}

export interface SessionInfo {
  account: { name: string; email: string } | null;
  staff: { name: string; role: StaffRole } | null;
}

export interface ShopConfig {
  shipping: Record<ShippingMethod, number>;
  freeShippingFrom: number;
  /** One US dollar in each currency. */
  rates: Record<string, number>;
  ratesUpdatedAt: string;
}

export interface AssistantReply {
  reply: string;
  products: ProductSummary[];
}
