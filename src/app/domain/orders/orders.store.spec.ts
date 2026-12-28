import { TestBed } from '@angular/core/testing';
import { buildProduct } from '@domain/catalog/product.fixture';
import { Customer } from './order.model';
import { OrdersStore } from './orders.store';

describe('OrdersStore', () => {
  const customer: Customer = {
    name: 'Mona Adel',
    email: 'mona@example.com',
    phone: '555-0100',
    address: '1 Example Street',
    city: 'Cairo',
  };

  beforeEach(() => localStorage.clear());

  it('places a pending order with rounded totals, newest first', () => {
    const store = TestBed.inject(OrdersStore);
    const product = buildProduct({ price: 0.1, discountPercentage: 0 });
    store.place(customer, [{ product, quantity: 1 }]);
    const order = store.place(customer, [{ product, quantity: 3 }]);
    expect(order).toMatchObject({ status: 'pending', total: 0.3, customer });
    expect(store.orders()[0]).toBe(order);
  });

  it('keeps the price paid when the product changes later', () => {
    const store = TestBed.inject(OrdersStore);
    const product = buildProduct({ price: 20 });
    const order = store.place(customer, [{ product, quantity: 1 }]);
    product.price = 99;
    expect(order.lines[0].price).toBe(20);
  });

  it('drops saved orders that were edited into something invalid', () => {
    const order = TestBed.inject(OrdersStore).place(customer, [
      { product: buildProduct(), quantity: 1 },
    ]);
    TestBed.resetTestingModule();
    localStorage.setItem(
      'halden.orders',
      JSON.stringify([
        order,
        { ...order, status: 'free' },
        { ...order, placedAt: 'yesterday' },
        { ...order, total: '0' },
        { ...order, customer: null },
        { ...order, lines: [{}] },
      ]),
    );
    expect(TestBed.inject(OrdersStore).orders()).toEqual([order]);
  });
});
