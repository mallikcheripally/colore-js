import { Color } from '../../src/core/Color';
import { contrastApca } from '../../src/accessibility/contrastApca';
import { contrastRatioWcag } from '../../src/accessibility/contrastWcag';
import { compositeOver, prepareForContrast } from '../../src/utils/composite';
import { srgbToLinear } from '../../src/spaces/srgb';
import type { InternalColor } from '../../src/core/types';

const internal = (r: number, g: number, b: number, alpha = 1): InternalColor => ({
  r: srgbToLinear(r),
  g: srgbToLinear(g),
  b: srgbToLinear(b),
  alpha,
});

describe('C4 encoded-sRGB alpha compositing', () => {
  test('source-over returns the encoded-sRGB midpoint over an opaque backdrop', () => {
    const result = compositeOver(internal(0, 0, 0, 0.5), internal(1, 1, 1, 1));
    expect(result.r).toBeCloseTo(srgbToLinear(0.5), 14);
    expect(result.g).toBeCloseTo(srgbToLinear(0.5), 14);
    expect(result.b).toBeCloseTo(srgbToLinear(0.5), 14);
    expect(result.alpha).toBe(1);
  });

  test('WCAG translucent black and white vectors match displayed CSS colors', () => {
    const blackHalfOnWhite = new Color('rgb(0 0 0 / 0.5)').contrastRatio('#fff');
    const whiteHalfOnBlack = new Color('rgb(255 255 255 / 0.5)').contrastRatio('#000');

    expect(blackHalfOnWhite).toBeCloseTo(3.976653, 5);
    expect(whiteHalfOnBlack).toBeCloseTo(5.280822, 5);
    expect((whiteHalfOnBlack >= 7)).toBe(false);
  });

  test('APCA translucent text equals explicitly composited encoded-sRGB text', () => {
    const implicit = new Color('rgb(0 0 0 / 0.5)').contrastAPCA('#fff');
    const explicit = new Color('rgb(127.5 127.5 127.5)').contrastAPCA('#fff');

    expect(implicit).toBeCloseTo(explicit, 10);
    expect(implicit).toBeCloseTo(67.133, 2);
  });

  test('composites translucent background over the base before the foreground', () => {
    const fg = internal(0, 0, 0, 0.4);
    const bg = internal(1, 0, 0, 0.5);
    const base = internal(0, 0, 1);
    const prepared = prepareForContrast(fg, bg, base);
    const explicitBg = compositeOver(bg, base);
    const explicitFg = compositeOver(fg, explicitBg);

    expect(prepared.bg).toEqual(explicitBg);
    expect(prepared.fg).toEqual(explicitFg);
    expect(contrastRatioWcag(fg, bg, base)).toBe(
      contrastRatioWcag(explicitFg, explicitBg, base)
    );
    expect(contrastApca(fg, bg, base)).toBeCloseTo(
      contrastApca(explicitFg, explicitBg, base),
      12
    );
  });
});
