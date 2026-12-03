import { Color } from '../core/Color';
import { ColorError, type ColorInput } from '../core/types';
import type { AuditInput, AuditOptions, AuditResult, AuditIssue, ColorPair } from './types';
import { checkContrast } from './contrastChecker';
import { checkDistinction } from './distinctionChecker';
import { checkColorBlindness } from './cvdChecker';
import { detectPairs, mergePairs } from './pairDetector';
import { isColorBlindnessType } from '../blindness/simulate';
import { assertOptions } from '../utils/options';
import { readContrastSpec } from '../resolve/intentMap';

const AUDIT_OPTION_KEYS = new Set<keyof AuditOptions>([
  'algorithm',
  'level',
  'gamut',
  'minDeltaE',
  'minCvdDeltaE',
  'checkColorBlind',
  'cvdTypes',
  'pairs',
  'autoPairs',
]);


function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function validateAuditOptions(options: unknown): asserts options is AuditOptions {
  if (typeof options === 'object' && options !== null && 'contrastLevel' in options) {
    throw new ColorError("audit contrastLevel was replaced by algorithm and level: { algorithm: 'apca', level: 'aa' }");
  }
  assertOptions('audit', options, [...AUDIT_OPTION_KEYS]);
  if (!isRecord(options)) return;

  readContrastSpec('audit', options);
  if (options.gamut !== undefined && options.gamut !== 'srgb' && options.gamut !== 'p3') {
    throw new ColorError(`Audit gamut must be "srgb" or "p3", got ${String(options.gamut)}`);
  }

  for (const name of ['minDeltaE', 'minCvdDeltaE'] as const) {
    const value = options[name];
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value) || value < 0)) {
      throw new ColorError(`${name} must be a finite nonnegative number, got ${String(value)}`);
    }
  }

  for (const name of ['checkColorBlind', 'autoPairs'] as const) {
    const value = options[name];
    if (value !== undefined && typeof value !== 'boolean') {
      throw new ColorError(`${name} must be a boolean, got ${String(value)}`);
    }
  }

  if (options.cvdTypes !== undefined) {
    if (!Array.isArray(options.cvdTypes) || options.cvdTypes.length === 0) {
      throw new ColorError('cvdTypes must be a non-empty array of supported simulation types');
    }
    for (let index = 0; index < options.cvdTypes.length; index++) {
      const type = options.cvdTypes[index];
      if (!isColorBlindnessType(type)) {
        throw new ColorError(`Unsupported cvdTypes[${index}]: ${String(type)}`);
      }
    }
  }

  if (options.pairs !== undefined) {
    if (!Array.isArray(options.pairs)) {
      throw new ColorError('pairs must be an array');
    }
    for (let index = 0; index < options.pairs.length; index++) {
      const pair = options.pairs[index];
      const fg = Array.isArray(pair) ? pair[0] : isRecord(pair) ? pair.fg : undefined;
      const bg = Array.isArray(pair) ? pair[1] : isRecord(pair) ? pair.bg : undefined;
      const validTuple = !Array.isArray(pair) || pair.length === 2;
      const validObject = Array.isArray(pair) || (isRecord(pair) && Object.keys(pair).every(key => key === 'fg' || key === 'bg'));
      if (
        !validTuple ||
        !validObject ||
        typeof fg !== 'string' ||
        fg.length === 0 ||
        typeof bg !== 'string' ||
        bg.length === 0
      ) {
        throw new ColorError(`pairs[${index}] must be [foreground, background] or { fg, bg }`);
      }
    }
  }
}

function checkGamut(
  colors: Map<string, Color>,
  options: AuditOptions
): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const gamut = options.gamut || 'srgb';

  for (const [name, color] of colors) {
    if (!color.isInGamut(gamut)) {
      const mapped = color.toGamut(gamut);

      issues.push({
        type: 'gamut',
        severity: 'warning',
        message: `${name} is outside ${gamut} gamut`,
        colors: [name],
        suggestion: {
          color: name,
          value: mapped.hex(),
          reason: `Gamut-mapped to ${gamut}`
        }
      });
    }
  }

  return issues;
}

/** Check colors for contrast, gamut, and perceptual distinction, including under color vision simulations. */
export function audit(
  input: AuditInput,
  options: AuditOptions = {}
): AuditResult {
  if (!isRecord(input)) {
    throw new ColorError('Audit input must be an object of named colors');
  }
  validateAuditOptions(options);

  const spec = readContrastSpec('audit', options);
  const normalizedOptions: AuditOptions = { ...options, algorithm: spec.algorithm, level: spec.level };

  const parsedColors = new Map<string, Color>();
  for (const [name, colorInput] of Object.entries(input)) {
    if (colorInput instanceof Color) {
      parsedColors.set(name, colorInput);
    } else {
      parsedColors.set(name, new Color(colorInput as ColorInput));
    }
  }

  const colorNames = Array.from(parsedColors.keys());

  let pairs = normalizedOptions.autoPairs !== false
    ? detectPairs(colorNames)
    : [];
  pairs = mergePairs(pairs, normalizedOptions.pairs);

  // Report invalid pairs as configuration errors. Count only pairs that were checked.
  const executablePairs: ColorPair[] = [];
  const configurationIssues: AuditIssue[] = [];
  for (const pair of pairs) {
    const missingNames = [pair.fg, pair.bg].filter(name => !parsedColors.has(name));
    if (missingNames.length > 0) {
      configurationIssues.push({
        type: 'configuration',
        severity: 'error',
        message: `Invalid contrast pair ${pair.fg} on ${pair.bg}: unknown color ${missingNames.join(', ')}`,
        colors: [pair.fg, pair.bg]
      });
      continue;
    }
    executablePairs.push(pair);
  }

  const allIssues: AuditIssue[] = [...configurationIssues];

  const contrastIssues = checkContrast(parsedColors, executablePairs, normalizedOptions);
  allIssues.push(...contrastIssues);

  const gamutIssues = checkGamut(parsedColors, normalizedOptions);
  allIssues.push(...gamutIssues);

  const distinctionIssues = checkDistinction(parsedColors, normalizedOptions);
  allIssues.push(...distinctionIssues);

  const colorBlindIssues = checkColorBlindness(parsedColors, executablePairs, normalizedOptions);
  allIssues.push(...colorBlindIssues);

  // Errors first, then warnings; order within each group is check order.
  const issues = [
    ...allIssues.filter(issue => issue.severity === 'error'),
    ...allIssues.filter(issue => issue.severity === 'warning'),
  ];

  return {
    passed: !issues.some(issue => issue.severity === 'error'),
    checked: executablePairs.length,
    issues,
  };
}
