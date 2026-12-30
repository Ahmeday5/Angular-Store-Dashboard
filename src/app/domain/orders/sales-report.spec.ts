import { changeRatio, lastDays, toRange, toSalesReport } from './sales-report';

describe('sales report', () => {
  it('counts back from today, over the end of a month and a year', () => {
    expect(lastDays(7, new Date(2026, 0, 3))).toEqual({ from: '2025-12-28', to: '2026-01-03' });
    expect(lastDays(1, new Date(2026, 2, 9, 23, 59))).toEqual({
      from: '2026-03-09',
      to: '2026-03-09',
    });
  });

  it('keeps the calendar day in every time zone', () => {
    const totals = { revenue: 0, orders: 0, units: 0, averageOrder: 0 };
    const { days } = toSalesReport({
      totals,
      previous: totals,
      days: [{ date: '2026-01-31', revenue: 5, orders: 1 }],
      previousDays: [],
      categories: [],
      products: [],
    });
    expect(days).toEqual([{ date: new Date(2026, 0, 31), revenue: 5, orders: 1 }]);
  });

  it('compares with the period before, when there was one', () => {
    expect(changeRatio(150, 100)).toBe(0.5);
    expect(changeRatio(150, 0)).toBeNull();
  });
});

describe('toRange', () => {
  it('takes two days in order, up to a year apart', () => {
    expect(toRange('2026-01-31', '2026-01-31')).toEqual({ from: '2026-01-31', to: '2026-01-31' });
    expect(toRange('2025-01-01', '2026-01-01')).not.toBeNull();
    expect(toRange('2025-01-01', '2026-01-02')).toBeNull();
    expect(toRange('2026-02-02', '2026-02-01')).toBeNull();
  });

  it('refuses days that do not exist and anything else from the address', () => {
    expect(toRange('2026-02-30', '2026-03-01')).toBeNull();
    expect(toRange(undefined, '2026-03-01')).toBeNull();
    expect(toRange('yesterday', '2026-03-01')).toBeNull();
  });
});
