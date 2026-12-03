import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import versions from '../src/content/versions.json' with { type: 'json' };
import { getDocPages, getSidebarPages, resolveDocHref } from '../src/lib/docs.mjs';

const siteUrl = 'https://colorejs.dev';
const outDir = path.resolve('out');
const exportFile = (route) => path.join(outDir, route.replace(/^\//, ''));
const legacy = versions.find(({ segment }) => segment.startsWith('1.'));
const legacyRoot = `/docs/${legacy.segment}`;
const libraryVersion = JSON.parse(await readFile(new URL('../../package.json', import.meta.url), 'utf8')).version;
const header = (await readFile(new URL('../src/content/llms-header.md', import.meta.url), 'utf8'))
  .replaceAll('{{install}}', libraryVersion.includes('-')
    ? `These docs cover v${libraryVersion}, a prerelease: install it by version with \`npm install colore-js@${libraryVersion}\`.`
    : `These docs cover v${libraryVersion}: \`npm install colore-js\` or \`yarn add colore-js\`.`)
  .trim();

function plainTable(table) {
  const rows = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(([, row]) =>
    [...row.matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/g)].map(([, cell]) =>
      cell.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().replace(/\|/g, '\\|'),
    ),
  );
  if (!rows.length) return '';
  const markdownRow = (cells) => `| ${cells.join(' | ')} |`;
  return [markdownRow(rows[0]), markdownRow(rows[0].map(() => '---')), ...rows.slice(1).map(markdownRow)].join('\n');
}

function toMarkdown(doc) {
  const body = doc.file.replace(/^<table\b[\s\S]*?^<\/table>/gm, plainTable);
  const lines = [];
  let fence = '';
  let skippingComponent = false;
  for (const line of body.split('\n')) {
    const fenceMatch = /^\s*(```+|~~~+)/.exec(line);
    if (fenceMatch) {
      if (!fence) fence = fenceMatch[1];
      else if (line.trim().startsWith(fence)) fence = '';
      lines.push(line);
      continue;
    }
    if (fence) {
      lines.push(line);
      continue;
    }
    if (skippingComponent) {
      if (/\/>\s*$/.test(line)) skippingComponent = false;
      continue;
    }
    if (/^\s*<[A-Z][\w.]*\b/.test(line)) {
      skippingComponent = !/\/>\s*$/.test(line);
      continue;
    }
    if (/^\s*(import|export)\s/.test(line)) continue;

    const summary = /^\s*<summary>(.*)<\/summary>\s*$/.exec(line);
    if (summary) {
      lines.push(`### ${summary[1]}`, '');
      continue;
    }
    if (/^\s*<\/?(details|div)\b[^>]*>\s*$/.test(line)) continue;
    const rewritten = line.replace(/\]\((\.{1,2}\/[^)\s]*)\)/g, (_, href) =>
      `](${new URL(resolveDocHref(doc, href), siteUrl).href})`,
    );
    lines.push(rewritten.replace(/^ {2,4}(?=\S)/, ''));
  }

  // Skip empty sections left after removing interactive widgets.
  return lines.filter((line, index) => {
    const heading = /^#{2,6} /.exec(line);
    if (!heading) return true;
    const next = lines.slice(index + 1).find((entry) => entry.trim());
    if (!next) return false;
    const nextHeading = /^#{1,6} /.exec(next);
    return !nextHeading || nextHeading[0].length > heading[0].length;
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const current = getDocPages().filter((doc) => doc.version === 'v2');
const ordered = getSidebarPages('v2');
const seen = new Set(ordered.map(({ doc }) => doc.id));
for (const doc of current) {
  if (!seen.has(doc.id)) ordered.push({ doc, parents: ['Other'] });
}

const sections = new Map();
const full = [header];
for (const { doc, parents } of ordered) {
  const [first, ...rest] = parents;
  const section = first === 'API Reference' && rest.length ? `API: ${rest.join(': ')}` : (parents.join(': ') || 'Start here');
  const pageUrl = `${siteUrl}${doc.route}`;
  const markdown = `${toMarkdown(doc)}\n\nSource: ${pageUrl}`;
  const file = exportFile(`${doc.route}.md`);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, markdown + '\n');
  full.push(markdown);

  if (!sections.has(section)) sections.set(section, []);
  sections.get(section).push(`- [${doc.title}](${pageUrl}.md)${doc.description ? `: ${doc.description}` : ''}`);
}

const index = [
  header,
  ...[...sections].map(([name, links]) => `## ${name}\n\n${links.join('\n')}`),
  [
    '## Optional',
    '',
    `- [Full documentation in one file](${siteUrl}/llms-full.txt): every page above as Markdown`,
    `- [Legacy 1.x documentation](${siteUrl}${legacyRoot}/introduction): the previous major version`,
    '- [Source repository](https://github.com/mallikcheripally/colore-js)',
    '- [npm package](https://www.npmjs.com/package/colore-js)',
  ].join('\n'),
];
await writeFile(exportFile('/llms.txt'), index.join('\n\n') + '\n');
await writeFile(exportFile('/llms-full.txt'), full.join('\n\n---\n\n') + '\n');

const liveRoutes = new Set(current.map((doc) => doc.route));
const legacyRedirects = getDocPages()
  .filter((doc) => doc.version === legacy.id)
  .map((doc) => [doc.route.replace(`${legacyRoot}/`, '/docs/'), doc.route])
  .filter(([from]) => !liveRoutes.has(from))
  .map(([from, to]) => `${from} ${to} 301`);
const versionRedirects = versions.flatMap(({ segment, aliases = [] }) => segment ? [
  `/docs/${segment} /docs/${segment}/introduction 301`,
  `/docs/${segment}/ /docs/${segment}/introduction 301`,
  ...aliases.flatMap((alias) => [
    `/docs/${alias} /docs/${segment}/introduction 301`,
    `/docs/${alias}/* /docs/${segment}/:splat 301`,
  ]),
] : []);
const redirects = [
  '/docs /docs/getting-started 301',
  '/docs/ /docs/getting-started 301',
  '/theme-builder /playground 301',
  ...versionRedirects,
  ...legacyRedirects,
];
await writeFile(exportFile('/_redirects'), redirects.join('\n') + '\n');

// Serve llms files as plain text and cache hashed assets.
await writeFile(exportFile('/_headers'), [
  '/llms.txt',
  '  Content-Type: text/plain; charset=utf-8',
  '/llms-full.txt',
  '  Content-Type: text/plain; charset=utf-8',
  '/_next/static/*',
  '  Cache-Control: public, max-age=31536000, immutable',
].join('\n') + '\n');

await copyFile(new URL('../../LICENSE', import.meta.url), exportFile('/license.txt'));

const sitemap = ['/', '/playground', '/palette', ...liveRoutes].sort()
  .map((route) => `  <url><loc>${siteUrl}${route}</loc></url>`).join('\n');
await writeFile(exportFile('/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap}\n</urlset>\n`,
);
// Workers Builds sets WORKERS_CI_COMMIT_SHA. The IndexNow workflow waits for this file to show its commit.
if (process.env.WORKERS_CI_COMMIT_SHA) {
  await writeFile(exportFile('/build.txt'), `${process.env.WORKERS_CI_COMMIT_SHA}\n`);
}
console.log(`Exported ${ordered.length} Markdown pages and ${redirects.length} redirects`);
