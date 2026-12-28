import { Order } from './order.model';
import { changeRatio, salesReport } from './sales-report';

describe('salesReport', () => {
  const today = new Date(2026, 2, 31, 15);

  function order(day: Date, total: number, changes: Partial<Order> = {}): Order {
    return {
      id: `HLD-${total}`,
      placedAt: day.toISOString(),
      status: 'delivered',
      customer: { name: '', email: '', phone: '', address: '', city: '' },
      lines: [{ productId: 1, title: 'Lamp', thumbnail: '', price: total, quantity: 1 }],
      subtotal: total,
      total,
      ...changes,
    };
  }

  it('covers every day of both periods, today last', () => {
    const { days, previousDays } = salesReport([], 30, today);
    expect(days).toHaveLength(30);
    expect(previousDays).toHaveLength(30);
    expect(days.at(-1)?.date).toEqual(new Date(2026, 2, 31));
    expect(previousDays.at(-1)?.date).toEqual(new Date(2026, 2, 1));
    const dates = [...previousDays, ...days].map((day) => day.date.toDateString());
    expect(new Set(dates).size).toBe(60);
  });

  it('puts orders in the right period, by local date', () => {
    const report = salesReport(
      [
        order(new Date(2026, 2, 31, 0, 1), 100),
        order(new Date(2026, 2, 25, 23, 59), 50),
        order(new Date(2026, 2, 24, 23, 59), 30),
        order(new Date(2026, 1, 1), 999),
      ],
      7,
      today,
    );
    expect(report.totals).toEqual({ revenue: 150, orders: 2, averageOrder: 75 });
    expect(report.previousTotals).toEqual({ revenue: 30, orders: 1, averageOrder: 30 });
  });

  it('leaves out cancelled orders', () => {
    const { totals, products } = salesReport([order(today, 80, { status: 'cancelled' })], 7, today);
    expect(totals).toEqual({ revenue: 0, orders: 0, averageOrder: 0 });
    expect(products).toEqual([]);
  });

  it('ranks products by revenue in the current period only', () => {
    const line = { title: '', thumbnail: '' };
    const lines = [
      { ...line, productId: 1, price: 5, quantity: 4 },
      { ...line, productId: 2, price: 30, quantity: 1 },
    ];
    const { products } = salesReport(
      [
        order(today, 50, { lines }),
        order(today, 20, { lines: [lines[0]] }),
        order(new Date(2026, 2, 20), 500, { lines: [{ ...lines[1], quantity: 9 }] }),
      ],
      7,
      today,
    );
    expect(products.map(({ productId, units, revenue }) => [productId, units, revenue])).toEqual([
      [1, 8, 40],
      [2, 1, 30],
    ]);
  });
});

describe('changeRatio', () => {
  it('compares with the previous period, when there is one', () => {
    expect(changeRatio(150, 100)).toBe(0.5);
    expect(changeRatio(50, 100)).toBe(-0.5);
    expect(changeRatio(50, 0)).toBeNull();
  });
});
