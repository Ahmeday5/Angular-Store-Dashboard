import { OrderStatus } from '@contract/api';

export type {
  AdminOrder,
  AdminOrderPage,
  AdminSummary,
  CustomerDetails,
  Order,
  OrderAmounts,
  OrderLine,
  OrderStatus,
  PaymentMethod,
  Quote,
  ShippingMethod,
} from '@contract/api';

export const ORDER_STATUSES = [
  'pending',
  'shipped',
  'delivered',
  'cancelled',
] as const satisfies readonly OrderStatus[];

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (ORDER_STATUSES as readonly unknown[]).includes(value);
}

/** Where staff can move an order to from each status. The server checks it again. */
export const NEXT_STATUSES: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};
