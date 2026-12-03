import { ColorError, InternalColor, InterpolationColorSpace } from '../core/types';
import { linearRgbToOklab, oklabToLinearRgb } from '../spaces/oklab';
import { linearRgbToXyz, xyzToLinearRgb } from '../spaces/xyz';
import { xyzToLab, labToXyz } from '../spaces/lab';
import { srgbToHsl, hslToSrgb } from '../spaces/hsl';
import { linearRgbToSrgb, srgbToLinearRgb } from '../spaces/srgb';
import { oklabToOklch, oklchToOklab } from '../spaces/oklch';
import { labToLch, lchToLab } from '../spaces/lch';
import { linearRgbToP3, p3ToLinearRgb } from '../spaces/p3';
import { lerp, interpolateHue } from './math';

const INTERPOLATION_SPACES = new Set<InterpolationColorSpace>([
  'srgb', 'p3', 'hsl', 'lab', 'lch', 'oklab', 'oklch',
]);

export function assertInterpolationColorSpace(
  space: unknown
): asserts space is InterpolationColorSpace {
  if (!INTERPOLATION_SPACES.has(space as InterpolationColorSpace)) {
    throw new ColorError(`Unsupported interpolation color space: ${String(space)}`);
  }
}

/**
 * Interpolate between two colors in a specific color space.
 * @param color1 - First color
 * @param color2 - Second color
 * @param t - Interpolation factor (0-1)
 * @param space - Color space for interpolation
 * @returns Interpolated color
 */
export function interpolateColors(
  color1: InternalColor,
  color2: InternalColor,
  t: number,
  space: InterpolationColorSpace
): InternalColor {
  assertInterpolationColorSpace(space);
  const alpha = lerp(color1.alpha, color2.alpha, t);

  switch (space) {
    case 'srgb': {
      const [r1, g1, b1] = linearRgbToSrgb(color1.r, color1.g, color1.b);
      const [r2, g2, b2] = linearRgbToSrgb(color2.r, color2.g, color2.b);

      const r = lerp(r1, r2, t);
      const g = lerp(g1, g2, t);
      const b = lerp(b1, b2, t);

      const [lr, lg, lb] = srgbToLinearRgb(r, g, b);
      return { r: lr, g: lg, b: lb, alpha };
    }

    case 'p3': {
      // Interpolate in gamma-encoded Display-P3, matching CSS display-p3.
      const [r1, g1, b1] = linearRgbToP3(color1.r, color1.g, color1.b);
      const [r2, g2, b2] = linearRgbToP3(color2.r, color2.g, color2.b);

      const [lr, lg, lb] = p3ToLinearRgb(
        lerp(r1, r2, t),
        lerp(g1, g2, t),
        lerp(b1, b2, t)
      );
      return { r: lr, g: lg, b: lb, alpha };
    }

    case 'hsl': {
      const [sr1, sg1, sb1] = linearRgbToSrgb(color1.r, color1.g, color1.b);
      const [h1, s1, l1] = srgbToHsl(sr1, sg1, sb1);

      const [sr2, sg2, sb2] = linearRgbToSrgb(color2.r, color2.g, color2.b);
      const [h2, s2, l2] = srgbToHsl(sr2, sg2, sb2);

      const h = interpolateHue(h1, h2, t);
      const s = lerp(s1, s2, t);
      const l = lerp(l1, l2, t);

      const [sr, sg, sb] = hslToSrgb(h, s, l);
      const [lr, lg, lb] = srgbToLinearRgb(sr, sg, sb);
      return { r: lr, g: lg, b: lb, alpha };
    }

    case 'lab': {
      const [x1, y1, z1] = linearRgbToXyz(color1.r, color1.g, color1.b);
      const [L1, a1, b1] = xyzToLab(x1, y1, z1);

      const [x2, y2, z2] = linearRgbToXyz(color2.r, color2.g, color2.b);
      const [L2, a2, b2] = xyzToLab(x2, y2, z2);

      const L = lerp(L1, L2, t);
      const a = lerp(a1, a2, t);
      const b = lerp(b1, b2, t);

      const [x, y, z] = labToXyz(L, a, b);
      const [lr, lg, lb] = xyzToLinearRgb(x, y, z);
      return { r: lr, g: lg, b: lb, alpha };
    }

    case 'lch': {
      const [x1, y1, z1] = linearRgbToXyz(color1.r, color1.g, color1.b);
      const [lab_l1, lab_a1, lab_b1] = xyzToLab(x1, y1, z1);
      const [L1, c1, h1] = labToLch(lab_l1, lab_a1, lab_b1);

      const [x2, y2, z2] = linearRgbToXyz(color2.r, color2.g, color2.b);
      const [lab_l2, lab_a2, lab_b2] = xyzToLab(x2, y2, z2);
      const [L2, c2, h2] = labToLch(lab_l2, lab_a2, lab_b2);

      const L = lerp(L1, L2, t);
      const c = lerp(c1, c2, t);
      const h = interpolateHue(h1, h2, t);

      const [lab_l, lab_a, lab_b] = lchToLab(L, c, h);
      const [x, y, z] = labToXyz(lab_l, lab_a, lab_b);
      const [lr, lg, lb] = xyzToLinearRgb(x, y, z);
      return { r: lr, g: lg, b: lb, alpha };
    }

    case 'oklab': {
      const [L1, a1, b1] = linearRgbToOklab(color1.r, color1.g, color1.b);
      const [L2, a2, b2] = linearRgbToOklab(color2.r, color2.g, color2.b);

      const L = lerp(L1, L2, t);
      const a = lerp(a1, a2, t);
      const b = lerp(b1, b2, t);

      const [lr, lg, lb] = oklabToLinearRgb(L, a, b);
      return { r: lr, g: lg, b: lb, alpha };
    }

    case 'oklch': {
      const [ok_l1, ok_a1, ok_b1] = linearRgbToOklab(color1.r, color1.g, color1.b);
      const [L1, c1, h1] = oklabToOklch(ok_l1, ok_a1, ok_b1);

      const [ok_l2, ok_a2, ok_b2] = linearRgbToOklab(color2.r, color2.g, color2.b);
      const [L2, c2, h2] = oklabToOklch(ok_l2, ok_a2, ok_b2);

      const L = lerp(L1, L2, t);
      const c = lerp(c1, c2, t);
      const h = interpolateHue(h1, h2, t);

      const [ok_l, ok_a, ok_b] = oklchToOklab(L, c, h);
      const [lr, lg, lb] = oklabToLinearRgb(ok_l, ok_a, ok_b);
      return { r: lr, g: lg, b: lb, alpha };
    }

    default:
      throw new ColorError(`Unsupported interpolation color space: ${String(space)}`);
  }
}
