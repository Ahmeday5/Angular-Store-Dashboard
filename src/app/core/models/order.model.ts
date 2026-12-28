export const ORDER_STATUSES = ['pending', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: 'Pending',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
}

/** Copied from the product at purchase, so later price changes do not alter past orders. */
export interface OrderLine {
  productId: number;
  title: string;
  thumbnail: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  /** ISO date. */
  placedAt: string;
  status: OrderStatus;
  customer: Customer;
  lines: OrderLine[];
  /** Before discounts. */
  subtotal: number;
  total: number;
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (ORDER_STATUSES as readonly unknown[]).includes(value);
}
