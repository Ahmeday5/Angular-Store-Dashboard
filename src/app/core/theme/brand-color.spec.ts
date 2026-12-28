import { contrastWithWhite, DEFAULT_BRAND, isHexColor, readableBrand, toRgb } from './brand-color';

describe('brand color', () => {
  it('leaves readable colors as they are', () => {
    expect(readableBrand(DEFAULT_BRAND)).toBe(DEFAULT_BRAND);
  });

  it.each(['#ffffff', '#ffe600', '#7fffd4', '#ff69b4'])('darkens %s for white text', (color) => {
    expect(contrastWithWhite(toRgb(readableBrand(color)))).toBeGreaterThanOrEqual(4.5);
  });

  it('accepts only six-digit hex colors', () => {
    expect(isHexColor('#12aBcd')).toBe(true);
    for (const value of ['red', '#fff', '#12abcd;}', 'url(x)', null]) {
      expect(isHexColor(value)).toBe(false);
    }
  });
});
