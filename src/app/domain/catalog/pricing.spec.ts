import { listPrice } from './pricing';

describe('listPrice', () => {
  it('undoes the discount and rounds to cents', () => {
    expect(listPrice(80, 20)).toBe(100);
    expect(listPrice(9.99, 10.48)).toBe(11.16);
  });

  it('ignores discounts that would show as 0%, or that make no sense', () => {
    expect(listPrice(50, 0.4)).toBe(50);
    expect(listPrice(50, 100)).toBe(50);
  });
});
