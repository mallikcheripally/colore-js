'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link2, Moon, Sun } from 'lucide-react';
import { generateSystem } from '@colore/system/generator';
import { ensureContrast } from '@colore/resolve/ensureContrast';
import type { ColorSystem, ThemeColors, ThemeMode } from '@colore/system/types';
import { CampaignPerformance } from './PlaygroundCampaignPerformance';
import { BillingCadence, DeploymentHistory, IncidentAlert, InviteTeammates, NotificationPreferences, TeamPermissions } from './PlaygroundCoreScenes';
import { PublishingChecklistScene, SatisfactionScene, TrafficSourcesScene, ViewDensityScene } from './PlaygroundExtraScenes';
import { CommandSearch, CommentComposer, FileReview, Inbox, IntegrationConnection, UsageLimits } from './PlaygroundMoreScenes';
import { ReleaseSpotlight } from './PlaygroundReleaseSpotlight';
import ToolCodeView, { type ToolCodeFormat } from './ToolCodeView';
import toolCodeStyles from './ToolCodeView.module.css';
import ToolSeedControl from './ToolSeedControl';
import ToolUsage from './ToolUsage';
import { updateToolQuery, useToolSeed } from './tool-state';
import styles from './ThemeBuilder.module.css';

type ContrastLevel = 'aa' | 'aaa';
type SurfaceTone = 'brand' | 'neutral' | 'warm' | 'cool';

const defaultSurfaceTone = 'neutral';
const surfaceTones = {
  neutral: { neutralHue: 0, roleSeeds: { neutral: '#ededed' } },
  brand: { neutralHue: 'auto' },
  warm: { neutralHue: 55, roleSeeds: { neutral: '#f5eadf' } },
  cool: { neutralHue: 250, roleSeeds: { neutral: '#e3edf8' } },
} as const;
const darkSurfaceTints = { warm: '#34271e', cool: '#1e2a3c' } as const;
const darkSurfaceMix = 0.65;
const surfaceOptions = [
  { value: 'neutral', label: 'Neutral' },
  { value: 'brand', label: 'Brand' },
  { value: 'warm', label: 'Warm' },
  { value: 'cool', label: 'Cool' },
] as const;
const semanticRoles = ['primary', 'secondary', 'neutral', 'success', 'info', 'warning', 'error'] as const;

const formatLabels = {
  js: 'JavaScript',
  css: 'CSS variables',
  tailwind: 'Tailwind v4',
  shadcn: 'shadcn/ui',
} as const;

function canvasColor(theme: ThemeColors, mode: ThemeMode) {
  return mode === 'light' ? '#ffffff' : theme.background.hex();
}

function previewSurfaceTint(mode: ThemeMode, tone: SurfaceTone) {
  if (mode !== 'dark' || (tone !== 'warm' && tone !== 'cool')) return undefined;
  return darkSurfaceTints[tone];
}

function sceneColors(theme: ThemeColors, mode: ThemeMode, canvas: string, tone: SurfaceTone, level: ContrastLevel) {
  const primary = theme.primary!;
  const darkShade = primary[700] ?? primary.base;
  const strong = mode === 'light' && darkShade.toOklch().l < primary.base.toOklch().l ? darkShade : primary.base;
  const onStrong = strong === primary.base
    ? primary.onBase.hex()
    : strong.contrastRatio('#ffffff') >= strong.contrastRatio('#000000') ? '#ffffff' : '#000000';
  const tint = previewSurfaceTint(mode, tone);
  const surface = tint ? theme.surface.mix(tint, darkSurfaceMix) : theme.surface;
  const input = theme.background.mix(surface, 0.42);
  const muted = ensureContrast(theme.textSubtle, surface.mix(theme.text, 0.08), { target: level === 'aaa' ? 7 : 4.5 }).color;
  const colors: Record<string, string> = {
    colorScheme: mode,
    '--play-canvas': canvas,
    '--play-background': theme.background.hex(),
    '--play-surface': surface.hex(),
    '--play-input': input.hex(),
    '--play-text': theme.text.hex(),
    '--play-muted': muted.hex(),
    '--play-border': theme.border.hex(),
    '--play-primary': theme.primaryBase.hex(),
    '--play-on-primary': theme.onPrimary.hex(),
    '--play-primary-hover': primary.baseHover.hex(),
    '--play-primary-active': primary.baseActive.hex(),
    '--play-primary-disabled': primary.baseDisabled.hex(),
    '--play-primary-strong': strong.hex(),
    '--play-on-primary-strong': onStrong,
    '--play-focus': primary.baseFocusRing.hex(),
  };

  for (const role of semanticRoles) {
    const tone = theme[role]!;
    colors[`--play-${role}-surface`] = tone.surface.hex();
    colors[`--play-${role}-text`] = tone.onSurface.hex();
    colors[`--play-${role}-border`] = tone.border.hex();
    colors[`--play-${role}-base`] = tone.base.hex();
    colors[`--play-${role}-on-base`] = tone.onBase.hex();
  }

  return colors as CSSProperties;
}

function sourceForTheme(system: ColorSystem, format: ToolCodeFormat, seed: string, mode: ThemeMode, tone: SurfaceTone) {
  switch (format) {
    case 'tailwind':
      return system.toTailwindCss();
    case 'shadcn':
      return system.toShadcnCss();
    case 'css':
      return system.toCSS();
    default: {
      const neutralSeed = system.config.roleSeeds.neutral;
      const roleSeeds = neutralSeed ? `\n  roleSeeds: { neutral: '${neutralSeed}' },` : '';
      const tint = previewSurfaceTint(mode, tone);
      const panelSurface = tint ? `theme.surface\n  .mix('${tint}', ${darkSurfaceMix}).hex()` : 'theme.surface.hex()';

      return `import { generateSystem } from 'colore-js';

const system = generateSystem('${seed}', {
  algorithm: '${system.config.algorithm}',
  level: '${system.config.level}',
  neutralHue: ${JSON.stringify(system.config.neutralHue)},${roleSeeds}
});
const theme = system.theme('${mode}');

// Base surface for preview cards
const panelSurface = ${panelSurface};

// Colors for the Add invite button
const buttonColors = {
  background: theme.primaryBase.hex(),
  text: theme.onPrimary.hex(),
  hover: theme.primary.baseHover.hex(),
};`;
    }
  }
}

// The same theme in code, with the options that change the output.
function usageSnippet(system: ColorSystem, seed: string) {
  const { level, neutralHue, roleSeeds } = system.config;
  const options = [
    level === 'aa' ? '' : `level: '${level}'`,
    neutralHue === 'auto' ? '' : `neutralHue: ${neutralHue}`,
    roleSeeds.neutral ? `roleSeeds: { neutral: '${roleSeeds.neutral}' }` : '',
  ].filter(Boolean);
  const args = options.length ? `'${seed}', {\n  ${options.join(',\n  ')},\n}` : `'${seed}'`;
  return `import { generateSystem } from 'colore-js';\n\nconst css = generateSystem(${args}).toShadcnCss();`;
}

export default function ThemeBuilder() {
  const { seed, draft, setDraft, setSeed, error } = useToolSeed();
  const [mode, setMode] = useState<ThemeMode>('light');
  const [level, setLevel] = useState<ContrastLevel>('aa');
  const [tone, setTone] = useState<SurfaceTone>(defaultSurfaceTone);
  const [shareStatus, setShareStatus] = useState('');
  const system = useMemo(() => generateSystem(seed, { level, ...surfaceTones[tone] }), [seed, level, tone]);
  const theme = system[mode];
  const canvas = canvasColor(theme, mode);

  useEffect(() => {
    const readSettings = () => {
      const search = new URLSearchParams(window.location.search);
      const surface = search.get('surface');
      setMode(search.get('mode') === 'dark' ? 'dark' : 'light');
      setLevel(search.get('contrast') === 'aaa' ? 'aaa' : 'aa');
      setTone(surfaceOptions.find(option => option.value === surface)?.value ?? defaultSurfaceTone);
    };
    readSettings();
    window.addEventListener('popstate', readSettings);
    return () => window.removeEventListener('popstate', readSettings);
  }, []);

  useEffect(() => {
    if (!shareStatus) return;
    const timer = window.setTimeout(() => setShareStatus(''), 2200);
    return () => window.clearTimeout(timer);
  }, [shareStatus]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareStatus('Link copied');
    } catch {
      setShareStatus('Copy the URL from your address bar.');
    }
  }

  function changeMode(next: ThemeMode) {
    setMode(next);
    updateToolQuery('mode', next === 'dark' ? 'dark' : null);
  }

  function changeLevel(next: ContrastLevel) {
    setLevel(next);
    updateToolQuery('contrast', next === 'aaa' ? 'aaa' : null);
  }

  function changeTone(next: SurfaceTone) {
    setTone(next);
    updateToolQuery('surface', next === defaultSurfaceTone ? null : next);
  }

  return (
    <main id="main-content" className={styles.builder}>
      <header className={`site-container ${styles.heading}`}>
        <div>
          <h1>Theme generator for shadcn/ui and Tailwind CSS v4</h1>
          <p>Pick a brand color and preview its light and dark theme on 18 UI examples.</p>
        </div>
        <div className={styles.headingActions}>
          <button className={toolCodeStyles.secondaryButton} type="button" onClick={copyLink}><Link2 size={15} aria-hidden="true" /> Share</button>
          <ToolCodeView formats={formatLabels} getSource={format => sourceForTheme(system, format, seed, mode, tone)} apiLink={{ href: '/docs/api/system/generate-system', label: 'generateSystem API' }} />
          <span className={styles.shareStatus} role="status">{shareStatus}</span>
        </div>
      </header>
      <div className={styles.toolbarRail}>
        <div className={`site-container ${styles.toolbar}`} role="group" aria-label="Playground controls">
          <ToolSeedControl draft={draft} seed={seed} error={error} onDraft={setDraft} onSeed={setSeed} />
          <div className={styles.toolbarSettings}>
            <div>
              <span className={styles.label} id="preview-mode">Preview mode</span>
              <div className={styles.choices} role="group" aria-labelledby="preview-mode">
                <button type="button" aria-pressed={mode === 'light'} onClick={() => changeMode('light')}><Sun size={15} aria-hidden="true" />Light</button>
                <button type="button" aria-pressed={mode === 'dark'} onClick={() => changeMode('dark')}><Moon size={15} aria-hidden="true" />Dark</button>
              </div>
            </div>
            <div>
              <span className={styles.label} id="surface-tone">Surface tone</span>
              <div className={styles.choices} role="group" aria-labelledby="surface-tone">
                {surfaceOptions.map(({ value, label }) => (
                  <button type="button" key={value} aria-pressed={tone === value} onClick={() => changeTone(value)}>{label}</button>
                ))}
              </div>
            </div>
            <div>
              <span className={styles.label} id="text-contrast">Text contrast</span>
              <div className={styles.choices} role="group" aria-labelledby="text-contrast">
                <button type="button" aria-label="WCAG AA" aria-pressed={level === 'aa'} onClick={() => changeLevel('aa')}>AA</button>
                <button type="button" aria-label="WCAG AAA" aria-pressed={level === 'aaa'} onClick={() => changeLevel('aaa')}>AAA</button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.gallery} data-theme-mode={mode} data-seed={seed} style={sceneColors(theme, mode, canvas, tone, level)}>
        <div className={`site-container ${styles.bento}`}>
          <div className={`${styles.band} ${styles.overview}`}>
            <TrafficSourcesScene seed={seed} background={canvas} />
            <NotificationPreferences />
          </div>
          <div className={`${styles.band} ${styles.spotlightBand}`}>
            <CommandSearch />
            <ReleaseSpotlight />
          </div>
          <div className={`${styles.band} ${styles.widePair}`}>
            <DeploymentHistory />
            <TeamPermissions />
          </div>
          <div className={styles.band}>
            <IncidentAlert />
            <InviteTeammates />
          </div>
          <div className={`${styles.band} ${styles.widePair} ${styles.campaignBand}`}>
            <CampaignPerformance />
            <SatisfactionScene />
            <BillingCadence />
          </div>
          <div className={`${styles.band} ${styles.utilities}`}>
            <Inbox />
            <FileReview />
            <UsageLimits />
          </div>
          <div className={`${styles.band} ${styles.widePair}`}>
            <CommentComposer />
            <IntegrationConnection />
          </div>
          <div className={styles.band}>
            <PublishingChecklistScene />
            <ViewDensityScene />
          </div>
        </div>
      </div>
      <ToolUsage
        id="playground-usage"
        heading="Use this theme in your app"
        snippets={[
          { label: 'Install', code: 'npm install colore-js' },
          { label: 'Generate the same theme in code', code: usageSnippet(system, seed) },
          { label: 'Or apply the brand color to an existing globals.css', code: `npx colore-js theme "${seed}" --apply app/globals.css${level === 'aaa' ? ' --level aaa' : ''} --write` },
        ]}
        output={{ label: `shadcn/ui CSS for ${seed}`, code: system.toShadcnCss() }}
        links={[
          { href: '/docs/guides/shadcn-theme-from-one-color', label: 'shadcn/ui theme guide' },
          { href: '/docs/guides/tailwind-v4-colors', label: 'Tailwind CSS v4 colors guide' },
          { href: '/docs/guides/dark-mode-colors', label: 'Dark mode colors guide' },
          { href: '/docs/api/system/generate-system', label: 'generateSystem reference' },
        ]}
      >
        <p>
          Colore builds the light and dark theme from your color with{' '}
          <Link href="/docs/api/system/generate-system">generateSystem</Link>. Every text color is paired with a
          background it passes contrast on, in both modes, at the level you pick above. Copy the shadcn/ui variables
          below into globals.css, or use View code for Tailwind CSS v4, plain CSS variables or JavaScript.
        </p>
        <p>
          If your project already has a globals.css, the Colore CLI applies a theme from the same brand color to it,
          updating the color tokens it recognizes in their existing format. The CLI uses Colore&apos;s default
          brand-tinted surfaces, not the Surface tone picked here. The code snippet generates the same theme with the
          options you picked above, so you can regenerate it whenever the brand changes.
        </p>
      </ToolUsage>
    </main>
  );
}
