// Keep tool results JSON-serializable for --json.

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  colore, generateSystem, ensureContrast, auditCssVariables, fixCssVariables,
  inspectCssTheme, applyThemeToCss, adjustCssVariables, tokenGroup,
} from '../dist/colore.esm.js';
import { ToolError } from './errors.mjs';
import { inspectProject } from './project.mjs';
import { extractColors } from './extract.mjs';
import { buildPreview } from './preview.mjs';

export { ToolError };

const INTENTS = ['text', 'largeText', 'ui', 'focus'];
const THEME_FORMATS = ['shadcn', 'shadcn-hex', 'shadcn-hsl', 'css', 'tailwind', 'json', 'dtcg'];
// Keep these [AA, AAA] targets in sync with src/resolve/intentMap.ts.
const REQUIRED = {
  wcag2: { text: [4.5, 7], largeText: [3, 4.5], ui: [3, 3], focus: [3, 3] },
  apca: { text: [60, 75], largeText: [45, 60], ui: [45, 45], focus: [45, 45] },
};


function oneOf(name, value, allowed, fallback) {
  if (value === undefined || value === null) return fallback;
  if (!allowed.includes(value)) {
    throw new ToolError(`${name} must be one of ${allowed.join(', ')}; got ${JSON.stringify(value)}`);
  }
  return value;
}

function requireString(name, value) {
  if (typeof value !== 'string' || value.trim() === '') throw new ToolError(`${name} is required`);
  return value;
}

function round(value, digits = 2) {
  return Number(value.toFixed(digits));
}

export function generateTheme(args = {}) {
  const brand = requireString('brand', args.brand);
  const format = oneOf('format', args.format, THEME_FORMATS, 'shadcn');
  if (args.contrast !== undefined) {
    throw new ToolError('contrast was replaced by algorithm (wcag2|apca) and level (aa|aaa)');
  }
  const algorithm = oneOf('algorithm', args.algorithm, ['wcag2', 'apca'], 'wcag2');
  const level = oneOf('level', args.level, ['aa', 'aaa'], 'aa');
  const modes = args.modes === undefined ? undefined : [].concat(args.modes);
  const system = generateSystem(brand, {
    algorithm,
    level,
    preserveSeed: args.preserveSeed !== false,
    ...(modes ? { modes } : {}),
  });

  let output;
  switch (format) {
    case 'shadcn': output = system.toShadcnCss({ format: 'oklch' }); break;
    case 'shadcn-hex': output = system.toShadcnCss({ format: 'hex' }); break;
    case 'shadcn-hsl': output = system.toShadcnCss({ format: 'hsl-channels' }); break;
    case 'css': output = system.toCSS({ format: 'oklch' }); break;
    case 'tailwind': output = system.toTailwindCss(); break;
    case 'json': output = `${JSON.stringify(system.toJSON(), null, 2)}\n`; break;
    case 'dtcg': output = `${JSON.stringify(system.toDTCG(), null, 2)}\n`; break;
  }

  const light = system.light?.primary?.base;
  const brandHex = colore(brand).hex();
  const primary = light ? light.hex() : brandHex;
  return {
    format,
    output,
    brand: brandHex,
    primary,
    brandPreserved: primary === brandHex,
    passed: system.audit().passed,
  };
}

/** Measure one foreground/background pair and propose the nearest passing color. */
export function checkContrast(args = {}) {
  const foreground = requireString('foreground', args.foreground);
  const background = requireString('background', args.background);
  const intent = oneOf('intent', args.intent, INTENTS, 'text');
  const algorithm = oneOf('algorithm', args.algorithm, ['wcag2', 'apca'], 'wcag2');
  const level = oneOf('level', args.level, ['aa', 'aaa'], 'aa');
  const target = args.target === undefined ? undefined : Number(args.target);
  if (target !== undefined && (!Number.isFinite(target) || target < 0)) {
    throw new ToolError(`target must be a non-negative number; got ${JSON.stringify(args.target)}`);
  }
  if (target !== undefined && args.level !== undefined) throw new ToolError('pass either target or level, not both');
  const fg = colore(foreground);
  const bg = colore(background);
  const required = target ?? REQUIRED[algorithm][intent][level === 'aaa' ? 1 : 0];
  const measure = (color) => algorithm === 'apca'
    ? Math.abs(color.contrastAPCA(bg))
    : color.contrastRatio(bg);
  const value = measure(fg);
  const passed = value >= required;
  const result = {
    foreground: fg.hex(),
    background: bg.hex(),
    algorithm,
    intent,
    ...(target === undefined ? { level } : {}),
    contrast: round(value),
    required,
    passed,
  };
  if (!passed) {
    const fixed = ensureContrast(fg, bg, { intent, algorithm, ...(target === undefined ? { level } : { target }) });
    if (fixed.satisfied) {
      const hex = fixed.color.hex();
      result.suggestion = hex;
      result.suggestionContrast = round(measure(colore(hex)));
      result.suggestionDeltaE = round(fg.deltaEOK(hex), 4);
    }
  }
  return result;
}

function cssSource(args) {
  if (typeof args.css === 'string') return { css: args.css, path: undefined };
  if (typeof args.path === 'string' && args.path !== '') {
    return { css: readFileSync(args.path, 'utf8'), path: args.path };
  }
  throw new ToolError('Provide either css (file contents) or path (file to read)');
}

function auditOptions(args) {
  const pairs = args.pairs === undefined ? undefined : [].concat(args.pairs).map((pair) => {
    if (typeof pair === 'string') {
      const [fg, bg] = pair.split(':');
      if (!fg || !bg) throw new ToolError(`pair must look like "fg:bg", got ${JSON.stringify(pair)}`);
      return [fg, bg];
    }
    if (Array.isArray(pair) && pair.length === 2) return pair;
    if (pair && typeof pair === 'object' && pair.fg && pair.bg) return pair;
    throw new ToolError(`invalid pair ${JSON.stringify(pair)}`);
  });
  return {
    level: oneOf('level', args.level, ['aa', 'aaa'], 'aa'),
    algorithm: oneOf('algorithm', args.algorithm, ['wcag2', 'apca'], 'wcag2'),
    ...(pairs ? { pairs } : {}),
  };
}

export function auditCss(args = {}) {
  const { css, path } = cssSource(args);
  return { ...(path ? { path } : {}), ...auditCssVariables(css, auditOptions(args)) };
}

export function fixCss(args = {}) {
  const { css, path } = cssSource(args);
  const result = fixCssVariables(css, auditOptions(args));
  let written = false;
  if (args.write === true) {
    if (!path) throw new ToolError('write requires path');
    if (result.changes.length > 0) {
      writeFileSync(path, result.css);
      written = true;
    }
  }
  return { ...(path ? { path } : {}), written, ...result };
}

const GROUPS = ['surfaces', 'text', 'brand', 'accent', 'borders', 'status', 'charts', 'other'];
const MODES = ['light', 'dark'];

function listOf(name, value, allowed) {
  if (value === undefined || value === null || value === '') return undefined;
  const items = [].concat(value).flatMap(v => String(v).split(',')).map(v => v.trim()).filter(Boolean);
  if (allowed) {
    for (const item of items) {
      if (!allowed.includes(item)) throw new ToolError(`${name} must be from ${allowed.join(', ')}; got ${JSON.stringify(item)}`);
    }
  }
  return items;
}

export function inspect(args = {}) {
  return inspectProject(args.root ?? process.cwd(), {
    file: args.path,
    level: oneOf('level', args.level, ['aa', 'aaa'], 'aa'),
    algorithm: oneOf('algorithm', args.algorithm, ['wcag2', 'apca'], 'wcag2'),
  });
}

/**
 * Leave existing failures alone if the edit didn't touch either token.
 * Report them as `preexisting` without failing the command.
 */
function finishEdit(path, before, edited, args) {
  const options = auditOptions(args);
  const key = issue => `${issue.scope}|${issue.colors.join('|')}`;
  const failedBefore = new Set(auditCssVariables(before, options).issues.map(key));
  const touched = new Set(edited.changes.map(c => `${c.scope}|${c.variable}`));
  const caused = issue => !failedBefore.has(key(issue))
    || issue.colors.some(name => touched.has(`${issue.scope}|${name}`))
    || touched.has(`${issue.declaredIn}|${issue.colors[0]}`);
  let css = edited.css;
  const repaired = [];
  if (args.fix !== false) {
    // A repair can move a color that another pair shares, so check again after each pass.
    for (let pass = 0; pass < 3; pass++) {
      const regressions = auditCssVariables(css, options).issues.filter(caused);
      if (regressions.length === 0) break;
      const fixed = fixCssVariables(css, {
        ...options,
        autoPairs: false,
        pairs: regressions.map(i => ({ fg: i.colors[0], bg: i.colors[1], intent: i.intent, scope: i.scope })),
      });
      if (fixed.changes.length === 0) break;
      css = fixed.css;
      for (const change of fixed.changes) {
        const prior = repaired.find(c => c.scope === change.scope && c.variable === change.variable);
        if (prior) prior.to = change.to;
        else repaired.push(change);
      }
    }
  }
  const audit = auditCssVariables(css, options);
  const issues = audit.issues.filter(caused);
  let written = false;
  if (args.write === true && css !== before) {
    writeFileSync(path, css);
    written = true;
  }
  if (typeof args.preview === 'string') writeFileSync(args.preview, buildPreview({ path, css, compare: before }));
  return {
    path,
    written,
    ...(typeof args.preview === 'string' ? { preview: args.preview } : {}),
    changes: edited.changes,
    repaired,
    passed: issues.length === 0,
    checked: audit.checked,
    issues,
    preexisting: audit.issues.filter(issue => !caused(issue)),
    ...(args.write === true ? {} : { css }),
  };
}

export function applyTheme(args = {}) {
  const path = requireString('path', args.path);
  const before = readFileSync(path, 'utf8');
  const report = inspectCssTheme(before);
  const brand = args.brand ?? report.brand?.hex;
  if (!brand) throw new ToolError(`No brand color given and none found in ${path}; pass one, e.g. theme "#0f766e" --apply ${path}`);
  const algorithm = oneOf('algorithm', args.algorithm, ['wcag2', 'apca'], 'wcag2');
  const level = oneOf('level', args.level, ['aa', 'aaa'], 'aa');
  const system = generateSystem(brand, { algorithm, level, preserveSeed: args.preserveSeed !== false });
  const edited = applyThemeToCss(before, system, {
    ...(args.only ? { only: listOf('only', args.only, GROUPS) } : {}),
    ...(args.modes ? { modes: listOf('modes', args.modes, MODES) } : {}),
    add: args.add === true,
    // Without a new brand, --add only fills gaps; existing colors stay as they are.
    replace: args.brand !== undefined || args.add !== true,
  });
  return { brand: colore(brand).hex(), ...finishEdit(path, before, edited, args) };
}

function channel(value) {
  if (value === undefined) return undefined;
  const text = String(value).trim();
  return /^\d*\.?\d+$/.test(text) ? Number(text) : text;
}

/** Shift, scale or set OKLCH channels for groups of tokens, then repair contrast. */
export function adjust(args = {}) {
  const path = requireString('path', args.path);
  const before = readFileSync(path, 'utf8');
  const edited = adjustCssVariables(before, {
    ...(args.groups ? { groups: listOf('groups', args.groups, GROUPS) } : {}),
    ...(args.tokens ? { tokens: listOf('tokens', args.tokens) } : {}),
    ...(args.modes ? { modes: listOf('modes', args.modes, MODES) } : {}),
    ...(args.lightness !== undefined ? { lightness: channel(args.lightness) } : {}),
    ...(args.chroma !== undefined ? { chroma: channel(args.chroma) } : {}),
    ...(args.hue !== undefined ? { hue: channel(args.hue) } : {}),
  });
  return finishEdit(path, before, edited, args);
}

export function extract(args = {}) {
  return extractColors(requireString('path', args.path));
}

export function preview(args = {}) {
  const path = requireString('path', args.path);
  const output = requireString('output', args.output);
  const compare = args.compare ? readFileSync(args.compare, 'utf8') : undefined;
  writeFileSync(output, buildPreview({ path, compare }));
  return { path, output };
}

/** Set tokens to exact colors ("primary=#0f766e"), keeping the file's format, then repair contrast. */
export function setTokens(args = {}) {
  const path = requireString('path', args.path);
  const assignments = [].concat(args.assignments ?? []);
  if (assignments.length === 0) throw new ToolError('Give at least one token=color, for example primary=#0f766e');
  let css = readFileSync(path, 'utf8');
  const before = css;
  const changes = [];
  for (const assignment of assignments) {
    const match = /^(--)?([A-Za-z0-9_-]+)=(.+)$/.exec(String(assignment));
    if (!match) throw new ToolError(`Expected token=color, got ${JSON.stringify(assignment)}`);
    const [, , name, value] = match;
    const o = colore(value.trim()).toOklch();
    const edited = adjustCssVariables(css, {
      tokens: [name],
      ...(args.modes ? { modes: listOf('modes', args.modes, MODES) } : {}),
      lightness: o.l,
      chroma: o.c,
      hue: Number.isFinite(o.h) ? o.h : 0,
    });
    if (edited.changes.length === 0 && !inspectCssTheme(css).tokens.some(t => t.name === name || t.name === `color-${name}`)) {
      const group = tokenGroup(name);
      throw new ToolError(`--${name} is not a color token in ${path}. To add a missing role first, run: ` +
        `colore-js theme --apply ${path} --add${group === 'other' ? '' : ` --only ${group}`}`);
    }
    css = edited.css;
    changes.push(...edited.changes);
  }
  return finishEdit(path, before, { css, changes }, args);
}

const SKILL_SOURCE = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'colore');
// Claude Code uses .claude/skills. Codex, Cursor and OpenCode use .agents/skills.
const SKILL_TARGETS = ['.agents/skills/colore', '.claude/skills/colore'];

export function init(args = {}) {
  const root = args.root ?? process.cwd();
  if (!existsSync(join(SKILL_SOURCE, 'SKILL.md'))) throw new ToolError('The skill files are missing from this colore-js install');
  const installed = [];
  for (const target of SKILL_TARGETS) {
    const destination = join(root, target);
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(SKILL_SOURCE, destination, { recursive: true, force: true });
    installed.push(relative(root, destination) || destination);
  }
  return { installed };
}
