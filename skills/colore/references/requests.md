# Recipes by request

`colore` means `npx -y colore-js@2`. `<file>` is `themeFile` from `colore inspect --json`.
Every edit command is a dry run until you add `--write`; add `--preview colore-preview.html` to
show the before/after.

## Use a brand color

"Our brand is #0f766e", "use this color across the app": change the brand and keep the rest.

    colore theme "#0f766e" --apply <file> --only brand --write

This sets the primary, ring and sidebar primary in light and dark, with readable foregrounds.
Then move brand-hue classes in components (`bg-indigo-600`) onto `bg-primary`.

## Rebrand

"Rebrand", "new identity", "match our logo": a new brand plus surfaces, text and charts built
around it.

    colore theme "#0f766e" --apply <file> --add --preview colore-preview.html
    colore theme "#0f766e" --apply <file> --add --write

`--add` also adds what a complete theme needs and the file lacks: a dark block, chart-1…5,
destructive (and their `@theme inline` aliases in shadcn/ui v4). Then move hard-coded component
colors onto tokens (SKILL.md step 5).

The CLI accepts hex, any CSS color syntax and CSS color keywords such as `navy`. Descriptions
such as "forest green" or "our navy" are for you to turn into one hex first. If the user is unsure, propose one (taste.md, "Choosing a brand color").

## From a logo, screenshot or image

    colore extract public/logo.svg

Use `suggestion` (the most likely brand color: frequent and saturated). Show the user the top
two `brand` entries when they are close in share. Only SVG and PNG are read; convert other
formats first (`sips -s format png in.jpg --out in.png` on macOS, `magick in.webp in.png`).
A screenshot of a whole website gives many colors; prefer the button or logo color over large
background areas.

## Add dark mode

    colore theme --apply <file> --add --preview colore-preview.html

Without a brand argument the file's own brand is kept and existing colors are not rewritten;
only the missing `.dark` block is added. Then make sure dark mode actually turns on. A `.dark`
block or `@custom-variant dark` only defines the colors; something must apply the class. Keep
the `.dark` block where it is: moving it into a `@media` query stops the class from working.

- `next-themes` or another theme provider in the app: nothing to add.
- Nothing applies `.dark`: follow the system setting and still allow the class, e.g. a small
  script that adds `.dark` to `<html>` when `matchMedia('(prefers-color-scheme: dark)')`
  matches, or ask the user whether they want a toggle.

Then remove `dark:` color classes from components.

## Add chart colors / status colors

    colore theme --apply <file> --add --only charts
    colore theme --apply <file> --add --only status

Charts are distinct from each other, readable on the background in each mode, and stay
distinguishable for red-green color blindness. Status adds the missing success and warning
(with foregrounds) and leaves an existing destructive as it is. Keep each status meaning: a
negative number stays red (`text-destructive`), not warning amber. Then use `var(--chart-N)` / `bg-success` etc.
in components.

## Readability and contrast

    colore fix <file>            # shows what would change
    colore fix <file> --write

Fixes move each failing text color the smallest amount that passes, keeping its hue. For a
stricter target add `--level aaa`, or `--algorithm apca`. For a single pair in a component:
`colore check "<fg>" "<bg>"` prints the nearest passing color.

## One exact token

    colore set <file> primary=#0f766e
    colore set <file> primary=#0f766e --modes light

Use when the user names a value or a token. Contrast partners (primary-foreground) are repaired
automatically.

## Feel and nudges

    colore adjust <file> --groups surfaces --hue 70 --chroma 0.01
    colore adjust <file> --tokens primary --modes light --lightness -0.04

Values: a number sets (`0.01`), `+`/`-` adds (`+0.03`, `-15`), `x` scales (`x0.8`). Lightness is
0–1, chroma about 0–0.37, hue in degrees. Grays have no hue: give them chroma when tinting.
Recipes per feeling are in taste.md.

## Hard-coded colors in components

From `inspect`: `hardcoded.samples` lists file, line, the class or literal and a suggested token.
Common mappings in shadcn/ui and Tailwind apps:

| Hard-coded | Token |
| --- | --- |
| `bg-white`, `bg-gray-50` | `bg-background` (page) or `bg-card` (cards) |
| `bg-gray-100/200` | `bg-muted` or `bg-secondary` |
| `text-gray-900`, `text-black` | `text-foreground` |
| `text-gray-400/500/600` | `text-muted-foreground` |
| `border-gray-200` | `border-border` |
| brand-hue classes (`bg-blue-600` in a blue app) | `bg-primary`, `text-primary-foreground` |
| `text-red-600`, `bg-red-500` | `text-destructive`, `bg-destructive` |
| `text-green-600` / `text-amber-600` | `text-success` / `text-warning` (add them first) |
| `dark:bg-gray-900` etc. | delete: the theme switches modes |
| chart literals `"#8884d8"` | `"var(--chart-1)"` … `"var(--chart-5)"` |

## Theme stricter or different contrast standard

All commands take `--level aa|aaa` and `--algorithm wcag2|apca`. Use the same options for every
command in one task.
