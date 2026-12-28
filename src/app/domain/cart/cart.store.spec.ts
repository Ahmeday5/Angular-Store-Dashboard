import { TestBed } from '@angular/core/testing';
import { buildProduct } from '@domain/catalog/product.fixture';
import { CartStore } from './cart.store';

describe('CartStore', () => {
  const lamp = buildProduct({ id: 1, price: 20, stock: 5 });
  const chair = buildProduct({ id: 2, price: 80, discountPercentage: 20, stock: 2 });

  beforeEach(() => localStorage.clear());

  it('adds up quantities, the total and the price before discounts', () => {
    const cart = TestBed.inject(CartStore);
    cart.add(lamp, 2);
    cart.add(chair);
    expect(cart.count()).toBe(3);
    expect(cart.total()).toBe(120);
    expect(cart.subtotal()).toBe(140);
  });

  it('never holds more than the stock', () => {
    const cart = TestBed.inject(CartStore);
    expect(cart.add(chair, 5)).toBe(2);
    expect(cart.add(chair)).toBe(0);
    cart.setQuantity(chair.id, 99);
    expect(cart.quantityOf(chair.id)).toBe(2);
  });

  it('removes a product when its quantity reaches zero', () => {
    const cart = TestBed.inject(CartStore);
    cart.add(lamp);
    cart.setQuantity(lamp.id, 0);
    expect(cart.lines()).toEqual([]);
  });

  it('is saved, and restored on the next visit', () => {
    TestBed.inject(CartStore).add(lamp, 3);
    TestBed.tick();
    TestBed.resetTestingModule();
    expect(TestBed.inject(CartStore).quantityOf(lamp.id)).toBe(3);
  });

  it.each([
    ['text that is not JSON', '{oops'],
    ['something other than a list', '{"product":1}'],
    ['a negative quantity', JSON.stringify([{ product: lamp, quantity: -4 }])],
    ['part of a unit', JSON.stringify([{ product: lamp, quantity: 1.5 }])],
    ['more than the stock', JSON.stringify([{ product: lamp, quantity: 999 }])],
    ['a negative price', JSON.stringify([{ product: { ...lamp, price: -5 }, quantity: 1 }])],
    ['a missing product', JSON.stringify([{ quantity: 1 }, null, 7])],
  ])('starts empty when storage holds %s', (_, saved) => {
    localStorage.setItem('halden.cart', saved);
    expect(TestBed.inject(CartStore).lines()).toEqual([]);
  });
});
