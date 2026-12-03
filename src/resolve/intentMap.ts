import { ColorError } from '../core/types';

export type ContrastIntent = 'text' | 'largeText' | 'ui' | 'focus' | 'decorative';
export type ContrastAlgorithm = 'wcag2' | 'apca';
export type ContrastLevel = 'aa' | 'aaa';

type LevelTargets = Readonly<Record<ContrastLevel, number>>;

/**
 * WCAG 2 ratios and APCA absolute Lc per intent and level.
 * - text: SC 1.4.3 (AA 4.5) and SC 1.4.6 (AAA 7); APCA Lc 60 / 75.
 * - largeText (>= 18pt, or >= 14pt bold): 3 / 4.5; APCA Lc 45 / 60.
 * - ui, focus: SC 1.4.11 and 2.4.7 define a single 3:1 level, so AAA equals
 *   AA; APCA Lc 45.
 * - decorative: no requirement.
 */
export const CONTRAST_TARGETS: Readonly<Record<ContrastIntent, Readonly<Record<ContrastAlgorithm, LevelTargets>>>> = {
  text:       { wcag2: { aa: 4.5, aaa: 7 },   apca: { aa: 60, aaa: 75 } },
  largeText:  { wcag2: { aa: 3,   aaa: 4.5 }, apca: { aa: 45, aaa: 60 } },
  ui:         { wcag2: { aa: 3,   aaa: 3 },   apca: { aa: 45, aaa: 45 } },
  focus:      { wcag2: { aa: 3,   aaa: 3 },   apca: { aa: 45, aaa: 45 } },
  decorative: { wcag2: { aa: 0,   aaa: 0 },   apca: { aa: 0,  aaa: 0 } },
};

/** Threshold for an intent, algorithm and level. */
export function contrastTarget(
  intent: ContrastIntent = 'text',
  algorithm: ContrastAlgorithm = 'wcag2',
  level: ContrastLevel = 'aa'
): number {
  return CONTRAST_TARGETS[intent][algorithm][level];
}

/** AA threshold for an intent (internal constraint solver). */
export function resolveContrastIntent(intent: ContrastIntent, algorithm: ContrastAlgorithm = 'wcag2'): number {
  return contrastTarget(intent, algorithm, 'aa');
}

export interface ContrastSpec {
  algorithm: ContrastAlgorithm;
  level: ContrastLevel;
  intent: ContrastIntent;
}

/**
 * Validate and default `algorithm`, `level` and `intent` from an options
 * object. Accepts `'AA'`/`'AAA'` in any case, since that is how WCAG writes
 * them.
 */
export function readContrastSpec(
  label: string,
  options: { algorithm?: unknown; level?: unknown; intent?: unknown }
): ContrastSpec {
  const algorithm = options.algorithm ?? 'wcag2';
  if (algorithm !== 'wcag2' && algorithm !== 'apca') {
    throw new ColorError(`${label} algorithm must be "wcag2" or "apca", got ${String(algorithm)}`);
  }
  const rawLevel = options.level ?? 'aa';
  const level = typeof rawLevel === 'string' ? rawLevel.toLowerCase() : rawLevel;
  if (level !== 'aa' && level !== 'aaa') {
    throw new ColorError(`${label} level must be "aa" or "aaa", got ${String(rawLevel)}`);
  }
  const intent = options.intent ?? 'text';
  if (typeof intent !== 'string' || !Object.prototype.hasOwnProperty.call(CONTRAST_TARGETS, intent)) {
    throw new ColorError(
      `${label} intent must be one of ${Object.keys(CONTRAST_TARGETS).join(', ')}, got ${String(intent)}`
    );
  }
  return { algorithm, level, intent: intent as ContrastIntent };
}

/** `'WCAG 2 AA'`, `'APCA AAA'`: for messages. */
export function describeContrast(spec: Pick<ContrastSpec, 'algorithm' | 'level'>): string {
  return `${spec.algorithm === 'apca' ? 'APCA' : 'WCAG 2'} ${spec.level.toUpperCase()}`;
}

export interface TargetOptions {
  /** What the foreground is used for. Default `'text'`. */
  intent?: ContrastIntent;
  /** Contrast model. Default `'wcag2'`. */
  algorithm?: ContrastAlgorithm;
  /** WCAG level the target is taken from. Default `'aa'`. */
  level?: ContrastLevel;
  /** Explicit threshold (WCAG ratio or APCA Lc) instead of `intent` + `level`. */
  target?: number;
}

export const TARGET_OPTION_KEYS = ['intent', 'algorithm', 'level', 'target'] as const;

/** Resolve `{ intent, algorithm, level, target }` to one threshold. */
export function readContrastTarget(
  label: string,
  options: TargetOptions
): { algorithm: ContrastAlgorithm; target: number } {
  const spec = readContrastSpec(label, options);
  const { target } = options;
  if (target === undefined) return { algorithm: spec.algorithm, target: contrastTarget(spec.intent, spec.algorithm, spec.level) };
  if (options.level !== undefined) {
    throw new ColorError(`${label}: pass either target or level, not both`);
  }
  if (typeof target !== 'number' || !Number.isFinite(target) || target < 0) {
    throw new ColorError(`${label} target must be a finite non-negative number, got ${String(target)}`);
  }
  if (spec.algorithm === 'wcag2' && target > 21) {
    throw new ColorError(`WCAG 2 contrast ranges from 1 to 21, got target ${target}`);
  }
  if (spec.algorithm === 'apca' && target > 108) {
    throw new ColorError(`APCA contrast tops out near Lc 108, got target ${target}`);
  }
  return { algorithm: spec.algorithm, target };
}
