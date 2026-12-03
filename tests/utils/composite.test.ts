import { compositeOver, prepareForContrast } from '../../src/utils/composite';
import type { InternalColor } from '../../src/core/types';

describe('compositeOver', () => {
  it('returns foreground unchanged when alpha is 1', () => {
    const fg: InternalColor = { r: 0.2, g: 0.4, b: 0.6, alpha: 1 };
    const bg: InternalColor = { r: 1, g: 1, b: 1, alpha: 1 };

    const result = compositeOver(fg, bg);
    expect(result).toEqual({ r: 0.2, g: 0.4, b: 0.6, alpha: 1 });
  });

  it('returns background when foreground alpha is 0', () => {
    const fg: InternalColor = { r: 1, g: 0, b: 0, alpha: 0 };
    const bg: InternalColor = { r: 0.1, g: 0.2, b: 0.3, alpha: 1 };

    const result = compositeOver(fg, bg);
    expect(result).toEqual({ r: 0.1, g: 0.2, b: 0.3, alpha: 1 });
  });
});

describe('prepareForContrast', () => {
  it('keeps fully opaque inputs as-is', () => {
    const fg: InternalColor = { r: 0.2, g: 0.2, b: 0.2, alpha: 1 };
    const bg: InternalColor = { r: 0.9, g: 0.9, b: 0.9, alpha: 1 };

    const prepared = prepareForContrast(fg, bg);
    expect(prepared.fg).toBe(fg);
    expect(prepared.bg).toBe(bg);
  });

  it('composites with custom assumed base', () => {
    const base: InternalColor = { r: 0, g: 0, b: 0, alpha: 1 };
    const fg: InternalColor = { r: 1, g: 1, b: 1, alpha: 0.5 };
    const bg: InternalColor = { r: 1, g: 0, b: 0, alpha: 0.5 };

    const { fg: opaqueFg, bg: opaqueBg } = prepareForContrast(fg, bg, base);
    expect(opaqueBg.r).toBeCloseTo(0.21404114048223255, 14);
    expect(opaqueBg.g).toBe(0);
    expect(opaqueBg.b).toBe(0);
    expect(opaqueBg.alpha).toBe(1);
    expect(opaqueFg.r).toBeCloseTo(0.5225215539683921, 14);
    expect(opaqueFg.g).toBeCloseTo(0.21404114048223255, 14);
    expect(opaqueFg.b).toBeCloseTo(0.21404114048223255, 14);
    expect(opaqueFg.alpha).toBe(1);
  });
});

