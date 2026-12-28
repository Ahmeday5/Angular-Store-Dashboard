import { buildProduct } from '@domain/catalog/product.fixture';
import { buildSampleOrders } from './sample-orders';

describe('buildSampleOrders', () => {
  const now = new Date(2026, 5, 15, 9, 30);
  const products = [
    buildProduct({ id: 1, price: 20 }),
    buildProduct({ id: 2, price: 9000 }),
    buildProduct({ id: 3, price: 10, stock: 0 }),
  ];
  const orders = buildSampleOrders(products, now);

  it('gives the same orders every time', () => {
    expect(buildSampleOrders(products, now)).toEqual(orders);
  });

  it('numbers orders by date, with none in the future', () => {
    const times = orders.map((order) => Date.parse(order.placedAt));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(times.at(-1)).toBeLessThanOrEqual(now.getTime());
    expect(new Set(orders.map((order) => order.id)).size).toBe(orders.length);
  });

  it('sells only products in stock at everyday prices', () => {
    const sold = new Set(orders.flatMap((order) => order.lines.map((line) => line.productId)));
    expect([...sold]).toEqual([1]);
  });

  it('has nothing to sell from an empty catalogue', () => {
    expect(buildSampleOrders([], now)).toEqual([]);
  });
});
