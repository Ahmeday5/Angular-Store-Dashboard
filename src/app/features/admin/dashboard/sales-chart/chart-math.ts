export interface Point {
  x: number;
  y: number;
}

/** The smallest round number that fits `value` and splits into `steps` round steps. */
export function niceMax(value: number, steps: number): number {
  if (value <= 0) return steps;
  const step = value / steps;
  const magnitude = 10 ** Math.floor(Math.log10(step));
  const round = [1, 1.5, 2, 2.5, 3, 4, 5, 10].find((factor) => factor * magnitude >= step) ?? 10;
  return round * magnitude * steps;
}

/** Stretches or shrinks a series to `length` points, so two of them can be blended. */
export function resample(values: readonly number[], length: number): number[] {
  if (values.length === 0) return Array.from({ length }, () => 0);
  return Array.from({ length }, (_, index) => {
    const position = length > 1 ? (index / (length - 1)) * (values.length - 1) : 0;
    const before = Math.floor(position);
    const after = Math.min(before + 1, values.length - 1);
    return values[before] + (values[after] - values[before]) * (position - before);
  });
}

/**
 * An SVG path through every point. The curve is monotone: it never rises above or dips below the
 * points on either side, so it cannot suggest sales that did not happen.
 */
export function smoothPath(points: readonly Point[]): string {
  if (points.length === 0) return '';
  const slopes = points
    .slice(1)
    .map((point, i) => (point.y - points[i].y) / (point.x - points[i].x));
  const tangents = points.map((_, i) => {
    if (i === 0) return slopes[0] ?? 0;
    if (i === points.length - 1) return slopes[i - 1];
    const [before, after] = [slopes[i - 1], slopes[i]];
    // Flat at every peak and valley; otherwise the harmonic mean of both sides.
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after);
  });

  let path = `M${round(points[0].x)} ${round(points[0].y)}`;
  for (let i = 1; i < points.length; i++) {
    const [from, to] = [points[i - 1], points[i]];
    const third = (to.x - from.x) / 3;
    path +=
      `C${round(from.x + third)} ${round(from.y + tangents[i - 1] * third)}` +
      ` ${round(to.x - third)} ${round(to.y - tangents[i] * third)}` +
      ` ${round(to.x)} ${round(to.y)}`;
  }
  return path;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
