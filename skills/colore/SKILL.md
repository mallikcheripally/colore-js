---
name: colore
description: Change, create, fix or review the colors of a web app with exact, checked results. Use for any request about a UI's colors - brand or rebrand, palette, theme, dark or light mode, "use our logo colors", readability or contrast, chart colors, success/warning/error colors, or how the colors feel ("more premium", "warmer", "calmer", "less generic", "doesn't look like every AI app"). Works with shadcn/ui, Tailwind CSS and plain CSS variable themes. Uses the colore-js CLI to compute every value and to verify contrast in light and dark, instead of guessing hex codes.
---

# Colore: color changes that are exact and checked

You can't see rendered pixels reliably and you can't measure contrast by eye. Colore can. Let it
compute every color and prove the result; you decide what the user wants and keep the change
scoped to that.

Run commands as `npx -y colore-js@2 <command>` (written `colore <command>` below). Add `--json`
when you need to read the output. `colore --help` lists everything.

## The loop

1. **Look first.** `colore inspect --json` from the project root. It returns the theme file,
   its kind (shadcn / tailwind / css-variables) and format, light/dark coverage, the brand
   color and whether it is still a default (`look: neutral` = untouched shadcn,
   `common-default` = the indigo/violet most AI apps ship), missing pieces, failing contrast
   pairs, and hard-coded colors in components that bypass the theme. Read `hints`.

2. **Choose the smallest change that does what was asked.** A tweak is not a rebrand, and a
   request about one component ("make the delete button less aggressive") is a change to that
   component's classes using the existing tokens, not to the shared token every other component
   uses. Keep what it means: a quieter delete button is still red, as red text or a red outline
   instead of a solid fill. Use the table below; [references/requests.md](references/requests.md) has the recipe for each
   kind of request, and [references/taste.md](references/taste.md) turns feelings ("premium",
   "warmer", "calmer") into exact moves.

   | Request | Command |
   | --- | --- |
   | "Use this color" / "our brand is #…" (keep the rest of the look) | `colore theme "<brand>" --apply <file> --only brand` |
   | Rebrand, new identity, match a logo | `colore theme "<brand>" --apply <file> --add` |
   | Logo or screenshot | `colore extract <logo.svg/png>` → brand from `suggestion`, then the row above |
   | Add dark mode / chart colors / success+warning | `colore theme --apply <file> --add` (with `--only status` for status colors) |
   | Text hard to read, contrast complaints, "make it accessible" | `colore fix <file>` |
   | One exact value ("primary should be #0f766e") | `colore set <file> primary=#0f766e` |
   | Feel and nudges ("warmer", "softer", "buttons a bit darker") | `colore adjust <file> --groups ... --hue/--chroma/--lightness ...` |

   Groups for `--only` and `adjust`: `surfaces`, `text`, `brand`, `accent`, `borders`,
   `status`, `charts`. Use `--modes light` or `--modes dark` to touch one mode.

3. **Show big changes before writing them.** For a rebrand, a new dark mode or a change of
   feel, run the command with `--preview colore-preview.html` (no `--write`): it writes a
   before/after page of real UI in light and dark. Open it in a browser if you have one, or give
   the user the path, and say in one sentence what changes. Small, clearly asked-for fixes can
   go straight to `--write`.

4. **Write.** Re-run the same command with `--write`. Edits keep the file's variable names and
   value format and touch nothing else. They repair any contrast they break. Pairs that already
   failed before your edit are listed as "already failed" and left alone; mention them to the
   user and offer `colore fix`, but don't fix them inside an unrelated request.

5. **Bring the components along.** A theme change does not reach colors hard-coded in
   components. For a rebrand, a new mode, or when the user asks for consistency, replace the
   `hardcoded.samples` from `inspect` with theme tokens: use each `suggestion`
   (`text-gray-500` → `text-muted-foreground`), delete `dark:` color classes the theme now
   handles, and point chart series at `var(--chart-1)`…`var(--chart-5)`. In Tailwind v4, a
   utility such as `bg-card` only exists if `--color-card` is declared in `@theme inline`; add
   the alias when it is missing. Re-run `inspect`
   until the samples you meant to fix are gone. Don't rewrite colors that carry their own
   meaning (illustrations, third-party brand logos, a color picker).

6. **Prove it.** Finish with `colore audit <file>`. Exit 0 means every checked pair passes; on a
   scoped request, pairs that failed before you started may remain, so say so. Exit 2 means no
   pairs were recognized: name them with `--pair text:bg`. If a dev server or browser is
   available, look at the real app in light and dark too.

7. **Report in plain words.** What changed, what was kept, and the audit line, for example:
   "Rebranded to teal #0f766e in light and dark, added chart colors, moved 9 hard-coded
   colors onto the theme. All 31 color pairs pass contrast." Give the brand as the hex the user
   knows, even when the file writes it as OKLCH or HSL. Mention anything you left out on purpose
   and offer the one next step that matters.

## Rules

- **Never write a color value by hand.** Every value comes from a Colore command. A color the
  user gave you is used exactly as given.
- **Keep the brand.** The brand color the user chose stays exact in light mode; Colore picks a
  readable lighter shade for dark mode only when the brand would sink into a dark background.
- **Respect the scope.** "Make the button darker" changes one token in one mode, not the theme.
  Keep what the user didn't ask to change: status meanings (red stays error), the brand anchor,
  layout.
- **Don't fall back to the generic look.** No new indigo/violet/purple primary and no
  cream-plus-terracotta unless asked. If the app has no brand yet and the user didn't give one,
  propose one from what the product is (see taste.md) and say why in one line.
- **One recommendation, not a menu.** For taste requests, make the best change and describe the
  alternative in a sentence. Render a second preview only when the request truly allows two
  very different directions.
- **If something can't pass,** say which pair, its score and the nearest option Colore found;
  don't hide a failing audit.

## When there is no theme file

`inspect` reports `themeFile: undefined`. Create one with `colore theme "<brand>" -o <path>`
(`--format shadcn` for shadcn/ui `globals.css`, `--format tailwind` for a Tailwind v4 `@theme`,
`--format css` for plain variables), wire it into the app's main stylesheet, and continue
from step 4.
