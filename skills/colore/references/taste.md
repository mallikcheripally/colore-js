# Turning feelings into exact moves

People describe color by feel. These recipes are starting points; adjust the amounts to how
strong the request was ("a bit" = half, "much" = double). Preview, then write. Every recipe keeps
contrast because the commands repair what they break.

**A fixed brand stays fixed.** If the brand color came from the user, a logo or an existing
brand guide, change the space around it (surfaces, borders, accent, text), not the brand.
Steps marked *(brand not fixed)* only apply when Colore or you picked the brand.

`colore` = `npx -y colore-js@2`, `F` = the theme file.

## Warmer / cooler

- Warmer: `colore adjust F --groups surfaces,borders --hue 70 --chroma 0.008`
  (paper, linen). Stronger: chroma 0.014. Keep the brand.
- Cooler: `colore adjust F --groups surfaces,borders --hue 250 --chroma 0.008` (slate, mist).
- Toward the brand (cohesive, "tinted" neutrals): use the brand's hue from `inspect`
  (`theme.brand.oklch.h`) with chroma 0.006–0.01.

## Premium, refined, expensive, serious

- Quiet surfaces: `colore adjust F --groups surfaces --chroma 0.004`, or a faint warm paper:
  `--groups surfaces --hue 75 --chroma 0.006`.
- Softer borders in light mode: `colore adjust F --groups borders --modes light --lightness +0.02`.
- A restrained accent: `colore adjust F --groups accent --chroma x0.6`.
- Calmer charts, so the data doesn't shout: `colore adjust F --groups charts --chroma x0.75`.
- Dark mode deep but not black: `--groups surfaces --modes dark --lightness +0.02` if the
  background is below 0.16.
- *(brand not fixed)* Calm and deepen the brand: `--groups brand --chroma x0.8`, then
  `--groups brand --modes light --lightness -0.04`.

## Playful, vibrant, energetic, bold

- Accent tinted with the brand: `colore adjust F --groups accent --hue <brand hue> --chroma 0.05`.
- Surfaces with a hint of the brand: `--groups surfaces --hue <brand hue> --chroma 0.01`.
- Charts are already vivid; leave them.
- *(brand not fixed)* `colore adjust F --groups brand --chroma x1.25`.

## Calm, soft, friendly, gentle

- Surfaces with a hint of the brand hue: `--groups surfaces --hue <brand hue> --chroma 0.006`.
- Softer accent: `--groups accent --chroma x0.7`.
- *(brand not fixed)* `colore adjust F --groups brand --chroma x0.75`.

## Higher contrast, crisper, "everything looks washed out"

- `colore fix F --level aaa` for text.
- Borders more visible: `colore adjust F --groups borders --modes light --lightness -0.06` and
  `--modes dark --lightness +0.06`.

## Dark mode feels harsh / muddy / too dark

- Harsh (too much contrast, pure black): `--groups surfaces --modes dark --lightness +0.03`,
  then `--groups text --modes dark --lightness -0.03`.
- Muddy (surfaces too close together): lift cards and popovers only:
  `--tokens card,popover --modes dark --lightness +0.03`.
- Brand button disappears in dark: `colore theme --apply F --only brand --modes dark` restores
  Colore's readable dark shade of the brand.

## "Looks like every AI app" / generic / default

The common defaults are: an untouched neutral shadcn primary (`look: neutral`), an
indigo/violet/purple primary (`look: common-default`), purple-to-blue gradients, and the newer
cream background with terracotta accents. To break out:

1. Give the app a real brand color (below) and rebrand with `colore theme "<brand>" --apply F --add`.
2. Tint the neutrals toward the brand hue (chroma 0.006–0.01) so surfaces feel designed.
3. Move hard-coded palette classes (especially `indigo-*`, `violet-*`, `purple-*`) onto tokens.
4. Replace decorative purple-blue gradients with the brand and one neighbor from its palette.

## Choosing a brand color when there is none

Ask at most one question ("What should it feel like?") only if nothing in the project tells
you. Otherwise pick from the product itself and state the reason:

| Product feels | Hue family (OKLCH h) | Example |
| --- | --- | --- |
| Finance, trust, enterprise | deep teal, ink blue (190–250), low-mid chroma | `#0f766e`, `#1e3a5f` |
| Health, calm, wellbeing | sage, soft teal (150–190), low chroma | `#3f7d6b` |
| Creative, media, culture | warm red, coral, magenta (0–40, 330–360) | `#c2410c`, `#be185d` |
| Food, hospitality | tomato, saffron, olive (30–110) | `#b45309` |
| Developer tools, infra | graphite plus one sharp accent (any hue, high chroma) | `#0ea5e9` on near-neutral |
| Luxury, editorial | burgundy, forest, near-black with low chroma | `#78324e`, `#1f3d2b` |

Avoid indigo/violet (h 255–310) unless the user asks for it.
