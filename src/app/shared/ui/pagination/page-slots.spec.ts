import { parsePage, parsePageSize } from './page-params';
import { MAX_SLOTS, pageSlots } from './page-slots';

/** `…` stands for a gap. */
const draw = (current: number, last: number) =>
  pageSlots(current, last)
    .map(({ page, gap }) => (gap ? '…' : page))
    .join(' ');

describe('pageSlots', () => {
  it('lists every page while they fit', () => {
    expect(draw(1, 3)).toBe('1 2 3');
    expect(draw(4, 7)).toBe('1 2 3 4 5 6 7');
  });

  it('folds pages far from the current one', () => {
    expect(draw(1, 17)).toBe('1 2 3 4 5 … 17');
    expect(draw(9, 17)).toBe('1 … 8 9 10 … 17');
    expect(draw(17, 17)).toBe('1 … 13 14 15 16 17');
  });

  it('keeps the same number of slots, holds the current page, and has no pointless gaps', () => {
    for (let last = MAX_SLOTS + 1; last <= 30; last++) {
      for (let current = 1; current <= last; current++) {
        const slots = pageSlots(current, last);
        expect(slots).toHaveLength(MAX_SLOTS);
        expect(slots.some(({ page, gap }) => !gap && page === current)).toBe(true);
        slots.forEach(({ page, gap }, i) => {
          if (!gap) return;
          expect(page).toBeGreaterThan(slots[i - 1].page);
          expect(page).toBeLessThan(slots[i + 1].page);
        });
      }
    }
  });
});

describe('page parameters', () => {
  it('reads sensible pages and falls back to the first', () => {
    expect(parsePage('3')).toBe(3);
    for (const value of [undefined, '', '-2', '0', 'abc']) expect(parsePage(value)).toBe(1);
  });

  it('accepts only the sizes on offer', () => {
    expect(parsePageSize('25', [10, 25, 50])).toBe(25);
    for (const value of [undefined, '9999', '0', '25.0']) {
      expect(parsePageSize(value, [10, 25, 50])).toBe(10);
    }
  });
});
