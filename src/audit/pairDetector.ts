import type { ColorPair } from './types';

const NAMING_RULES = [
  {
    fg: /^text$/,
    bgFromFg: () => 'background'
  },
  {
    fg: /^text[-_.]/,
    bg: /^(?:bg|background)[-_.]/,
    matchSuffix: true
  },
  {
    fg: /[-_.]text$/,
    bg: /[-_.](?:bg|surface|background)$/,
    matchPrefix: true
  },
  // "on-*" on "*" (Material Design pattern)
  {
    fg: /^on[-_.](.+)/,
    bgFromFg: (match: RegExpMatchArray) => match[1]
  },
  {
    fg: /(.+)[-_.](?:foreground|fg)$/,
    bgFromFg: (match: RegExpMatchArray) => `${match[1]}-background`
  },
  {
    fg: /(.+)[-_.]fg$/,
    bgFromFg: (match: RegExpMatchArray) => `${match[1]}-bg`
  }
];

function extractCommonPart(name: string, pattern: RegExp, position: 'prefix' | 'suffix'): string | null {
  const match = name.match(pattern);
  if (!match) return null;

  if (position === 'prefix') {
    const index = name.search(pattern);
    return index > 0 ? name.substring(0, index) : null;
  } else {
    const index = name.search(pattern);
    const matchLength = match[0].length;
    const afterIndex = index + matchLength;
    return afterIndex < name.length ? name.substring(afterIndex) : null;
  }
}

/**
 * Auto-detect contrast pairs from color names
 */
export function detectPairs(colorNames: string[]): ColorPair[] {
  const pairs: ColorPair[] = [];
  const pairSet = new Set<string>(); // For deduplication

  const nameSet = new Set(colorNames);

  for (const name of colorNames) {
    for (const rule of NAMING_RULES) {
      const fgMatch = name.match(rule.fg);
      if (!fgMatch) continue;

      let bgName: string | null = null;

      if (rule.bgFromFg) {
        bgName = rule.bgFromFg(fgMatch);
      } else if (rule.bg) {
        if (rule.matchSuffix) {
          const suffix = extractCommonPart(name, rule.fg, 'suffix');
          if (suffix) {
            // Compare the complete role suffix after the recognized prefix.
            for (const candidate of colorNames) {
              const candidateSuffix = extractCommonPart(candidate, rule.bg, 'suffix');
              if (candidateSuffix === suffix) {
                bgName = candidate;
                break;
              }
            }
          }
        } else if (rule.matchPrefix) {
          const prefix = extractCommonPart(name, rule.fg, 'prefix');
          if (prefix) {
            // Compare the complete role prefix before the recognized suffix.
            for (const candidate of colorNames) {
              const candidatePrefix = extractCommonPart(candidate, rule.bg, 'prefix');
              if (candidatePrefix === prefix) {
                bgName = candidate;
                break;
              }
            }
          }
        }
      }

      if (bgName && nameSet.has(bgName)) {
        const pairKey = `${name}|${bgName}`;
        if (!pairSet.has(pairKey)) {
          pairSet.add(pairKey);
          pairs.push({ fg: name, bg: bgName });
        }
      }
    }
  }

  // Additional pattern: same prefix with text/surface suffixes
  const prefixGroups = new Map<string, { text: string[], surface: string[] }>();

  for (const name of colorNames) {
    const textMatch = name.match(/^(.+?)[-_.](?:text|foreground|fg)$/);
    if (textMatch) {
      const prefix = textMatch[1];
      if (!prefixGroups.has(prefix)) {
        prefixGroups.set(prefix, { text: [], surface: [] });
      }
      prefixGroups.get(prefix)!.text.push(name);
    }

    const surfaceMatch = name.match(/^(.+?)[-_.](?:surface|background|bg)$/);
    if (surfaceMatch) {
      const prefix = surfaceMatch[1];
      if (!prefixGroups.has(prefix)) {
        prefixGroups.set(prefix, { text: [], surface: [] });
      }
      prefixGroups.get(prefix)!.surface.push(name);
    }
  }

  for (const group of prefixGroups.values()) {
    for (const fg of group.text) {
      for (const bg of group.surface) {
        const pairKey = `${fg}|${bg}`;
        if (!pairSet.has(pairKey)) {
          pairSet.add(pairKey);
          pairs.push({ fg, bg });
        }
      }
    }
  }

  return pairs;
}

export function mergePairs(
  autoPairs: ColorPair[],
  explicitPairs: Array<ColorPair | [string, string]> = []
): ColorPair[] {
  const pairSet = new Set<string>();
  const merged: ColorPair[] = [];

  for (const pair of autoPairs) {
    const key = `${pair.fg}|${pair.bg}`;
    if (!pairSet.has(key)) {
      pairSet.add(key);
      merged.push(pair);
    }
  }

  for (const pair of explicitPairs) {
    const fg = Array.isArray(pair) ? pair[0] : pair.fg;
    const bg = Array.isArray(pair) ? pair[1] : pair.bg;
    const key = `${fg}|${bg}`;
    if (!pairSet.has(key)) {
      pairSet.add(key);
      merged.push({ fg, bg });
    }
  }

  return merged;
}
