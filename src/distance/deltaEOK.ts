import { InternalColor } from '../core/types';
import { linearRgbToOklab } from '../spaces/oklab';

/**
 * Euclidean distance in OKLab. Zero means identical colors. As a guide,
 * differences below 0.02 are barely perceptible, 0.02–0.05 are small,
 * 0.05–0.1 are noticeable, and values above 0.1 are significant.
 */
export function deltaEOK(color1: InternalColor, color2: InternalColor): number {
  const [L1, a1, b1] = linearRgbToOklab(color1.r, color1.g, color1.b);
  const [L2, a2, b2] = linearRgbToOklab(color2.r, color2.g, color2.b);

  const dL = L1 - L2;
  const da = a1 - a2;
  const db = b1 - b2;

  return Math.sqrt(dL * dL + da * da + db * db);
}
