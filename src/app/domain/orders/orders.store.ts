import { Injectable } from '@angular/core';
import { Customer, isOrderStatus, Order, OrderLine, OrderStatus } from './order.model';
import { orderContents } from './order-contents';
import { CartLine } from '@domain/cart/cart.store';
import { persistedList } from '@core/storage/persisted-signal';

/** Orders placed in this browser. There is no server, so nobody else can see them. */
@Injectable({ providedIn: 'root' })
export class OrdersStore {
  private readonly items = persistedList('halden.orders', isOrder);

  /** Newest first. */
  readonly orders = this.items.asReadonly();

  place(customer: Customer, cart: readonly CartLine[]): Order {
    const now = new Date();
    const order: Order = {
      id: `HLD-${now.getTime().toString(36).toUpperCase()}`,
      placedAt: now.toISOString(),
      status: 'pending',
      customer,
      ...orderContents(cart),
    };
    this.items.update((orders) => [order, ...orders]);
    return order;
  }

  setStatus(id: string, status: OrderStatus): void {
    this.items.update((orders) =>
      orders.map((order) => (order.id === id ? { ...order, status } : order)),
    );
  }
}

function isOrder(value: unknown): value is Order {
  if (typeof value !== 'object' || value === null) return false;
  const order = value as Partial<Record<keyof Order, unknown>>;
  return (
    typeof order.id === 'string' &&
    typeof order.placedAt === 'string' &&
    !Number.isNaN(Date.parse(order.placedAt)) &&
    isOrderStatus(order.status) &&
    typeof order.subtotal === 'number' &&
    typeof order.total === 'number' &&
    isCustomer(order.customer) &&
    Array.isArray(order.lines) &&
    order.lines.every(isOrderLine)
  );
}

function isCustomer(value: unknown): value is Customer {
  if (typeof value !== 'object' || value === null) return false;
  const { name, email, phone, address, city } = value as Partial<Record<keyof Customer, unknown>>;
  return [name, email, phone, address, city].every((field) => typeof field === 'string');
}

function isOrderLine(value: unknown): value is OrderLine {
  if (typeof value !== 'object' || value === null) return false;
  const line = value as Partial<Record<keyof OrderLine, unknown>>;
  return (
    typeof line.title === 'string' &&
    typeof line.thumbnail === 'string' &&
    [line.productId, line.price, line.quantity].every((field) => typeof field === 'number')
  );
}
