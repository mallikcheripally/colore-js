import { ColorError, type InternalColor, type MixColorSpace } from '../core/types';
import { fromLinear, hueIndex, toLinear } from '../spaces/convert';
import { interpolateHue } from '../utils/math';
import { assertUnitRatio } from '../utils/options';

const MIX_SPACES: readonly string[] = ['srgb', 'hsl', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'xyz', 'p3'];

/**
 * Mix two colors together
 * @param color1 First color
 * @param color2 Second color
 * @param ratio Mix ratio (0 = all color1, 1 = all color2)
 * @param space Color space to interpolate in (default: 'oklab')
 * @returns Mixed color
 */
export function mix(
  color1: InternalColor,
  color2: InternalColor,
  ratio: number = 0.5,
  space: MixColorSpace = 'oklab'
): InternalColor {
  assertUnitRatio('mix ratio (the share of the second color)', ratio);

  if (!MIX_SPACES.includes(space)) {
    throw new ColorError(`Unsupported mix color space: ${String(space)}`);
  }
  const c1 = fromLinear(space, color1);
  const c2 = fromLinear(space, color2);
  const hue = hueIndex(space);

  const result: number[] = [];
  for (let i = 0; i < 3; i++) {
    if (i === hue) {
      result.push(interpolateHue(c1[i], c2[i], ratio));
    } else {
      result.push(c1[i] * (1 - ratio) + c2[i] * ratio);
    }
  }

  const alpha = color1.alpha * (1 - ratio) + color2.alpha * ratio;

  const [r, g, b] = toLinear(space, result[0], result[1], result[2]);
  return { r, g, b, alpha };
}

