# Colore JS

> colore-js is a TypeScript color library and CLI: CSS Color 4 parsing, OKLCH-based manipulation, WCAG 2 and APCA contrast with minimal-change repair, CSS Color 4 gamut mapping, and accessible light/dark design systems exported as shadcn/ui, Tailwind v4, CSS variables or DTCG tokens.

Package `colore-js` on npm. {{install}} Legacy 1.x docs live under https://colorejs.dev/docs/1.4.4/introduction. Not the Color.js library (`colorjs.io`).

Entry points:

- `colore-js`: the fluent `Color` class (`colore(input)` or `new Color(input)`), parsing, validation, `generateSystem`, `audit`, `auditCssVariables`, `fixCssVariables`, `ensureContrast`.
- `colore-js/fn`: tree-shakable standalone functions (`lighten`, `mix`, `contrastRatio`, `palette`, `categoricalColors`, …).
- `npx colore-js inspect|theme|adjust|set|extract|preview|check|audit|fix|init`: CLI for reading a project's theme, rebranding and adjusting it in place, checking, auditing and fixing contrast, and installing the Colore agent skill (`init`). Every command takes `--json`; edits are dry runs until `--write`.

Conventions that differ from other color libraries:

- `/fn` functions that return a color return a CSS string: hex when the color fits sRGB, otherwise `color(display-p3 …)` or `oklch(…)`. `toHex` clips explicitly.
- `contrastRatio` returns a number (WCAG 2 ratio, 1–21) and `contrastAPCA` returns the Lc magnitude (0–108).
- `isReadable`, `ensureContrast` and `generateStates` take the same target options: `algorithm: 'wcag2' | 'apca'`, `level: 'aa' | 'aaa'`, `intent: 'text' | 'largeText' | 'ui' | 'focus' | 'decorative'`, or an explicit `target`. `generateSystem`, `audit`, `auditCssVariables` and `fixCssVariables` take `algorithm` and `level`, and `categoricalColors` takes `algorithm`, `level` and `target`. `contrastRatio`, `contrastAPCA` and `bestTextColor` take no options: `bestTextColor` picks by APCA from an optional list of candidates.
- Percent amounts are 0–100 (`lighten(c, 10)` is 10%). Ratios (`mix`, `interpolate`) are 0–1.
- Untagged `{ r, g, b }` objects are 0–255. `{ space: 'srgb', r, g, b }` is 0–1, like CSS `color(srgb …)` and Figma. Object outputs use `alpha`.
- Unknown options and out-of-range inputs throw a `ColorError` that names the fix instead of returning a guessed color.
- `generateSystem(brand)` keeps the brand color as the primary when it passes contrast (`preserveSeed` defaults to true).
