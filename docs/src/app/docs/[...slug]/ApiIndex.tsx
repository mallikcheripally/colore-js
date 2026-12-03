import { ChevronDown } from 'lucide-react';
import Link from 'next/link';

import styles from './ApiIndex.module.css';

type ApiPage = [label: string, route: string];

type ApiSection = {
  id: string;
  title: string;
  description: string;
  pages: ApiPage[];
};

const apiPath = '/docs/api/';

const sections: ApiSection[] = [
  {
    id: 'color-class',
    title: 'Color class',
    description: 'Constructor, static factories, and output and utility methods.',
    pages: [
      ['Constructor & inputs', 'color-class/constructor-and-inputs'],
      ['Static factories', 'color-class/static-factory-methods'],
      ['String output', 'color-class/string-output-methods'],
      ['Object output', 'color-class/object-output-methods'],
      ['Utilities', 'color-class/utility-methods'],
    ],
  },
  {
    id: 'parsing',
    title: 'Parsing',
    description: 'Parse any CSS color, detect its format, resolve color-mix().',
    pages: [
      ['parse', 'parsing/parse'],
      ['parseToSpace', 'parsing/parse-to-space'],
      ['detectFormat', 'parsing/detect-format'],
      ['fromCssMix', 'parsing/from-css-mix'],
    ],
  },
  {
    id: 'validation',
    title: 'Validation',
    description: 'Check a string before converting it.',
    pages: [
      ['isValidColor', 'validation/is-valid-color'],
    ],
  },
  {
    id: 'output',
    title: 'Output',
    description: 'Serialize for CSS and apps.',
    pages: [
      ['toHex', 'operations/output/to-hex'],
      ['toRgb', 'operations/output/to-rgb'],
      ['toHsl', 'operations/output/to-hsl'],
      ['toOklab', 'operations/output/to-oklab'],
      ['toOklch', 'operations/output/to-oklch'],
      ['toCss', 'operations/output/to-css'],
      ['mixToCss', 'operations/output/mix-to-css'],
    ],
  },
  {
    id: 'manipulation',
    title: 'Manipulation',
    description: 'Perceptual edits in OKLCH.',
    pages: [
      ['lighten', 'operations/manipulation/lighten'],
      ['darken', 'operations/manipulation/darken'],
      ['saturate', 'operations/manipulation/saturate'],
      ['desaturate', 'operations/manipulation/desaturate'],
      ['adjustHue', 'operations/manipulation/adjust-hue'],
      ['grayscale', 'operations/manipulation/grayscale'],
      ['invert', 'operations/manipulation/invert'],
      ['setAlpha', 'operations/manipulation/set-alpha'],
      ['setOklch', 'operations/manipulation/set-oklch'],
      ['mix', 'operations/manipulation/mix'],
    ],
  },
  {
    id: 'harmony',
    title: 'Harmony',
    description: 'Complement and triadic schemes in the input’s gamut.',
    pages: [
      ['complement', 'operations/manipulation/complement'],
      ['triadic', 'operations/harmony/triadic'],
    ],
  },
  {
    id: 'accessibility',
    title: 'Accessibility',
    description: 'WCAG 2 and APCA contrast, repair, and audits.',
    pages: [
      ['contrastRatio', 'operations/accessibility/contrast-ratio-wcag'],
      ['contrastAPCA', 'operations/accessibility/contrast-apca'],
      ['luminance', 'operations/accessibility/luminance'],
      ['isReadable', 'operations/accessibility/is-readable'],
      ['bestTextColor', 'operations/accessibility/best-text-color'],
      ['ensureContrast', 'intelligence/ensure-contrast'],
      ['simulate', 'operations/scales-and-palette/simulate-color-blindness'],
      ['audit', 'audit'],
    ],
  },
  {
    id: 'distance',
    title: 'Distance',
    description: 'Perceptual distance and nearest matches.',
    pages: [
      ['deltaE', 'operations/distance/delta-e'],
      ['deltaEOK', 'operations/distance/delta-e-ok'],
      ['nearest', 'operations/distance/nearest'],
      ['nearestNamed', 'operations/distance/nearest-named'],
    ],
  },
  {
    id: 'scales-and-palettes',
    title: 'Scales & palettes',
    description: 'Gradients, shade ramps, and chart colors.',
    pages: [
      ['scale', 'operations/scales-and-palette/scale'],
      ['interpolate', 'operations/scales-and-palette/interpolate'],
      ['palette', 'operations/scales-and-palette/palette'],
      ['categoricalColors', 'operations/scales-and-palette/categorical-colors'],
    ],
  },
  {
    id: 'design-system',
    title: 'Design system',
    description: 'Light and dark systems, theme files, and component states.',
    pages: [
      ['generateSystem', 'system/generate-system'],
      ['inspectCssTheme', 'system/inspect-css-theme'],
      ['applyThemeToCss', 'system/apply-theme-to-css'],
      ['adjustCssVariables', 'system/adjust-css-variables'],
      ['toTailwindCss', 'system/system-to-tailwind-css'],
      ['generateStates', 'system/states'],
    ],
  },
  {
    id: 'reference',
    title: 'Reference',
    description: 'Every export and type.',
    pages: [
      ['Entry points & exports', 'reference/entry-points-and-exports'],
      ['Types', 'reference/types'],
    ],
  },
];

export default function ApiIndex() {
  return (
    <div className={styles.catalog}>
      <details className={styles.jump}>
        <summary>Jump to a category <ChevronDown size={14} aria-hidden="true" /></summary>
        <nav className={styles.jumpLinks} aria-label="API categories">
          {sections.map(({ id, title }) => <a key={id} href={`#${id}`}>{title}</a>)}
        </nav>
      </details>
      <ul className={styles.index} role="list">
        {sections.map(({ id, title, description, pages }) => (
          <li className={styles.section} key={id}>
            <h3 className={styles.title} id={id} tabIndex={-1}>{title}</h3>
            <p className={styles.description}>{description}</p>
            <div className={styles.pages}>
              {pages.map(([label, route]) => (
                <Link className={styles.functionLink} href={`${apiPath}${route}`} key={route}>
                  <code>{label}</code>
                </Link>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
