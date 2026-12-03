import { Color } from '../../src/core/Color';
import { auditCssVariables, fixCssVariables } from '../../src/audit/cssVariables';
import {
  adjustCssVariables,
  applyThemeToCss,
  inspectCssTheme,
  scopeMode,
  tokenGroup,
} from '../../src/audit/themeEdit';
import { generateSystem } from '../../src/system/generator';

// shadcn/ui v4 default (neutral) globals.css, trimmed: aliases in @theme inline,
// literal tokens in :root and .dark, no chart or status colors.
const SHADCN = `@import "tailwindcss";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
}

:root {
  --radius: 0.625rem;
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
}

@layer base {
  body {
    @apply bg-background text-foreground;
  }
}
`;

// shadcn/ui v3 style: bare HSL channels, light only.
const SHADCN_V3 = `@tailwind base;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 221.2 83.2% 53.3%;
    --primary-foreground: 210 40% 98%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --border: 214.3 31.8% 91.4%;
  }
}
`;

// Tailwind v4 without shadcn: hex tokens and a brand scale in @theme.
const TAILWIND = `@import "tailwindcss";

@theme {
  --color-brand-50: #eef2ff;
  --color-brand-500: #6366f1;
  --color-brand-600: #4f46e5;
  --color-surface: #ffffff;
  --color-ink: #111827;
  --color-sparkle: #f0abfc;
}
`;

const modeValues = (css: string, name: string) => inspectCssTheme(css).tokens.find(t => t.name === name)?.values;

describe('tokenGroup', () => {
  it.each([
    ['background', 'surfaces'], ['card', 'surfaces'], ['--sidebar', 'surfaces'], ['muted', 'surfaces'],
    ['foreground', 'text'], ['muted-foreground', 'text'], ['--color-primary-foreground', 'text'],
    ['primary', 'brand'], ['ring', 'brand'], ['sidebar-primary', 'brand'], ['color-brand-500', 'brand'],
    ['accent', 'accent'], ['border', 'borders'], ['input', 'borders'], ['sidebar-border', 'borders'],
    ['destructive', 'status'], ['success', 'status'], ['chart-3', 'charts'], ['radius', 'other'],
  ])('%s is %s', (name, group) => {
    expect(tokenGroup(name)).toBe(group);
  });
});

describe('scopeMode', () => {
  it('reads the common light and dark selectors', () => {
    expect(scopeMode(':root')).toBe('light');
    expect(scopeMode('@layer base » :root')).toBe('light');
    expect(scopeMode('@theme')).toBe('light');
    expect(scopeMode('.dark')).toBe('dark');
    expect(scopeMode('[data-theme="dark"]')).toBe('dark');
    expect(scopeMode('@media (prefers-color-scheme: dark) » :root')).toBe('dark');
    expect(scopeMode('.button')).toBeUndefined();
  });
});

describe('inspectCssTheme', () => {
  it('describes a shadcn/ui v4 theme and flags the untouched neutral primary', () => {
    const report = inspectCssTheme(SHADCN);
    expect(report.kind).toBe('shadcn');
    expect(report.format).toBe('oklch');
    expect(report.modes).toEqual(['light', 'dark']);
    expect(report.scopes).toEqual({ light: ':root', dark: '.dark' });
    expect(report.brand).toMatchObject({ token: '--primary', look: 'neutral' });
    expect(report.missing).toContain('chart colors');
    // Aliases in @theme inline are not tokens of their own.
    expect(report.tokens.some(t => t.name === 'color-background')).toBe(false);
  });

  it('reads bare HSL channels and reports a missing dark mode', () => {
    const report = inspectCssTheme(SHADCN_V3);
    expect(report.format).toBe('hsl-channels');
    expect(report.modes).toEqual(['light']);
    expect(report.missing).toContain('dark mode');
    expect(report.brand?.hex).toBe(new Color('hsl(221.2 83.2% 53.3%)').hex());
  });

  it('adds a prefers-color-scheme dark block to a hand-written theme', () => {
    const plain = ':root {\n  --bg: #ffffff;\n  --text: #0f172a;\n  --text-muted: #94a3b8;\n  --brand: #6366f1;\n}\n';
    const { css } = applyThemeToCss(plain, generateSystem('#c2410c'), { add: true });
    expect(css).toContain('--brand: #c2410c;');
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\n  :root \{\n    --bg: #/);
    expect(auditCssVariables(css).checked).toBeGreaterThanOrEqual(4);
    expect(auditCssVariables(fixCssVariables(css).css).passed).toBe(true);
  });

  it('reads a Tailwind @theme and flags an indigo primary as the common default', () => {
    const report = inspectCssTheme(TAILWIND);
    expect(report.kind).toBe('tailwind');
    expect(report.format).toBe('hex');
    expect(report.brand).toMatchObject({ token: '--color-brand-600', look: 'common-default' });
  });

  it('flags every shadcn/ui base color primary as neutral, Slate and Gray included', () => {
    const withPrimary = (value: string) => inspectCssTheme(SHADCN.replace('--primary: oklch(0.205 0 0);', `--primary: ${value};`)).brand?.look;
    const v3WithPrimary = (value: string) => inspectCssTheme(SHADCN_V3.replace('--primary: 221.2 83.2% 53.3%;', `--primary: ${value};`)).brand?.look;
    const defaults = {
      neutral: 'oklch(0.205 0 0)', zinc: 'oklch(0.21 0.006 285.885)', stone: 'oklch(0.216 0.006 56.043)',
      gray: 'oklch(0.21 0.034 264.665)', slate: 'oklch(0.208 0.042 265.755)', mauve: 'oklch(0.212 0.019 322.12)',
      olive: 'oklch(0.228 0.013 107.4)', mist: 'oklch(0.218 0.008 223.9)', taupe: 'oklch(0.214 0.009 43.1)',
    };
    for (const [base, value] of Object.entries(defaults)) expect([base, withPrimary(value)]).toEqual([base, 'neutral']);
    for (const value of ['222.2 47.4% 11.2%', '220.9 39.3% 11%', '240 5.9% 10%', '24 9.8% 10%']) {
      expect([value, v3WithPrimary(value)]).toEqual([value, 'neutral']);
    }
    // Tailwind's slate-900 and gray-900, which apps also use as the shadcn primary.
    expect(withPrimary('#0f172a')).toBe('neutral');
    expect(withPrimary('#111827')).toBe('neutral');
  });

  it('keeps a chosen dark navy or slate brand as custom', () => {
    for (const value of ['#0b1f4d', '#14213d', '#1e293b']) {
      expect([value, inspectCssTheme(SHADCN.replace('--primary: oklch(0.205 0 0);', `--primary: ${value};`)).brand?.look]).toEqual([value, 'custom']);
    }
  });

  it('returns an empty report for CSS without a theme', () => {
    expect(inspectCssTheme('.a { color: red; }')).toMatchObject({ kind: 'none', tokens: [], modes: [] });
  });
});

describe('applyThemeToCss', () => {
  const teal = generateSystem('#0f766e');

  it('rebrands every token in both modes and leaves all other text unchanged', () => {
    const { css, changes } = applyThemeToCss(SHADCN, teal);
    expect(changes.length).toBeGreaterThan(20);
    expect(modeValues(css, 'primary')?.light).toBe('oklch(0.511 0.086 186.391)');
    // Preserve the file byte for byte outside the changed values.
    const strip = (text: string) => text.replace(/oklch\([^)]*\)/g, 'V');
    expect(strip(css)).toBe(strip(SHADCN));
    expect(css).toContain('--radius: 0.625rem;');
  });

  it('keeps each value in the format it was written in', () => {
    const v3 = applyThemeToCss(SHADCN_V3, teal).css;
    expect(v3).toMatch(/--primary: [\d.]+ [\d.]+% [\d.]+%;/);
    const tailwind = applyThemeToCss(TAILWIND, teal).css;
    expect(tailwind).toMatch(/--color-brand-500: #[0-9a-f]{6};/);
    expect(tailwind).not.toContain('#6366f1');
  });

  it('maps brand scale steps onto the generated scale', () => {
    const tailwind = applyThemeToCss(TAILWIND, teal).css;
    const step = (n: number) => new RegExp(`--color-brand-${n}: (#[0-9a-f]{6})`).exec(tailwind)![1];
    expect(step(500)).toBe(teal.light!.primary![500]!.hex());
    expect(step(50)).toBe(teal.light!.primary![50]!.hex());
    // Preserve custom tokens that Colore cannot map to a theme role.
    expect(tailwind).not.toContain('--color-ink: #111827;');
    expect(tailwind).toContain('--color-sparkle: #f0abfc;');
  });

  it('touches only the requested groups', () => {
    const { changes } = applyThemeToCss(SHADCN, teal, { only: ['brand'] });
    expect(changes.length).toBeGreaterThan(0);
    for (const change of changes) {
      expect(change.variable).toMatch(/^--(primary|primary-foreground|ring)$/);
    }
  });

  it('touches only the requested mode', () => {
    const { changes } = applyThemeToCss(SHADCN, teal, { modes: ['dark'] });
    expect(changes.every(change => change.scope === '.dark')).toBe(true);
  });

  it('adds chart and destructive tokens, with their @theme inline aliases', () => {
    const noDestructive = SHADCN.replace(/\s*--destructive: [^;]+;/g, '');
    const { css, changes } = applyThemeToCss(noDestructive, teal, { add: true });
    for (const name of ['chart-1', 'chart-5', 'destructive']) {
      expect(modeValues(css, name)).toEqual({ light: expect.any(String), dark: expect.any(String) });
      expect(css).toContain(`--color-${name}: var(--${name});`);
    }
    expect(changes.filter(change => change.from === null).length).toBeGreaterThanOrEqual(12);
  });

  it('adds success and warning with their foregrounds when status is requested', () => {
    const { css } = applyThemeToCss(SHADCN, teal, { only: ['status'], add: true, replace: false });
    for (const name of ['success', 'success-foreground', 'warning', 'warning-foreground']) {
      expect(modeValues(css, name)?.light).toBeDefined();
      expect(modeValues(css, name)?.dark).toBeDefined();
    }
    // replace: false leaves the existing destructive color alone.
    expect(modeValues(css, 'destructive')).toEqual(modeValues(SHADCN, 'destructive'));
    expect(auditCssVariables(fixCssVariables(css).css).passed).toBe(true);
  });

  it('adds a complete dark block to a light-only theme', () => {
    const { css } = applyThemeToCss(SHADCN_V3, teal, { add: true });
    const report = inspectCssTheme(css);
    expect(report.modes).toEqual(['light', 'dark']);
    for (const name of ['background', 'foreground', 'muted', 'muted-foreground', 'border']) {
      expect(report.tokens.find(t => t.name === name)!.values.dark).toMatch(/^[\d.]+ [\d.]+% [\d.]+%$/);
    }
    // Every role gets a dark value, even one equal to light, so nothing is silently inherited.
    const dark = css.slice(css.indexOf('.dark {'));
    for (const name of ['primary', 'primary-foreground', 'chart-1']) expect(dark).toContain(`--${name}:`);
    expect(auditCssVariables(fixCssVariables(css).css).passed).toBe(true);
  });

  describe('dark chart colors for a file that keeps its own light charts', () => {
    // shadcn/ui v4 default chart colors, in :root only.
    const CHARTS = [
      'oklch(0.646 0.222 41.116)',
      'oklch(0.6 0.118 184.704)',
      'oklch(0.398 0.07 227.392)',
      'oklch(0.828 0.189 84.429)',
      'oklch(0.769 0.188 70.08)',
    ];
    const withCharts = SHADCN.replace('  --ring: oklch(0.708 0 0);\n}', `  --ring: oklch(0.708 0 0);\n${CHARTS.map((c, i) => `  --chart-${i + 1}: ${c};`).join('\n')}\n}`);
    const lightOnly = withCharts.slice(0, withCharts.indexOf('.dark {')) + withCharts.slice(withCharts.indexOf('@layer base'));
    const hueGap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

    const expectDarkChartsFollowLight = (css: string) => {
      const background = new Color(modeValues(css, 'background')!.dark!);
      CHARTS.forEach((light, i) => {
        const dark = new Color(modeValues(css, `chart-${i + 1}`)!.dark!);
        expect(hueGap(dark.toOklch().h, new Color(light).toOklch().h)).toBeLessThan(5);
        // The stock navy chart-3 already fails 3:1 on the light background; dark mode still lifts it to 3:1.
        expect(dark.contrastRatio(background)).toBeGreaterThanOrEqual(3);
      });
    };

    it('adds dark charts to an existing dark block', () => {
      const { css } = applyThemeToCss(withCharts, teal, { add: true, replace: false });
      expect(modeValues(css, 'chart-1')!.light).toBe(CHARTS[0]);
      expectDarkChartsFollowLight(css);
    });

    it('adds dark charts in a new dark block', () => {
      const { css } = applyThemeToCss(lightOnly, teal, { add: true, replace: false });
      expect(inspectCssTheme(css).modes).toEqual(['light', 'dark']);
      expectDarkChartsFollowLight(css);
    });
  });

  it('produces a theme that passes the audit', () => {
    const { css } = applyThemeToCss(SHADCN, generateSystem('#78324e'), { add: true });
    expect(auditCssVariables(fixCssVariables(css).css).passed).toBe(true);
  });

  it('rejects unknown options', () => {
    expect(() => applyThemeToCss(SHADCN, teal, { groups: ['brand'] } as never)).toThrow(/groups/);
  });
});

describe('adjustCssVariables', () => {
  it('warms the surfaces: sets hue and chroma on grays', () => {
    const { css, changes } = adjustCssVariables(SHADCN, { groups: ['surfaces'], hue: 70, chroma: 0.01 });
    expect(changes.every(c => /--(background|card|secondary|muted)$/.test(c.variable))).toBe(true);
    const muted = new Color(modeValues(css, 'muted')!.light!).toOklch();
    expect(muted.h).toBeCloseTo(70, 0);
    expect(muted.c).toBeCloseTo(0.01, 3);
  });

  it('adds, scales and sets channels', () => {
    const one = ':root { --primary: oklch(0.5 0.1 200); }';
    const read = (css: string) => new Color(modeValues(css, 'primary')!.light!).toOklch();
    expect(read(adjustCssVariables(one, { tokens: ['primary'], lightness: '+0.1' }).css).l).toBeCloseTo(0.6, 3);
    expect(read(adjustCssVariables(one, { tokens: ['--primary'], chroma: 'x0.5' }).css).c).toBeCloseTo(0.05, 3);
    expect(read(adjustCssVariables(one, { tokens: ['primary'], hue: '-20' }).css).h).toBeCloseTo(180, 1);
    expect(read(adjustCssVariables(one, { tokens: ['primary'], hue: 30 }).css).h).toBeCloseTo(30, 1);
  });

  it('keeps sRGB tokens inside sRGB', () => {
    const { css } = adjustCssVariables(SHADCN, { groups: ['surfaces'], chroma: 0.3, hue: 150 });
    for (const token of inspectCssTheme(css).tokens.filter(t => t.group === 'surfaces')) {
      expect(new Color(token.values.light!).isInGamut('srgb')).toBe(true);
    }
  });

  it('limits changes to the chosen modes', () => {
    const { changes } = adjustCssVariables(SHADCN, { groups: ['surfaces'], lightness: '-0.02', modes: ['light'] });
    expect(changes.length).toBeGreaterThan(0);
    expect(changes.every(c => c.scope === ':root')).toBe(true);
  });

  it('explains bad input', () => {
    expect(() => adjustCssVariables(SHADCN, { hue: 10 })).toThrow(/groups or tokens/);
    expect(() => adjustCssVariables(SHADCN, { groups: ['surfaces'] })).toThrow(/lightness, chroma or hue/);
    expect(() => adjustCssVariables(SHADCN, { groups: ['walls' as never], hue: 1 })).toThrow(/Unknown group/);
    expect(() => adjustCssVariables(SHADCN, { groups: ['surfaces'], hue: 'warmer' })).toThrow(/x0.8/);
  });
});

describe('generated themes', () => {
  it('lightens a dark brand in dark mode so buttons stand out', () => {
    const system = generateSystem('#78324e');
    expect(system.light!.primary!.base.hex()).toBe('#78324e');
    const darkBase = system.dark!.primary!.base;
    expect(darkBase.contrastRatio(system.dark!.primary![950]!)).toBeGreaterThanOrEqual(3);
  });

  it('inverts a gray brand in dark mode, like shadcn/ui', () => {
    const system = generateSystem('#171717');
    expect(system.dark!.primary!.base.toOklch().l).toBeGreaterThan(0.85);
    expect(system.dark!.primary!.base.toOklch().c).toBeLessThan(0.02);
  });

  it('keeps status colors recognizable next to a muted brand', () => {
    const system = generateSystem('#171717');
    for (const role of ['error', 'success', 'warning', 'info'] as const) {
      expect(system.light![role]!.base.toOklch().c).toBeGreaterThan(0.1);
    }
  });

  it('keeps each chart series the same hue in light and dark mode', () => {
    for (const seed of ['#0f766e', '#7c3aed', '#171717', '#f59e0b']) {
      const css = generateSystem(seed).toShadcnCss({ format: 'oklch' });
      const background = new Color(modeValues(css, 'background')!.dark!);
      for (let i = 2; i <= 5; i++) {
        const { light, dark } = modeValues(css, `chart-${i}`)!;
        const gap = Math.abs(((new Color(light!).toOklch().h - new Color(dark!).toOklch().h + 540) % 360) - 180);
        expect(gap).toBeLessThan(5);
        expect(new Color(dark!).contrastRatio(background)).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('gives warning dark text on a bright amber instead of white on olive', () => {
    const warning = generateSystem('#2563eb').light!.warning!;
    expect(warning.onBase.hex()).toBe('#000000');
    expect(warning.base.toOklch().l).toBeGreaterThan(0.65);
  });
});
