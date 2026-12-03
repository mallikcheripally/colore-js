import { Color } from '../core/Color';
import type { SemanticRole, RoleHueTargets, RoleColors, SystemConfig } from './types';
import { STANDARD_SHADE_NAMES } from './types';
import { buildRamp } from '../palette/ramp';

function normalizeHue(hue: number): number {
  return ((hue % 360) + 360) % 360;
}

function getHueSeparation(hue1: number, hue2: number): number {
  const diff = Math.abs(normalizeHue(hue1) - normalizeHue(hue2));
  return Math.min(diff, 360 - diff);
}

function deriveInfoHue(brandHue: number): number {
  if (brandHue >= 210 && brandHue <= 270) return 195;
  return 240;
}


export function deriveRoleHues(brandColor: Color, config: SystemConfig = {}): RoleHueTargets {
  const brandOklch = brandColor.toOklch();
  return deriveRoleHuesFromValues(brandOklch.h, brandOklch.c, config);
}

export function deriveRoleHuesFromValues(
  brandHue: number,
  brandChroma: number,
  config: SystemConfig = {}
): RoleHueTargets {
  const isChromatic = brandChroma > 0.03;
  const taken: number[] = isChromatic ? [normalizeHue(brandHue)] : [];
  const pick = (preferred: number, from: number, to: number) => {
    const hue = pickStatusHue(preferred, from, to, taken);
    taken.push(hue);
    return hue;
  };

  // Each status keeps its meaning: error stays red, warning amber, success green, info blue.
  const error = pick(25, 335, 40);
  const warning = pick(85, 50, 100);
  const success = pick(145, 125, 170);
  const info = pick(deriveInfoHue(brandHue), 195, 265);

  const targets: RoleHueTargets = {
    primary: normalizeHue(brandHue),
    secondary: isChromatic ? normalizeHue(brandHue + 30) : 250,
    error,
    warning,
    success,
    info,
    neutral: config.neutralHue === 'auto' || config.neutralHue === undefined
      ? (isChromatic ? normalizeHue(brandHue) : 0)
      : normalizeHue(config.neutralHue)
  };

  return resolveSecondaryConflicts(targets, isChromatic);
}

const MIN_ROLE_SEPARATION = 20;
const COMFORTABLE_SEPARATION = 30;

/**
 * The hue inside a status's own range that sits farthest from the hues already
 * used (up to a comfortable 30°), and among those the one nearest `preferred`.
 * The range widens only if nothing in it clears the 20° minimum.
 */
function pickStatusHue(preferred: number, from: number, to: number, taken: number[]): number {
  for (let widen = 0; widen <= 90; widen += 30) {
    const start = from - widen;
    const span = normalizeHue(to - from) + 2 * widen;
    let best: { hue: number; separation: number; distance: number } | undefined;
    for (let step = 0; step <= span; step++) {
      const hue = normalizeHue(start + step);
      const separation = Math.min(COMFORTABLE_SEPARATION, ...taken.map(t => getHueSeparation(hue, t)));
      const distance = getHueSeparation(hue, preferred);
      if (!best || separation > best.separation || (separation === best.separation && distance < best.distance)) {
        best = { hue, separation, distance };
      }
    }
    if (best && best.separation >= MIN_ROLE_SEPARATION) return best.hue;
  }
  return normalizeHue(preferred);
}

/**
 * Secondary is a free, brand-adjacent hue: the first offset from the brand
 * (30° either way, then wider) that clears every other role.
 */
function resolveSecondaryConflicts(targets: RoleHueTargets, isChromatic: boolean): RoleHueTargets {
  const others = (['primary', 'error', 'warning', 'success', 'info'] as const).map(role => targets[role]);
  const clear = (hue: number) => others.every(other => getHueSeparation(hue, other) >= MIN_ROLE_SEPARATION);
  if (clear(targets.secondary)) return targets;
  // A chromatic brand's secondary sits 30° off the brand; a gray brand's starts at 250.
  const [base, offsets] = isChromatic
    ? [targets.primary, [30, -30, 45, -45, 60, -60, 75, -75, 90, -90, 120, -120, 150, -150, 180]]
    : [250, [25, -25, 50, -50, 75, -75, 100, -100, 150, 180]];
  for (const offset of offsets) {
    const hue = normalizeHue(base + offset);
    if (clear(hue)) return { ...targets, secondary: hue };
  }
  return targets;
}

/**
 * Build a role's 50–950 scale from the shared ramp. A user-supplied seed
 * (the brand, or a `roleSeeds` entry) is placed exactly at its nearest shade.
 */
export function generateShadeScale(
  roleHue: number,
  roleChroma: number,
  _role: SemanticRole,
  seed?: Color
): RoleColors {
  const shadesMap: Record<string | number, Color> = {};
  let anchor;
  if (seed) {
    // System tokens serialize to sRGB, so an out-of-gamut seed is mapped first.
    const [r, g, b] = seed.toGamut('srgb').toArray('srgb-linear');
    anchor = { r, g, b, alpha: 1 };
  }
  const { colors } = buildRamp({ hue: roleHue, chroma: roleChroma, anchor });
  STANDARD_SHADE_NAMES.forEach((shadeName, index) => {
    shadesMap[shadeName] = new Color({ space: 'srgb-linear', ...colors[index] });
  });

  const shadeValues = Object.values(shadesMap);
  const base = shadesMap[500] as Color;
  const lightSurface = shadesMap[50] as Color;
  const lightSurfaceHover = shadesMap[100] as Color;
  const darkBorder = (shadesMap[800] ?? shadeValues[shadeValues.length - 3] ?? base) as Color;

  return {
    ...(shadesMap as Record<string, Color>),
    base,
    surface: lightSurface,
    surfaceHover: lightSurfaceHover,
    onSurface: lightSurface.bestTextColor(),
    onBase: base.bestTextColor(),
    border: (shadesMap[200] ?? lightSurfaceHover) as Color,
    borderStrong: (shadesMap[300] ?? lightSurfaceHover) as Color,
    subtle: (shadesMap[400] ?? base) as Color,
    baseHover: base,
    baseActive: base,
    baseDisabled: darkBorder,
    baseFocusRing: base,
  };
}

export function determineRoleChroma(role: SemanticRole, brandChroma: number, isNeutral: boolean = false): number {
  if (role === 'neutral' || isNeutral) {
    return brandChroma > 0.03
      ? Math.min(Math.max(brandChroma * 0.08, 0.005), 0.025)
      : 0;
  }
  return Math.min(Math.max(brandChroma, STATUS_ROLES.has(role) ? MIN_STATUS_CHROMA : 0.08), 0.25);
}

/** Status colors must read as red, amber, green and blue even beside a muted brand. */
export const MIN_STATUS_CHROMA = 0.13;
const STATUS_ROLES = new Set<SemanticRole>(['error', 'warning', 'success', 'info']);
