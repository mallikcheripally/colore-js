import { Color } from '../../src/core/Color';
import type { InternalColor } from '../../src/core/types';
import {
  triadic,
} from '../../src/harmony/index';

function toInternal(color: Color): InternalColor {
  const [r, g, b, alpha] = color.toArray('srgb-linear');
  return { r, g, b, alpha };
}

function fromInternal(color: InternalColor): Color {
  return new Color({ space: 'srgb-linear', ...color });
}

describe('Harmony Functions', () => {
  describe('triadic', () => {
    it('should return three colors', () => {
      const color = new Color('#ff0000');
      const colors = triadic(toInternal(color));

      expect(colors).toHaveLength(3);
    });

    it('should return colors evenly spaced at 120-degree intervals', () => {
      const color = new Color('oklch(0.7 0.15 0)');
      const [c1, c2, c3] = triadic(toInternal(color));

      const h1 = fromInternal(c1).toOklch().h;
      const h2 = fromInternal(c2).toOklch().h;
      const h3 = fromInternal(c3).toOklch().h;

      expect(h1).toBeCloseTo(0, 1);
      expect(h2).toBeCloseTo(120, 1);
      expect(h3).toBeCloseTo(240, 1);
    });

    it('should preserve lightness and chroma', () => {
      const color = new Color('oklch(0.65 0.2 90)');
      const oklch0 = color.toOklch();
      const [, c2, c3] = triadic(toInternal(color));

      const oklch2 = fromInternal(c2).toOklch();
      const oklch3 = fromInternal(c3).toOklch();

      expect(oklch2.l).toBeCloseTo(oklch0.l, 2);
      expect(oklch2.c).toBeCloseTo(oklch0.c, 2);
      expect(oklch3.l).toBeCloseTo(oklch0.l, 2);
      expect(oklch3.c).toBeCloseTo(oklch0.c, 2);
    });
  });

});

describe('Color Class Harmony Methods', () => {
  describe('color.complement()', () => {
    it('rotates OKLCH hue by 180 degrees and keeps lightness, chroma, and alpha', () => {
      const color = new Color('oklch(0.7 0.15 120 / 0.5)');
      const complement = color.complement();
      const before = color.toOklch();
      const after = complement.toOklch();

      expect(after.h).toBeCloseTo((before.h + 180) % 360, 1);
      expect(after.l).toBeCloseTo(before.l, 2);
      expect(after.c).toBeCloseTo(before.c, 2);
      expect(complement.alpha()).toBe(0.5);
    });

    it('is the only complement API', () => {
      expect((color => (color as unknown as Record<string, unknown>).complementary)(new Color('#ff0000'))).toBeUndefined();
    });
  });

  describe('color.triadic()', () => {
    it('should return array of 3 Color instances', () => {
      const color = new Color('#ff0000');
      const [c1, c2, c3] = color.triadic();

      expect(c1).toBeInstanceOf(Color);
      expect(c2).toBeInstanceOf(Color);
      expect(c3).toBeInstanceOf(Color);
    });

    it('should produce correct triadic colors', () => {
      const color = new Color('oklch(0.7 0.15 60)');
      const [c1, c2, c3] = color.triadic();

      const hues = [c1.toOklch().h, c2.toOklch().h, c3.toOklch().h];

      expect(hues[0]).toBeCloseTo(60, 1);
      expect(hues[1]).toBeCloseTo(180, 1);
      expect(hues[2]).toBeCloseTo(300, 1);
    });
  });

  describe('Integration and immutability', () => {
    it('should not mutate original color', () => {
      const color = new Color('#ff0000');
      const originalHex = color.hex();

      color.complement();
      color.triadic();
      color.palette();

      expect(color.hex()).toBe(originalHex);
    });

    it('should work with chained operations', () => {
      const color = new Color('#ff0000');
      const complement = color.complement();
      const darker = complement.darken(20);
      const triadic = darker.triadic();

      expect(triadic).toHaveLength(3);
      triadic.forEach(c => expect(c).toBeInstanceOf(Color));
    });

    it('should preserve alpha through harmony operations', () => {
      const color = new Color('rgba(255, 0, 0, 0.5)');

      expect(color.complement().alpha()).toBe(0.5);

      color.triadic().forEach(c => expect(c.alpha()).toBe(0.5));
    });
  });
});
