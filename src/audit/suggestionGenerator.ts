import { ColorError } from '../core/types';
import type { Color } from '../core/Color';
import { searchContrast } from '../accessibility/contrastSearch';
import { toHex } from '../output/serializers';
import { resolve } from '../resolve/resolver';
import type { AuditIssue } from './types';

function internalOf(color: Color) {
  const [r, g, b, alpha] = color.toArray('srgb-linear');
  return { r, g, b, alpha };
}

/**
 * Suggest the closest passing foreground: same hue where possible, lightness
 * moved only as far as the threshold requires.
 */
export function generateContrastSuggestion(
  fg: Color,
  bg: Color,
  fgName: string,
  threshold: number,
  algorithm: 'wcag' | 'apca'
): AuditIssue['suggestion'] | undefined {
  const reason = algorithm === 'apca'
    ? `Adjusted to achieve APCA Lc >= ${threshold}`
    : `Adjusted to achieve ${threshold}:1 contrast`;

  for (const preserve of ['hue', 'chroma'] as const) {
    try {
      const found = searchContrast(internalOf(fg), internalOf(bg), {
        algorithm: algorithm === 'apca' ? 'apca' : 'wcag2',
        target: threshold,
        preserve,
      });
      return { color: fgName, value: toHex(found), reason };
    } catch (error) {
      if (!(error instanceof ColorError)) throw error;
    }
  }

  const fixed = resolve({
    contrast: algorithm === 'apca'
      ? { against: bg, algorithm: 'apca', minApcaLc: threshold }
      : { against: bg, minRatio: threshold }
  }, { startFrom: fg });

  if (!fixed.satisfied) return undefined;
  return { color: fgName, value: fixed.color.hex(), reason };
}
