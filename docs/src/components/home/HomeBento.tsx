import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import { Check } from 'lucide-react';

import colors from '@/data/home-bento.json';
import HomeFinalBand from './HomeFinalBand';
import styles from './HomeBento.module.css';

const { seed, scale, light, dark, chart, contrast, gamut } = colors;
const [pearl, , , blush, rose, , , , , wine, deepest] = scale;

const burgundy = {
  '--bento-pearl': pearl,
  '--bento-blush': blush,
  '--bento-rose': rose,
  '--bento-brand': seed,
  '--bento-wine': wine,
  '--bento-deep': deepest,
  '--bento-contrast-surface': contrast.surface,
  '--bento-contrast-before': contrast.before,
  '--bento-contrast-after': contrast.after,
  '--bento-gamut-srgb': gamut.srgb,
  '--bento-gamut-p3': gamut.p3,
  '--campaign-art-light': blush,
  '--campaign-art-highlight': pearl,
  '--campaign-art-ink': wine,
  '--campaign-art-deep': deepest,
  '--campaign-scene-primary': dark.primaryBase,
} as CSSProperties;

const paletteHeights = [60, 67, 75, 83, 90, 96, 100, 92, 84, 75, 67];

function PaletteVisual() {
  return (
    <div className={styles.ramp} aria-hidden="true">
      {scale.map((shade, index) => (
        <span
          key={shade}
          className={styles.rampSwatch}
          data-brand={shade.toLowerCase() === seed.toLowerCase() || undefined}
          style={{
            '--swatch': shade,
            '--height': `${paletteHeights[index]}%`,
          } as CSSProperties}
        />
      ))}
    </div>
  );
}

function ThemeVisual() {
  return (
    <div className={styles.themeScene} aria-hidden="true">
      {([['Light', light], ['Dark', dark]] as const).map(([label, theme]) => (
        <div
          key={label}
          className={styles.themeMode}
          style={{
            '--preview-bg': theme.background,
            '--preview-surface': theme.surface,
            '--preview-text': theme.text,
            '--preview-muted': theme.textSubtle,
            '--preview-edge': theme.border,
            '--preview-action': theme.primaryBase,
            '--preview-on-action': theme.onPrimary,
          } as CSSProperties}
        >
          <span className={styles.themeModeLabel}>{label}</span>
          <div className={styles.themePanel}>
            <strong>Afterglow</strong>
            <p>Autumn collection<br />Made for what’s next.</p>
            <span className={styles.themeAction}>View collection</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ContrastVisual() {
  return (
    <div className={styles.contrastScene} aria-hidden="true">
      <div className={styles.contrastRow} data-state="before">
        <span className={styles.visualLabel}>Before</span>
        <strong>Make your mark.</strong>
      </div>
      <div className={styles.contrastRow} data-state="after">
        <span className={styles.visualLabel}>After</span>
        <strong>Make your mark.</strong>
        <span className={styles.contrastMark}><Check size={14} strokeWidth={2.25} /></span>
      </div>
    </div>
  );
}

const chartTraces = [
  { end: 65, path: 'M0 88 C36 90 48 78 83 80 S130 88 163 73 S209 69 244 72 S306 57 348 65' },
  { end: 12, path: 'M0 55 C33 57 58 58 90 44 S133 34 165 41 S205 48 238 30 S296 25 348 12' },
  { end: 40, path: 'M0 70 C32 66 56 75 85 65 S131 49 162 54 S221 60 250 53 S309 31 348 40' },
  { end: 28, path: 'M0 63 C30 64 45 48 74 49 S117 56 144 51 S197 32 224 37 S285 33 348 28' },
  { end: 52, path: 'M0 81 C33 85 59 66 91 71 S135 76 165 65 S211 62 242 61 S307 47 348 52' },
];

function ChartVisual() {
  return (
    <svg className={styles.chart} viewBox="0 0 352 108" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        {chart.map((color, index) => (
          <linearGradient key={color} id={`home-bento-series-${index}`} x1="0" x2="0" y1="0" y2="1" style={{ color }}>
            <stop offset="0" stopColor="currentColor" stopOpacity=".08" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      <path className={styles.chartGrid} d="M0 14H352 M0 44H352 M0 74H352 M0 104H352" />
      {chartTraces.map(({ path }, index) => (
        <path key={path} d={`${path}H352V104H0Z`} fill={`url(#home-bento-series-${index})`} />
      ))}
      {chartTraces.map(({ path, end }, index) => (
        <g key={path} className={styles.chartSeries} style={{ '--series': chart[index] } as CSSProperties}>
          <path d={path} />
          <circle cx="348" cy={end} r="2.25" />
        </g>
      ))}
    </svg>
  );
}

const checks = ['Text contrast', 'Button states', 'All colors pass'];

function CliVisual() {
  return (
    <ul className={styles.checks} aria-hidden="true">
      {checks.map((label, index) => (
        <li key={label} data-complete={index === checks.length - 1 || undefined}>
          <span className={styles.checkDot} />
          <span>{label}</span>
          <Check size={14} strokeWidth={2} />
        </li>
      ))}
    </ul>
  );
}

const formats = ['HEX', 'RGB', 'HSL', 'LAB', 'OKLCH', 'DISPLAY P3'];

function EngineVisual() {
  return (
    <>
      <div className={styles.engineRibbon} aria-hidden="true" />
      <ul className={styles.formats} aria-hidden="true">
        {formats.map(format => <li key={format}>{format}</li>)}
      </ul>
    </>
  );
}

const cards = [
  {
    eyebrow: 'PALETTES',
    title: 'Your brand, in every shade',
    href: '/docs/guides/tailwind-v4-colors',
    copy: 'One color becomes a full 50–950 scale that stays unmistakably yours, with clean midtones and tints that stay on brand.',
    style: styles.paletteCard,
    Visual: PaletteVisual,
  },
  {
    eyebrow: 'THEMES',
    title: 'Light and dark, done in one go',
    href: '/playground',
    copy: 'Backgrounds, surfaces, text and buttons for both modes, generated together.',
    style: styles.themeCard,
    Visual: ThemeVisual,
  },
  {
    eyebrow: 'CONTRAST',
    title: "Text that's always readable",
    href: '/docs/guides/check-color-contrast',
    copy: 'Colore spots low-contrast text and fixes it automatically, without washing out your design.',
    style: styles.contrastCard,
    Visual: ContrastVisual,
  },
  {
    eyebrow: 'DATA VIZ',
    title: 'Chart series that stay distinct',
    href: '/docs/guides/chart-colors',
    copy: 'Series colors picked to stay distinct for readers with red-green color blindness, which affects about 1 in 12 men.',
    style: styles.chartCard,
    Visual: ChartVisual,
  },
  {
    eyebrow: 'CLI',
    title: 'Catch bad colors before your users do',
    href: '/docs/agents',
    copy: 'Check your whole theme and fix contrast failures in CI with one command.',
    style: styles.cliCard,
    Visual: CliVisual,
  },
  {
    eyebrow: 'COLOR ENGINE',
    title: 'Speaks every color CSS does',
    href: '/docs/guides/oklch-in-javascript',
    copy: 'Hex to OKLCH to Display P3, with perceptual math that keeps colors vibrant and on hue.',
    style: styles.engineCard,
    Visual: EngineVisual,
  },
];

export default function HomeBento({ install, actionClassName, children }: {
  install: ReactNode;
  actionClassName: string;
  // Sections shown after the feature cards and before the closing band.
  children?: ReactNode;
}) {
  return (
    <div className={`site-container ${styles.marketing}`} style={burgundy}>
      <section aria-labelledby="home-feature-heading">
        <div className={styles.sectionHeading}>
          <h2 id="home-feature-heading">Every color decision handled</h2>
          <p>
            Palettes, themes, contrast, charts and CSS output in one zero-dependency TypeScript library.
            See <Link href="/docs/comparison">how it compares with chroma.js, tinycolor2, culori and Color.js</Link>.
          </p>
        </div>
        <div className={styles.grid}>
          {cards.map(({ eyebrow, title, href, copy, style, Visual }) => (
            <article key={eyebrow} className={`${styles.card} ${style}`}>
              <div className={styles.visual}><Visual /></div>
              <div className={styles.cardCopy}>
                <p className={styles.eyebrow}>{eyebrow}</p>
                <h3><Link className={styles.cardLink} href={href}>{title}</Link></h3>
                <p className={styles.description}>{copy}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
      {children}
      <HomeFinalBand install={install} actionClassName={actionClassName} />
    </div>
  );
}
