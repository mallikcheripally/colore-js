#!/usr/bin/env node
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateTheme, checkContrast, auditCss, fixCss, inspect, applyTheme, adjust, extract, preview, setTokens, init, ToolError } from './tools.mjs';

const pkg = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8'));

const HELP = `colore-js ${pkg.version} — accessible color themes and contrast checks

Usage
  colore-js inspect [dir] [--file <theme.css>]
      What a project's colors look like: theme file, brand, modes, missing pieces,
      failing contrast and hard-coded colors that bypass the theme.

  colore-js theme <brand> [--format shadcn|shadcn-hex|shadcn-hsl|css|tailwind|json|dtcg] [-o <file>]
                          [--algorithm wcag2|apca] [--level aa|aaa] [--no-preserve-seed]
                          [--light-only|--dark-only]
      Generate a complete theme from one brand color.

  colore-js theme [brand] --apply <theme.css> [--only <groups>] [--modes light,dark] [--add] [--write]
      Rebrand an existing theme file in place, keeping its names and format.
      Without a brand, the file's own brand is kept (use with --add or --only).
      --add also adds what's missing: a dark block, chart-1..5, destructive.

  colore-js adjust <theme.css> --groups <groups> | --tokens <names>
                   [--lightness <v>] [--chroma <v>] [--hue <v>] [--modes light,dark] [--write]
      Move tokens in OKLCH. A value sets (0.02), adds (+0.03, -10) or scales (x0.8).

  colore-js set <theme.css> <token>=<color>... [--modes light,dark] [--write]
      Set tokens to exact colors, in the file's own format.

  colore-js init [dir]
      Install the Colore skill for coding agents (Claude Code, Cursor, Codex, ...).

  colore-js preview <theme.css> [-o preview.html] [--compare <old.css>]
      An HTML page showing the theme on sample UI in light and dark.

  colore-js extract <logo.svg|image.png>
      Exact brand and neutral colors from an image.

  colore-js check <foreground> <background> [--intent text|largeText|ui|focus] [--algorithm wcag2|apca]
                          [--level aa|aaa | --target <ratio or Lc>]
  colore-js audit <file.css|-> [--level aa|aaa] [--algorithm wcag2|apca] [--pair fg:bg]...
  colore-js fix   <file.css|-> [--write] [same options as audit]

  Groups: surfaces, text, brand, accent, borders, status, charts, other
  Edits (theme --apply, adjust) print the result without --write, repair any
  contrast they break unless --no-fix is given, and --preview <file.html>
  writes a before/after page.

Global options
  --json        Machine-readable output
  -h, --help    Show this help
  -v, --version Show version

Exit codes
  0  passed / nothing to fix      1  contrast issues remain      2  usage or input error, or audit found no pairs to check

Examples
  npx colore-js inspect
  npx colore-js theme "#0f766e" --apply app/globals.css --write
  npx colore-js adjust app/globals.css --groups surfaces --hue 70 --chroma 0.012 --write
  npx colore-js theme "#7c3aed" > theme.css
  npx colore-js check "#777" "#fff"
  npx colore-js audit app/globals.css
  npx colore-js fix app/globals.css --write
`;

function parseArgs(argv) {
  const positional = [];
  const flags = { pair: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') { positional.push(...argv.slice(i + 1)); break; }
    if (arg === '-h' || arg === '--help') { flags.help = true; continue; }
    if (arg === '-v' || arg === '--version') { flags.version = true; continue; }
    if (arg === '-o') { flags.output = argv[++i]; continue; }
    if (arg.startsWith('--')) {
      const [rawKey, inline] = arg.slice(2).split(/=(.*)/s);
      const key = rawKey.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      if (['json', 'write', 'lightOnly', 'darkOnly', 'noPreserveSeed', 'add', 'noFix'].includes(key)) {
        flags[key] = true;
        continue;
      }
      const value = inline ?? argv[++i];
      if (value === undefined) throw new ToolError(`--${rawKey} needs a value`);
      if (key === 'pair') flags.pair.push(value);
      else flags[key] = value;
      continue;
    }
    positional.push(arg);
  }
  return { positional, flags };
}

function readCssArg(file) {
  if (!file) throw new ToolError('Missing CSS file (use - for stdin)');
  if (file === '-') return { css: readFileSync(0, 'utf8') };
  return { path: file };
}

function printIssues(result) {
  const lines = [];
  for (const issue of result.issues ?? []) {
    const unit = issue.algorithm === 'apca' ? ' Lc' : ':1';
    const [foreground, background] = issue.colors;
    lines.push(
      `  ✗ ${issue.scope}  ${foreground} on ${background}  ` +
      `${issue.actual}${unit} (needs ${issue.required}${unit})` +
      (issue.suggestion ? `  → ${issue.suggestion.value}` : '') +
      (issue.note ? `\n      ${issue.note}` : '')
    );
  }
  return lines.join('\n');
}

function describeEdit(result) {
  const lines = [];
  const changed = result.changes.length + result.repaired.length;
  if (changed === 0) lines.push(`No changes for ${result.path}.`);
  for (const c of result.changes) lines.push(`  ${c.scope} ${c.variable}: ${c.from ?? '(added)'} → ${c.to}`);
  if (result.repaired.length) {
    lines.push('Contrast repairs:');
    for (const c of result.repaired) lines.push(`  ${c.scope} ${c.variable}: ${c.from} → ${c.to}`);
  }
  const failing = result.issues.length + result.preexisting.length;
  lines.push(result.passed
    ? `✓ ${result.checked - failing} of ${result.checked} color pairs pass`
    : `✗ ${result.issues.length} color pairs fail after this change:\n${printIssues(result)}`);
  if (result.preexisting.length) {
    lines.push(`${result.preexisting.length} pair(s) already failed before this change and were left as they are:`,
      printIssues({ issues: result.preexisting }),
      'Fix them separately with "colore-js fix" if that is wanted.');
  }
  if (changed > 0) {
    lines.push(result.written ? `Wrote ${result.path}.` : 'Dry run: nothing written. Run the same command with --write to save.');
  }
  return lines.join('\n');
}

function describeInspect(r) {
  const lines = [];
  const stack = [r.stack.framework, r.stack.tailwind && `Tailwind ${r.stack.tailwind}`, r.stack.shadcn && 'shadcn/ui']
    .filter(Boolean).join(', ');
  if (stack) lines.push(`Stack: ${stack}`);
  if (!r.themeFile) {
    lines.push('No theme file found.');
  } else {
    lines.push(`Theme: ${r.themeFile} (${r.theme.kind}, ${r.theme.format}, ${r.theme.modes.join(' + ') || 'no modes'}, ${Object.keys(r.theme.tokens).length} color tokens)`);
    if (r.otherThemeFiles.length) lines.push(`Also: ${r.otherThemeFiles.join(', ')}`);
    if (r.theme.brand) lines.push(`Brand: ${r.theme.brand.token} ${r.theme.brand.hex} (${r.theme.brand.look})`);
    lines.push(r.contrast.passed
      ? `Contrast: ✓ ${r.contrast.checked} pairs pass`
      : `Contrast: ✗ ${r.contrast.failing.length} of ${r.contrast.checked} pairs fail`);
  }
  if (r.hardcoded.total) {
    lines.push(`Hard-coded colors: ${r.hardcoded.total} in ${r.hardcoded.files.length}${r.hardcoded.files.length === 15 ? '+' : ''} file(s)`);
    for (const s of r.hardcoded.samples.slice(0, 8)) {
      lines.push(`  ${s.file}:${s.line}  ${s.match}${s.suggestion ? `  → ${s.suggestion}` : ''}`);
    }
  }
  if (r.hints.length) lines.push('', ...r.hints.map(h => `• ${h}`));
  return lines.join('\n');
}

function main(argv) {
  const { positional, flags } = parseArgs(argv);
  const [command, ...rest] = positional;
  if (flags.version) { console.log(pkg.version); return 0; }
  if (flags.help || !command) { console.log(HELP); return command || flags.help ? 0 : 2; }

  const out = (data, human) => {
    console.log(flags.json ? JSON.stringify(data, null, 2) : human);
  };

  switch (command) {
    case 'theme': {
      if (flags.apply) {
        const result = applyTheme({
          path: flags.apply, brand: rest[0], only: flags.only, modes: flags.modes, add: flags.add,
          algorithm: flags.algorithm, level: flags.level, preserveSeed: !flags.noPreserveSeed,
          write: flags.write, fix: !flags.noFix, preview: flags.preview,
        });
        out(result, describeEdit(result));
        return result.passed ? 0 : 1;
      }
      const modes = flags.lightOnly ? ['light'] : flags.darkOnly ? ['dark'] : undefined;
      const result = generateTheme({
        brand: rest[0],
        format: flags.format,
        contrast: flags.contrast,
        algorithm: flags.algorithm,
        level: flags.level,
        preserveSeed: !flags.noPreserveSeed,
        ...(modes ? { modes } : {}),
      });
      if (flags.output) {
        writeFileSync(flags.output, result.output);
        console.error(`Wrote ${result.format} theme to ${flags.output}`);
      }
      if (flags.json) {
        out(result);
      } else if (!flags.output) {
        process.stdout.write(result.output);
      }
      if (!result.brandPreserved) {
        console.error(
          `note: ${result.brand} does not meet ${(flags.algorithm ?? 'wcag2') === 'apca' ? 'APCA' : 'WCAG 2'} ` +
          `${(flags.level ?? 'aa').toUpperCase()} contrast as a button color; ` +
          `--primary uses the nearest accessible shade ${result.primary}.`
        );
      }
      return result.passed ? 0 : 1;
    }

    case 'check': {
      const result = checkContrast({
        foreground: rest[0], background: rest[1], intent: flags.intent, algorithm: flags.algorithm,
        level: flags.level, target: flags.target,
      });
      const unit = result.algorithm === 'apca' ? ' Lc' : ':1';
      const human = `${result.foreground} on ${result.background}: ${result.contrast}${unit} ` +
        `${result.passed ? 'PASS' : 'FAIL'} (${result.intent} needs ${result.required}${unit})` +
        (result.suggestion
          ? `\nNearest passing: ${result.suggestion} (${result.suggestionContrast}${unit})`
          : '');
      out(result, human);
      return result.passed ? 0 : 1;
    }

    case 'audit': {
      const result = auditCss({
        ...readCssArg(rest[0]), level: flags.level, algorithm: flags.algorithm,
        ...(flags.pair.length ? { pairs: flags.pair } : {}),
      });
      const pairFlags = flags.pair.map(pair => ` --pair ${pair}`).join('');
      const human = result.checked === 0
        ? 'No color pairs were checked: none of the variable names are recognized as text and background.\n' +
          `Name the pairs to check, e.g. colore-js audit ${rest[0]} --pair ink:paper --pair muted:paper`
        : result.passed
          ? `✓ ${result.checked} color pairs pass across ${result.scopes.length} scope(s)`
          : `${result.issues.length} of ${result.checked} color pairs fail:\n${printIssues(result)}\n\n` +
            `Run "colore-js fix ${rest[0]}${pairFlags} --write" to apply the suggested values.`;
      out(result, human);
      // Treat an audit with no recognized pairs as a usage error.
      return result.checked === 0 ? 2 : result.passed ? 0 : 1;
    }

    case 'fix': {
      const source = readCssArg(rest[0]);
      const result = fixCss({
        ...source, level: flags.level, algorithm: flags.algorithm, write: Boolean(flags.write && source.path),
        ...(flags.pair.length ? { pairs: flags.pair } : {}),
      });
      if (flags.json) {
        out(result);
      } else if (!flags.write || !source.path) {
        process.stdout.write(result.css);
        for (const change of result.changes) {
          console.error(`fixed ${change.scope} ${change.variable}: ${change.from} → ${change.to}`);
        }
      } else {
        const lines = result.changes.map(c => `  ${c.scope} ${c.variable}: ${c.from} → ${c.to}`);
        console.log(result.changes.length
          ? `Fixed ${result.changes.length} variable(s) in ${source.path}:\n${lines.join('\n')}`
          : `Nothing to fix in ${source.path}`);
      }
      if (!result.passed) console.error(`\nNot auto-fixable:\n${printIssues(result)}`);
      return result.passed ? 0 : 1;
    }

    case 'inspect': {
      const result = inspect({ root: rest[0], path: flags.file, level: flags.level, algorithm: flags.algorithm });
      out(result, describeInspect(result));
      return 0;
    }

    case 'adjust': {
      const result = adjust({
        path: rest[0], groups: flags.groups, tokens: flags.tokens, modes: flags.modes,
        lightness: flags.lightness, chroma: flags.chroma, hue: flags.hue,
        level: flags.level, algorithm: flags.algorithm, write: flags.write, fix: !flags.noFix, preview: flags.preview,
      });
      out(result, describeEdit(result));
      return result.passed ? 0 : 1;
    }

    case 'set': {
      const result = setTokens({
        path: rest[0], assignments: rest.slice(1), modes: flags.modes,
        level: flags.level, algorithm: flags.algorithm, write: flags.write, fix: !flags.noFix, preview: flags.preview,
      });
      out(result, describeEdit(result));
      return result.passed ? 0 : 1;
    }

    case 'init': {
      const result = init({ root: rest[0] });
      out(result, `Installed the Colore skill:\n${result.installed.map(p => `  ${p}`).join('\n')}\n\n` +
        'Your coding agent now uses Colore for color work. Try: "rebrand the app to #0f766e" or "add dark mode".');
      return 0;
    }

    case 'preview': {
      const result = preview({ path: rest[0], output: flags.output ?? 'colore-preview.html', compare: flags.compare });
      out(result, `Wrote ${result.output}. Open it in a browser to see ${result.path} in light and dark.`);
      return 0;
    }

    case 'extract': {
      const result = extract({ path: rest[0] });
      const line = (c) => `  ${c.hex}  ${String(Math.round(c.share * 100)).padStart(3)}%  oklch(${c.oklch.l} ${c.oklch.c} ${c.oklch.h})`;
      const human = [
        result.brand.length ? `Brand colors (most likely first):\n${result.brand.map(line).join('\n')}` : 'No brand colors found (the image is all grays).',
        result.neutrals.length ? `Neutrals:\n${result.neutrals.map(line).join('\n')}` : '',
        result.suggestion ? `\nSuggested brand: ${result.suggestion}` : '',
      ].filter(Boolean).join('\n');
      out(result, human);
      return 0;
    }

    default:
      throw new ToolError(`Unknown command "${command}". Run colore-js --help.`);
  }
}

try {
  const code = await main(process.argv.slice(2));
  process.exitCode = code;
} catch (error) {
  const known = error instanceof ToolError || error?.name === 'ColorError' || error?.code === 'ENOENT';
  console.error(`colore-js: ${known ? error.message : error?.stack ?? String(error)}`);
  process.exitCode = 2;
}
