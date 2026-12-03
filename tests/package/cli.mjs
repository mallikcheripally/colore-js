// Contract tests for the packaged CLI (run after `yarn build`).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const bin = join(root, 'bin', 'colore.mjs');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

function run(args, input, cwd) {
  const result = spawnSync(process.execPath, [bin, ...args], { input, encoding: 'utf8', ...(cwd ? { cwd } : {}) });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

// Version / help / usage errors
assert.equal(run(['--version']).stdout.trim(), pkg.version);
assert.match(run(['--help']).stdout, /colore-js theme <brand>/);
assert.equal(run([]).code, 2);
assert.equal(run(['nope']).code, 2);
assert.equal(run(['mcp']).code, 2, 'the MCP server was removed');
assert.equal(run(['check', 'not-a-color', '#fff']).code, 2);

// theme
const theme = run(['theme', '#7c3aed']);
assert.equal(theme.code, 0, theme.stderr);
assert.match(theme.stdout, /^:root \{/);
assert.match(theme.stdout, /\.dark \{/);
assert.match(theme.stdout, /--sidebar-ring: oklch\(/);
const hexTheme = run(['theme', '#7c3aed', '--format', 'shadcn-hex', '--json']);
const hexResult = JSON.parse(hexTheme.stdout);
assert.equal(hexResult.brandPreserved, true);
assert.match(hexResult.output, /--primary: #7c3aed;/);
for (const format of ['shadcn-hsl', 'css', 'tailwind', 'json', 'dtcg']) {
  assert.equal(run(['theme', '#0ea5e9', '--format', format]).code, 0, format);
}
assert.equal(run(['theme', '#0ea5e9', '--format', 'scss']).code, 2);

// check
const check = run(['check', '#777', '#fff', '--json']);
assert.equal(check.code, 1);
assert.equal(JSON.parse(check.stdout).suggestion, '#767676');
assert.equal(run(['check', '#000', '#fff']).code, 0);

// audit / fix on a file
const dir = mkdtempSync(join(tmpdir(), 'colore-cli-'));
try {
  const file = join(dir, 'globals.css');
  const css = ':root {\n  --background: oklch(1 0 0);\n  --foreground: oklch(0.145 0 0);\n' +
    '  --muted: oklch(0.97 0 0);\n  --muted-foreground: oklch(0.72 0 0);\n}\n';
  writeFileSync(file, css);

  const audit = run(['audit', file, '--json']);
  assert.equal(audit.code, 1);
  assert.equal(JSON.parse(audit.stdout).issues.length, 2);

  const dry = run(['fix', file]);
  assert.equal(dry.code, 0);
  assert.equal(readFileSync(file, 'utf8'), css, 'fix without --write must not touch the file');
  assert.match(dry.stdout, /--muted-foreground: oklch\(0\.5\d+ 0 0\)/);

  const write = run(['fix', file, '--write']);
  assert.equal(write.code, 0, write.stderr);
  assert.notEqual(readFileSync(file, 'utf8'), css);
  assert.equal(run(['audit', file]).code, 0);

  const piped = run(['audit', '-'], ':root { --background: #fff; --foreground: #999; }');
  assert.equal(piped.code, 1);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

// Project commands: inspect, theme --apply, adjust, preview, extract
const project = mkdtempSync(join(tmpdir(), 'colore-project-'));
try {
  mkdirSync(join(project, 'app'));
  mkdirSync(join(project, 'components'));
  writeFileSync(join(project, 'package.json'), JSON.stringify({ dependencies: { next: '16.0.0' }, devDependencies: { tailwindcss: '^4.1.0' } }));
  writeFileSync(join(project, 'components.json'), JSON.stringify({ tailwind: { css: 'app/globals.css' } }));
  const globals = join(project, 'app', 'globals.css');
  const original = `@import "tailwindcss";

@theme inline {
  --color-primary: var(--primary);
}

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
}
`;
  writeFileSync(globals, original);
  writeFileSync(join(project, 'components', 'card.tsx'),
    'export const Card = () => <div className="bg-white text-gray-500 dark:bg-gray-900"><b className="text-red-600">!</b></div>;\n' +
    'export const series = [{ key: "web", color: "#8884d8" }];\n');

  const inspected = run(['inspect', '--json'], undefined, project);
  assert.equal(inspected.code, 0, inspected.stderr);
  const report = JSON.parse(inspected.stdout);
  assert.equal(report.themeFile, 'app/globals.css');
  assert.equal(report.theme.kind, 'shadcn');
  assert.equal(report.theme.brand.look, 'neutral');
  assert.equal(report.stack.shadcn, true);
  assert.equal(report.contrast.passed, false);
  assert.equal(report.hardcoded.total, 5);
  assert.ok(report.hardcoded.samples.some(s => s.match === 'text-gray-500' && s.suggestion === 'text-muted-foreground'));
  assert.ok(report.hardcoded.samples.some(s => s.match === '#8884d8'));
  assert.match(run(['inspect'], undefined, project).stdout, /Brand: --primary #171717 \(neutral\)/);

  const dryApply = run(['theme', '#0f766e', '--apply', globals, '--json']);
  assert.equal(dryApply.code, 0, dryApply.stderr);
  assert.equal(readFileSync(globals, 'utf8'), original, 'theme --apply without --write must not touch the file');
  const applied = run(['theme', '#0f766e', '--apply', globals, '--add', '--write', '--preview', join(project, 'preview.html'), '--json']);
  const appliedResult = JSON.parse(applied.stdout);
  assert.equal(applied.code, 0, applied.stderr);
  assert.equal(appliedResult.written, true);
  assert.equal(appliedResult.passed, true);
  const rebranded = readFileSync(globals, 'utf8');
  assert.match(rebranded, /--primary: oklch\(0\.511 0\.086 186\.391\);/);
  assert.match(rebranded, /--chart-5: oklch\(/);
  assert.match(rebranded, /--color-chart-5: var\(--chart-5\);/);
  assert.match(readFileSync(join(project, 'preview.html'), 'utf8'), /Before[\s\S]*After/);

  const adjusted = run(['adjust', globals, '--groups', 'surfaces', '--hue', '70', '--chroma', '0.01', '--write']);
  assert.equal(adjusted.code, 0, adjusted.stderr);
  assert.match(adjusted.stdout, /color pairs pass/);
  assert.equal(run(['audit', globals]).code, 0);
  assert.equal(run(['adjust', globals, '--hue', '10']).code, 2, 'adjust needs groups or tokens');
  assert.equal(run(['adjust', globals, '--groups', 'walls', '--hue', '10']).code, 2);

  const previewFile = join(project, 'theme.html');
  assert.equal(run(['preview', globals, '-o', previewFile]).code, 0);
  assert.ok(existsSync(previewFile));

  const logo = join(project, 'logo.svg');
  writeFileSync(logo, '<svg><rect width="40" height="40" fill="#0f766e"/><circle r="2" fill="#f59e0b"/></svg>');
  const extracted = run(['extract', logo, '--json']);
  assert.equal(extracted.code, 0, extracted.stderr);
  assert.equal(JSON.parse(extracted.stdout).suggestion, '#0f766e');
  writeFileSync(join(project, 'logo.jpg'), Buffer.from([0xff, 0xd8, 0xff]));
  assert.equal(run(['extract', join(project, 'logo.jpg')]).code, 2);
} finally {
  rmSync(project, { recursive: true, force: true });
}

console.log('Packaged CLI contract passed');
