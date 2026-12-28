import { niceMax, resample, smoothPath } from './chart-math';

describe('niceMax', () => {
  it.each([
    [0, 4],
    [7, 8],
    [1180, 1200],
    [1201, 1600],
    [4000, 4000],
  ])('rounds %d up to %d', (value, expected) => {
    expect(niceMax(value, 4)).toBe(expected);
  });
});

describe('resample', () => {
  it('stretches and shrinks, keeping both ends', () => {
    expect(resample([0, 10], 3)).toEqual([0, 5, 10]);
    expect(resample([0, 5, 10], 2)).toEqual([0, 10]);
  });

  it('starts from zero when there is nothing yet', () => {
    expect(resample([], 3)).toEqual([0, 0, 0]);
  });
});

describe('smoothPath', () => {
  it('draws nothing without points', () => {
    expect(smoothPath([])).toBe('');
  });

  it('never leaves the range of the points it joins', () => {
    const heights = [50, 0, 100, 100, 20, 90];
    const path = smoothPath(heights.map((y, i) => ({ x: i * 10, y })));
    const segments = path.split('C').slice(1);
    expect(segments).toHaveLength(heights.length - 1);
    segments.forEach((segment, i) => {
      const [, y1, , y2] = segment.split(' ').map(Number);
      const [low, high] = [heights[i], heights[i + 1]].sort((a, b) => a - b);
      for (const y of [y1, y2]) {
        expect(y).toBeGreaterThanOrEqual(low);
        expect(y).toBeLessThanOrEqual(high);
      }
    });
  });
});
