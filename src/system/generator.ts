import { Color } from '../core/Color';
import { ColorError, type ColorInput } from '../core/types';
import type {
  ColorSystem,
  GeneratedSystem,
  SystemConfig,
  SemanticRole,
  ThemeColors,
  RoleColors,
  ThemeMode,
  ResolvedSystemConfig
} from './types';
import { contrastTarget, describeContrast, readContrastSpec, type ContrastSpec } from '../resolve/intentMap';
import { systemToShadcnCss, type ShadcnCssOptions } from './shadcn';
import { deriveRoleHues, generateShadeScale, determineRoleChroma, MIN_STATUS_CHROMA } from './roleDerivation';

const STATUS = new Set(['error', 'warning', 'success', 'info']);
import { audit } from '../audit/auditor';
import type { AuditResult, ColorPair } from '../audit/types';
import { resolve } from '../resolve/resolver';
import { ensureContrast } from '../resolve/ensureContrast';
import { exportToCSS, exportToJSON } from './exporters';
import { systemToTailwindCss, type TailwindCssOptions } from './tailwindCss';
import { applyStatesToRole } from './states';
import type { DTCGColorValue, DTCGDocument } from './dtcg';
import { assertOptions } from '../utils/options';

type RoleScaleMap = Record<SemanticRole, RoleColors>;

function colorToDtcgValue(color: Color): DTCGColorValue {
  const o = color.toOklch();
  return {
    colorSpace: 'oklch',
    components: [o.l, o.c, o.h],
    ...(o.alpha !== 1 ? { alpha: o.alpha } : {}),
    hex: color.hex()
  };
}

function getShade(scale: RoleColors, shade: number, fallback: Color): Color {
  return (scale as unknown as Record<string, Color>)[String(shade)] ?? fallback;
}

type SystemContrast = Pick<ContrastSpec, 'algorithm' | 'level'>;

function passesContrast(fg: Color, bg: Color, contrast: SystemContrast): boolean {
  const threshold = contrastTarget('text', contrast.algorithm, contrast.level);
  const isApca = contrast.algorithm === 'apca';
  const serializedFg = new Color(fg.hex());
  const serializedBg = new Color(bg.hex());
  return isApca
    ? Math.abs(serializedFg.contrastAPCA(serializedBg)) >= threshold
    : serializedFg.contrastRatio(serializedBg) >= threshold;
}

/**
 * Move `fg` (keeping its hue) until it meets the system's text target on every
 * background, checked on the serialized hex. Falls back to `fallback`, which
 * passes by construction, if the backgrounds pull in opposite directions.
 */
function readableOnAll(fg: Color, backgrounds: Color[], contrast: SystemContrast, fallback: Color): Color {
  let current = new Color(fg.hex());
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const bg of backgrounds) {
      if (passesContrast(current, bg, contrast)) continue;
      // Leave enough headroom to pass after rounding to 8-bit hex.
      const target = contrastTarget('text', contrast.algorithm, contrast.level) + (contrast.algorithm === 'apca' ? 0.5 : 0.03);
      current = new Color(ensureContrast(current, bg, { algorithm: contrast.algorithm, target }).color.hex());
      changed = true;
    }
    if (!changed) break;
  }
  return backgrounds.every(bg => passesContrast(current, bg, contrast)) ? current : new Color(fallback.hex());
}

/** Resolve a background while keeping the foreground polarity deterministic. */
function ensureBackgroundContrast(bg: Color, fg: Color, contrast: SystemContrast, prefer: 'lighter' | 'darker'): Color {
  const threshold = contrastTarget('text', contrast.algorithm, contrast.level);
  const isApca = contrast.algorithm === 'apca';

  if (passesContrast(fg, bg, contrast)) return new Color(bg.hex());

  const resolved = resolve({
    contrast: isApca
      ? { against: fg, algorithm: 'apca', minApcaLc: threshold }
      : { against: fg, minRatio: threshold },
    gamut: 'srgb'
  }, { startFrom: bg, prefer });
  const serialized = new Color(resolved.color.hex());
  if (resolved.satisfied && passesContrast(fg, serialized, contrast)) return serialized;

  // The polarity endpoints are mathematically reachable for every retained target.
  const endpoint = new Color(prefer === 'lighter' ? '#ffffff' : '#000000');
  if (passesContrast(fg, endpoint, contrast)) return endpoint;
  throw new ColorError(`Unable to generate a ${describeContrast(contrast)} foreground/background pair`);
}

/**
 * When the caller asked to keep a seed exactly, use it as the role base if it
 * already meets the system contrast target against white or black text.
 */
function preservedBase(seed: Color | undefined, contrast: SystemContrast): { base: Color; onBase: Color } | undefined {
  if (!seed) return undefined;
  const base = new Color(seed.hex());
  const white = new Color('#ffffff');
  const black = new Color('#000000');
  const whitePasses = passesContrast(white, base, contrast);
  const blackPasses = passesContrast(black, base, contrast);
  if (!whitePasses && !blackPasses) return undefined;
  if (whitePasses && blackPasses) {
    return { base, onBase: base.contrastRatio(white) >= base.contrastRatio(black) ? white : black };
  }
  return { base, onBase: whitePasses ? white : black };
}

function buildRoleColors(scale: RoleColors, mode: ThemeMode, contrast: SystemContrast, seed?: Color, roleName?: SemanticRole): RoleColors {
  const fallbackBase = scale.base;
  const surface = mode === 'light' ? getShade(scale, 50, fallbackBase) : getShade(scale, 950, fallbackBase);
  const surfaceHover = mode === 'light' ? getShade(scale, 100, surface) : getShade(scale, 900, surface);
  // Yellows, ambers and limes go muddy when darkened enough for white text, so
  // they keep their brightness and take dark text in both modes.
  const mid = getShade(scale, 500, fallbackBase).toOklch();
  const brightRole = mid.c > 0.05 && mid.h >= 60 && mid.h <= 135;
  const lightText = mode === 'light' && !brightRole;
  // A gray brand inverts in dark mode (near-white button, dark text), like shadcn/ui's neutral theme.
  const invertGray = mode === 'dark' && roleName === 'primary' && mid.c < 0.03;
  const preferredBase = lightText ? getShade(scale, 500, fallbackBase) : getShade(scale, invertGray ? 100 : 400, fallbackBase);
  const alternateBase = lightText ? getShade(scale, 600, preferredBase) : getShade(scale, invertGray ? 200 : 300, preferredBase);
  const fixedOnBase = new Color(lightText ? '#ffffff' : '#000000');
  const firstBase = passesContrast(fixedOnBase, preferredBase, contrast) ? preferredBase : alternateBase;
  // In dark mode a dark brand would sink into the background, so the exact seed is kept
  // only when it stands out from the dark surfaces at the 3:1 non-text minimum.
  const darkSurface = getShade(scale, 950, fallbackBase);
  const keepSeed = seed && (mode === 'light' || new Color(seed.hex()).contrastRatio(darkSurface) >= 3);
  const kept = keepSeed ? preservedBase(seed, contrast) : undefined;
  const baseCandidate = kept?.base ??
    ensureBackgroundContrast(firstBase, fixedOnBase, contrast, lightText ? 'darker' : 'lighter');
  const border = mode === 'light' ? getShade(scale, 200, surfaceHover) : getShade(scale, 800, surfaceHover);
  const borderStrong = mode === 'light' ? getShade(scale, 300, border) : getShade(scale, 700, border);
  const subtle = mode === 'light' ? getShade(scale, 400, borderStrong) : getShade(scale, 500, borderStrong);
  const onBase = kept?.onBase ?? fixedOnBase;
  const onSurface = new Color(mode === 'light' ? '#000000' : '#ffffff');
  const accessibleSurface = ensureBackgroundContrast(surface, onSurface, contrast, mode === 'light' ? 'lighter' : 'darker');

  const role: RoleColors = {
    ...scale,
    base: baseCandidate,
    surface: accessibleSurface,
    surfaceHover,
    onSurface,
    onBase,
    border,
    borderStrong,
    subtle,
    baseHover: baseCandidate,
    baseActive: baseCandidate,
    baseDisabled: baseCandidate,
    baseFocusRing: baseCandidate
  };

  return applyStatesToRole(role, { background: accessibleSurface.hex() });
}

function resolvedConfig(config: SystemConfig): ResolvedSystemConfig {
  const allRoles: SemanticRole[] = ['primary', 'secondary', 'error', 'warning', 'success', 'info', 'neutral'];
  const allModes: ThemeMode[] = ['light', 'dark'];
  if (typeof config === 'object' && config !== null && 'steps' in config) {
    throw new ColorError('SystemConfig.steps is not supported; semantic systems use a fixed 11-shade scale');
  }
  if (config.preserveSeed !== undefined && typeof config.preserveSeed !== 'boolean') {
    throw new ColorError(`SystemConfig.preserveSeed must be a boolean, got ${String(config.preserveSeed)}`);
  }
  if (typeof config === 'object' && config !== null && 'overrides' in config) {
    throw new ColorError('SystemConfig.overrides was renamed to SystemConfig.roleSeeds');
  }
  if (typeof config === 'object' && config !== null && 'contrast' in config) {
    throw new ColorError(
      "SystemConfig.contrast was replaced by algorithm and level: { algorithm: 'apca', level: 'aaa' }"
    );
  }
  assertOptions('generateSystem', config, ['roles', 'modes', 'algorithm', 'level', 'neutralHue', 'roleSeeds', 'preserveSeed']);

  if (config.roles !== undefined && !Array.isArray(config.roles)) {
    throw new ColorError('SystemConfig.roles must be an array');
  }
  if (config.modes !== undefined && !Array.isArray(config.modes)) {
    throw new ColorError('SystemConfig.modes must be an array');
  }
  for (const role of config.roles ?? []) {
    if (!allRoles.includes(role)) {
      throw new ColorError(`Unsupported system role: ${String(role)}`);
    }
  }
  for (const mode of config.modes ?? []) {
    if (!allModes.includes(mode)) {
      throw new ColorError(`Unsupported system mode: ${String(mode)}`);
    }
  }
  const contrast = readContrastSpec('generateSystem', config);
  if (
    config.neutralHue !== undefined &&
    config.neutralHue !== 'auto' &&
    (typeof config.neutralHue !== 'number' || !Number.isFinite(config.neutralHue))
  ) {
    throw new ColorError(`SystemConfig.neutralHue must be finite or "auto", got ${String(config.neutralHue)}`);
  }
  for (const role of Object.keys(config.roleSeeds ?? {})) {
    if (!allRoles.includes(role as SemanticRole)) {
      throw new ColorError(`Unsupported system role seed: ${role}`);
    }
  }

  const roles = [...new Set(config.roles ?? allRoles)];
  const modes: ThemeMode[] = [...new Set<ThemeMode>(config.modes ?? allModes)];
  if (roles.length === 0) throw new ColorError('SystemConfig.roles must contain at least one role');
  if (modes.length === 0) throw new ColorError('SystemConfig.modes must contain at least one mode');

  const roleSeeds = Object.fromEntries(
    Object.entries(config.roleSeeds ?? {})
      .filter(([, color]) => color !== undefined)
      .map(([role, color]) => [role, new Color(color!).css()])
  ) as Partial<Record<SemanticRole, string>>;
  Object.freeze(roleSeeds);
  return Object.freeze({
    roles: Object.freeze(roles),
    modes: Object.freeze(modes),
    algorithm: contrast.algorithm,
    level: contrast.level,
    neutralHue: config.neutralHue ?? 'auto',
    roleSeeds,
    preserveSeed: config.preserveSeed ?? true
  });
}

function flattenThemeForAudit(theme: ThemeColors, mode: ThemeMode): { colors: Record<string, Color>; pairs: ColorPair[] } {
  const colors: Record<string, Color> = {};
  const pairs: ColorPair[] = [];

  for (const [role, rc] of Object.entries(theme)) {
    if (!(rc instanceof Object) || !('base' in rc) || !('surface' in rc)) continue;
    const basePath = `${mode}.${role}`;
    const slotMap: Array<[string, Color]> = [
      ['base', rc.base as Color],
      ['surface', rc.surface as Color],
      ['surfaceHover', rc.surfaceHover as Color],
      ['onSurface', rc.onSurface as Color],
      ['onBase', rc.onBase as Color],
      ['border', rc.border as Color],
      ['borderStrong', rc.borderStrong as Color],
      ['subtle', rc.subtle as Color],
      ['baseHover', rc.baseHover as Color],
      ['baseActive', rc.baseActive as Color],
      ['baseDisabled', rc.baseDisabled as Color],
      ['baseFocusRing', rc.baseFocusRing as Color]
    ];

    for (const [slot, color] of slotMap) {
      colors[`${basePath}.${slot}`] = color;
    }

    for (const shade of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]) {
      const shadeColor = (rc as unknown as Record<string, Color>)[String(shade)];
      if (shadeColor) colors[`${basePath}.${shade}`] = shadeColor;
    }

    pairs.push({ fg: `${basePath}.onBase`, bg: `${basePath}.base` });
    pairs.push({ fg: `${basePath}.onSurface`, bg: `${basePath}.surface` });
  }

  // Page-level tokens: body and secondary text on both page surfaces, and the
  // primary button label.
  const semantic: Array<[string, Color]> = [
    ['background', theme.background],
    ['surface', theme.surface],
    ['text', theme.text],
    ['textSubtle', theme.textSubtle],
    ['primaryBase', theme.primaryBase],
    ['onPrimary', theme.onPrimary],
  ];
  for (const [name, color] of semantic) colors[`${mode}.${name}`] = color;
  for (const fg of ['text', 'textSubtle']) {
    for (const bg of ['background', 'surface']) pairs.push({ fg: `${mode}.${fg}`, bg: `${mode}.${bg}` });
  }
  pairs.push({ fg: `${mode}.onPrimary`, bg: `${mode}.primaryBase` });

  return { colors, pairs };
}

function buildModeTheme(
  scales: RoleScaleMap,
  roles: SemanticRole[],
  mode: ThemeMode,
  contrast: SystemContrast,
  seeds: Partial<Record<SemanticRole, Color>> = {}
): ThemeColors {
  const theme = {} as ThemeColors;
  for (const role of roles) {
    theme[role] = buildRoleColors(scales[role], mode, contrast, seeds[role], role);
  }
  const firstRole = theme.primary ?? theme.secondary ?? theme.error ?? theme.warning ?? theme.success ?? theme.info ?? theme.neutral;
  if (!firstRole) {
    throw new Error('Color system generation produced no role colors');
  }

  const primary = theme.primary ?? firstRole;
  const secondary = theme.secondary ?? primary;
  const error = theme.error ?? primary;
  const neutral = theme.neutral ?? primary;

  const background = mode === 'light' ? new Color('#ffffff') : new Color('#111111');
  theme.background = neutral?.surface ?? background;
  theme.surface = neutral?.surfaceHover ?? (mode === 'light' ? new Color('#f8fafc') : new Color('#1f2937'));
  theme.text = neutral?.onSurface ?? theme.background.bestTextColor();
  // Secondary text: the neutral's subtle shade, moved only as far as needed to
  // pass the text target on both page surfaces it is placed on.
  theme.textSubtle = readableOnAll(
    neutral?.subtle ?? theme.text.mix(theme.background, 0.35),
    [theme.background, theme.surface],
    contrast,
    theme.text
  );
  theme.border = neutral?.border ?? theme.text.mix(theme.background, 0.75);
  theme.onPrimary = primary.onBase;
  theme.primaryBase = primary.base;
  theme.secondaryBase = secondary.base;
  theme.errorBase = error.base;
  return theme;
}

export function generateSystem<const M extends readonly ThemeMode[] = readonly ['light', 'dark']>(
  brand: ColorInput | Color,
  config: SystemConfig & { modes?: M } = {}
): GeneratedSystem<M> {
  const brandColor = brand instanceof Color ? brand : new Color(brand);
  const brandOklch = brandColor.toOklch();
  const normalizedConfig = resolvedConfig(config);
  const roles = [...normalizedConfig.roles];
  const contrast: SystemContrast = { algorithm: normalizedConfig.algorithm, level: normalizedConfig.level };
  const modes = [...normalizedConfig.modes];
  const roleHues = deriveRoleHues(brandColor, config);
  const scales = {} as RoleScaleMap;
  const preservedSeeds: Partial<Record<SemanticRole, Color>> = {};

  for (const role of roles) {
    const roleSeed = config.roleSeeds?.[role];
    const hasRoleSeed = roleSeed !== undefined;
    const seedColor = hasRoleSeed ? new Color(roleSeed) : (role === 'primary' ? brandColor : Color.oklch(brandOklch.l, determineRoleChroma(role, brandOklch.c, role === 'neutral'), roleHues[role]));
    const seedOklch = seedColor.toOklch();
    const roleHue = seedOklch.h;
    const roleChroma = role === 'neutral'
      ? determineRoleChroma(role, hasRoleSeed ? seedOklch.c : brandOklch.c, true)
      : seedOklch.c < 0.03 && (role === 'primary' || hasRoleSeed)
        // A chroma floor would introduce a tint into a gray brand’s scale.
        ? seedOklch.c
        : Math.min(Math.max(seedOklch.c, STATUS.has(role) && !hasRoleSeed ? MIN_STATUS_CHROMA : 0.08), 0.25);
    // The brand and explicit role seeds appear exactly at their natural shade.
    const anchor = hasRoleSeed || role === 'primary' ? seedColor : undefined;
    scales[role] = generateShadeScale(roleHue, roleChroma, role, anchor);
    roleHues[role] = roleHue;
    if (normalizedConfig.preserveSeed && (hasRoleSeed || role === 'primary')) {
      preservedSeeds[role] = seedColor;
    }
  }

  const light = modes.includes('light') ? buildModeTheme(scales, roles, 'light', contrast, preservedSeeds) : undefined;
  const dark = modes.includes('dark') ? buildModeTheme(scales, roles, 'dark', contrast, preservedSeeds) : undefined;

  const system = {
    ...(light ? { light } : {}),
    ...(dark ? { dark } : {}),
    config: normalizedConfig,
    seed: brand,
    audit(): AuditResult {
      const lightAudit = light ? flattenThemeForAudit(light, 'light') : { colors: {}, pairs: [] };
      const darkAudit = dark ? flattenThemeForAudit(dark, 'dark') : { colors: {}, pairs: [] };
      return audit(
        { ...lightAudit.colors, ...darkAudit.colors },
        {
          algorithm: contrast.algorithm,
          level: contrast.level,
          pairs: [...lightAudit.pairs, ...darkAudit.pairs],
          autoPairs: false
        }
      );
    },
    toDTCG(): DTCGDocument {
      const doc: DTCGDocument = {
        $schema: 'https://www.designtokens.org/schemas/2025.10/format.json',
        colors: {
          $type: 'color',
          ...(light ? { light: { $type: 'color' } } : {}),
          ...(dark ? { dark: { $type: 'color' } } : {})
        }
      };
      const root = (doc as any).colors;
      for (const [mode, theme] of [['light', light], ['dark', dark]] as const) {
        if (!theme) continue;
        for (const [role, rc] of Object.entries(theme)) {
          if (!(rc instanceof Object) || !('base' in rc) || !('surface' in rc)) {
            if (rc instanceof Color || (rc as any)?._internal) {
              root[mode][role] = { $type: 'color', $value: colorToDtcgValue(rc as Color) };
            }
            continue;
          }
          root[mode][role] = { $type: 'color' };
          const roleGroup = root[mode][role];
          for (const [key, value] of Object.entries(rc)) {
            if (value instanceof Color || (value as any)?._internal) {
              roleGroup[key] = { $type: 'color', $value: colorToDtcgValue(value as Color) };
            }
          }
        }
      }
      return doc;
    },
    toCSS(options) {
      return exportToCSS(this, options);
    },
    toTailwindCss(options?: TailwindCssOptions) {
      return systemToTailwindCss(this, options);
    },
    toShadcnCss(options?: ShadcnCssOptions) {
      return systemToShadcnCss(this, options);
    },
    toJSON() {
      return exportToJSON(this);
    },
    theme(mode: ThemeMode): ThemeColors {
      if (mode !== 'light' && mode !== 'dark') {
        throw new ColorError(`Theme mode must be "light" or "dark", got ${String(mode)}`);
      }
      const theme = mode === 'dark' ? dark : light;
      if (!theme) {
        throw new ColorError(`Theme mode "${mode}" was not generated; add it to SystemConfig.modes`);
      }
      return theme;
    },
  } as ColorSystem;

  return system as unknown as GeneratedSystem<M>;
}
