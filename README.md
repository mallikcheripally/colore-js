<div align="center">
  <a href="https://colorejs.dev/">
    <picture>
      <source srcset="https://raw.githubusercontent.com/mallikcheripally/colore-js/main/assets/images/github-poster-dark-theme.png" media="(prefers-color-scheme: dark)">
      <img src="https://raw.githubusercontent.com/mallikcheripally/colore-js/main/assets/images/github-poster.png" alt="Colore">
    </picture>
  </a>

  <h3>The color library that's right by default.</h3>

  <a href="https://www.npmjs.com/package/colore-js"><img alt="npm version" src="https://img.shields.io/npm/v/colore-js.svg"></a>
  <a href="https://github.com/mallikcheripally/colore-js/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/mallikcheripally/colore-js/ci.yml?branch=main&label=Build"></a>
  <a href="https://codecov.io/gh/mallikcheripally/colore-js"><img alt="coverage" src="https://codecov.io/gh/mallikcheripally/colore-js/branch/main/graph/badge.svg"></a>
  <a href="https://www.npmjs.com/package/colore-js?activeTab=dependencies"><img alt="zero dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen.svg?label=Dependencies"></a>
  <a href="https://github.com/mallikcheripally/colore-js/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/npm/l/colore-js.svg?label=License"></a>

  <p>
    <a href="https://colorejs.dev/docs/getting-started">Documentation</a> ·
    <a href="https://colorejs.dev/playground">Playground</a> ·
    <a href="https://colorejs.dev/docs/api/overview">API</a> ·
    <a href="https://colorejs.dev/docs/release/v2-release-notes">What's new in 2.0</a>
  </p>
</div>

Colore is a zero-dependency TypeScript color library. Convert and mix colors in OKLCH, generate on-brand palettes and themes, and keep every text color readable, automatically.

## Features

- OKLCH color math: convert, mix, lighten, darken
- WCAG 2 and APCA contrast checks, with automatic fixes
- Light and dark themes from one brand color
- Exports for shadcn/ui, Tailwind CSS v4, CSS variables and design tokens
- Rebrand, recolor or add dark mode to an existing theme file
- Agent skill for Claude Code, Cursor and Codex
- Every CSS Color 4 format, including Display P3 and `color-mix()`
- CLI for contrast checks in CI
- Zero dependencies, fully typed, ESM and CommonJS

## Install

```bash
npm install colore-js
```

```bash
yarn add colore-js
```

```ts
import { colore, ensureContrast, generateSystem } from 'colore-js';

colore('#2563eb').lighten(8).hex();               // '#306ff8'
ensureContrast('#9ca3af', '#ffffff').color.hex(); // '#717782', now 4.5:1 on white
generateSystem('#0f766e').toShadcnCss();          // a light and dark shadcn/ui theme
```

Works in Node.js 20+ and every modern browser.

## Use it with your coding agent

```bash
npx colore-js init
```

Then ask your agent in plain words: "use our logo color", "add dark mode", "the gray text is hard to read". Colore computes every color and checks contrast in light and dark, so the agent stops guessing hex codes. [How it works](https://colorejs.dev/docs/agents)

## Convert and adjust

```ts
import { Color, colore } from 'colore-js';

const blue = colore('#2563eb');

blue.oklch();             // 'oklch(0.54615 0.21521 262.88)'
blue.lighten(8).hex();    // '#306ff8'
blue.desaturate(20).hex(); // '#3769d3'
blue.contrastAPCA('#fff'); // ≈ 74.9 Lc

new Color('#2563eb').darken(8).hex(); // '#1855dc'
```

The `Color` constructor gives you the same methods as `colore()`.

Wide-gamut colors are never clipped by accident:

```ts
colore('oklch(0.7 0.35 20)').css(); // 'oklch(0.70000 0.35000 20.00)'
```

Or import single functions to keep bundles small:

```ts
import { lighten, contrastRatio } from 'colore-js/fn';

lighten('#2563eb', 8);              // '#306ff8'
contrastRatio('#111827', '#ffffff'); // ≈ 17.74
```

## Keep text readable

```ts
import { colore, ensureContrast } from 'colore-js';

colore('#9ca3af').contrastRatio('#ffffff'); // ≈ 2.54, fails WCAG AA

const { color } = ensureContrast('#9ca3af', '#ffffff');
color.hex(); // '#717782', the nearest gray that passes
```

Check a whole stylesheet with `auditCssVariables(css)`, or in CI:

```bash
npx colore-js audit app/globals.css   # exits 1 if any text and background pair fails
```

## Generate a theme

```ts
import { generateSystem } from 'colore-js';

const theme = generateSystem('#0f766e');

theme.toShadcnCss();   // globals.css for shadcn/ui
theme.toTailwindCss(); // an @theme block for Tailwind CSS v4
theme.toCSS();         // plain CSS variables
theme.toDTCG();        // design tokens
```

Your brand color stays exact. [Try it in the playground](https://colorejs.dev/playground).

## Edit an existing theme

```ts
import { applyThemeToCss, adjustCssVariables, generateSystem } from 'colore-js';

// New brand color, plus a dark mode if the file has none
const rebranded = applyThemeToCss(css, generateSystem('#0f766e'), { add: true });

// Warmer background and card colors
const warmer = adjustCssVariables(rebranded.css, { groups: ['surfaces'], hue: 70, chroma: 0.008 });
```

## Command line

Run with `npx colore-js <command>`. Edits are previews until you add `--write`.

| Command | What it does |
| --- | --- |
| `inspect` | Reports a project's theme, brand, contrast issues and hard-coded colors. |
| `theme <brand>` | Prints a full light and dark theme. |
| `theme <brand> --apply <file>` | Rebrands an existing theme file. |
| `adjust <file>` | Makes tokens lighter, darker, warmer or calmer. |
| `set <file> primary=#0f766e` | Sets exact token values. |
| `extract <logo>` | Gets brand colors from an SVG or PNG. |
| `preview <file>` | Shows the theme on sample UI in light and dark. |
| `check <fg> <bg>` | Checks one pair and suggests a passing color. |
| `audit <file>` / `fix <file>` | Checks or repairs a whole stylesheet. |

## Documentation

Guides and the full API are at [colorejs.dev](https://colorejs.dev). AI tools can read [`llms.txt`](https://colorejs.dev/llms.txt).

Upgrading from 1.x? See the [2.0 release notes](https://colorejs.dev/docs/release/v2-release-notes).

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](https://github.com/mallikcheripally/colore-js/blob/main/CONTRIBUTING.md).

## License

[MIT](https://github.com/mallikcheripally/colore-js/blob/main/LICENSE) © [Mallik Cheripally](https://mallikcheripally.com)
