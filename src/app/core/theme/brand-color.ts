export const DEFAULT_BRAND = '#0f5c4a';

const HEX = /^#[0-9a-f]{6}$/i;
/** WCAG AA for normal text. */
const MIN_CONTRAST = 4.5;

export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX.test(value);
}

export function toRgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** Darkens a color just enough for white text on top of it to stay readable. */
export function readableBrand(hex: string): string {
  let rgb = toRgb(hex);
  while (contrastWithWhite(rgb) < MIN_CONTRAST) {
    rgb = rgb.map((channel) => Math.floor(channel * 0.95)) as typeof rgb;
  }
  return '#' + rgb.map((channel) => channel.toString(16).padStart(2, '0')).join('');
}

export function contrastWithWhite(rgb: readonly number[]): number {
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}
