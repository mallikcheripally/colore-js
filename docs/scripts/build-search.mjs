import { readFile, readdir, mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'cheerio';
import MiniSearch from 'minisearch';

const root = fileURLToPath(new URL('../', import.meta.url));
const exportDir = resolve(root, 'out');
const dev = process.argv.includes('--dev');
const versions = JSON.parse(await readFile(resolve(root, 'src/content/versions.json'), 'utf8'));
const indexConfig = JSON.parse(await readFile(resolve(root, 'src/components/search/search-config.json'), 'utf8'));
const recordsByVersion = new Map(versions.map(({ id }) => [id, []]));

const words = (text) => text.match(/[\p{L}\p{N}]+/gu) ?? [];
const compact = (text) => words(text).join('').toLowerCase();

function searchable(text) {
  return words(text).flatMap((word) => {
    const parts = word.replace(/([a-z\d])([A-Z])/g, '$1 $2')
      .replace(/([A-Z])([A-Z][a-z])/g, '$1 $2');
    return parts === word ? [word] : [word, parts];
  }).join(' ');
}

function plain(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function excerpt(text) {
  if (text.length <= 176) return text;
  const boundary = text.lastIndexOf(' ', 176);
  return `${text.slice(0, boundary > 128 ? boundary : 176)}…`;
}

function routeFrom(file) {
  const pathname = file.replaceAll('\\', '/');
  if (pathname === 'index.html') return '/docs';
  return '/docs/' + pathname.replace(/\/index\.html$|\.html$/g, '');
}

function searchRecords(route, title, elements) {
  if (!title) throw new Error(`Missing search title for ${route}`);

  const sections = [{ url: route, title, heading: '', text: [], summary: '' }];
  let section = sections[0];
  const usedAnchors = new Set();
  for (const { tag, id, text: rawText, nested } of elements) {
    const text = plain(rawText);
    if (!text) continue;
    const anchor = /^h[234]$/.test(tag) ? id : undefined;

    if (anchor && !usedAnchors.has(anchor)) {
      usedAnchors.add(anchor);
      section = { url: `${route}#${encodeURIComponent(anchor)}`, title, heading: text, text: [], summary: '' };
      sections.push(section);
      continue;
    }

    // Parent list items and table cells already include this text.
    if (nested) continue;
    section.text.push(text);
    if (!section.summary && tag !== 'pre') section.summary = text;
  }

  return sections.map(({ title, heading, url, text, summary }) => ({
    title, heading, url,
    excerpt: excerpt(summary),
    primary: searchable(heading || title),
    key: compact(heading || title),
    page: searchable(title),
    body: searchable(text.join(' ')),
  }));
}

async function indexExports() {
  for (const file of await readdir(resolve(exportDir, 'docs'), { recursive: true })) {
    if (typeof file !== 'string' || !file.endsWith('.html')) continue;

    const route = routeFrom(file);
    const segment = route.split('/')[2] ?? '';
    const version = versions.find((item) => item.segment && item.segment === segment)
      ?? versions.find((item) => !item.segment);
    const $ = load(await readFile(resolve(exportDir, 'docs', file), 'utf8'));
    const article = $('[data-doc-search-content]').first();
    if (!article.length) continue;
    article.find('[data-search-ignore], button, .sr-only, svg').remove();
    const title = plain(article.find('h1').first().text() || $('title').text().split(' | ')[0] || '');
    const elements = article.find('h2[id], h3[id], h4[id], p, li, dd, pre, td, th').toArray().map((element) => {
      const node = $(element);
      return {
        tag: element.tagName,
        id: node.attr('id'),
        text: node.text(),
        nested: Boolean(node.parents('li, td, th, dd').length),
      };
    });
    recordsByVersion.get(version.id).push(...searchRecords(route, title, elements));
  }
}

async function indexSources() {
  const [{ compile }, { default: remarkGfm }, { default: rehypeSlug }, { getDocPages }] = await Promise.all([
    import('@mdx-js/mdx'),
    import('remark-gfm'),
    import('rehype-slug'),
    import('../src/lib/docs.mjs'),
  ]);

  const searchableTags = new Set(['h2', 'h3', 'h4', 'p', 'li', 'dd', 'pre', 'td', 'th']);
  const containingTags = new Set(['li', 'td', 'th', 'dd']);
  function textOf(node) {
    return node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join('');
  }

  for (const doc of getDocPages()) {
    const elements = [];
    function collect(node, nested = false) {
      if (node.type === 'element') {
        const { tagName, properties } = node;
        if (['button', 'svg'].includes(tagName) || 'dataSearchIgnore' in properties || properties.className?.includes('sr-only')) return;
        const text = textOf(node);
        // Index extra H1s as H2s to match the rendered docs.
        const tag = tagName === 'h1' && text !== doc.title ? 'h2' : tagName;
        if ((searchableTags.has(tag) && (!/^h[234]$/.test(tag) || properties.id))) {
          elements.push({ tag, id: properties.id, text, nested });
        }
        nested ||= containingTags.has(tagName);
      }
      for (const child of node.children ?? []) collect(child, nested);
    }

    await compile(doc.file, {
      remarkPlugins: [remarkGfm],
      rehypePlugins: [rehypeSlug, () => (tree) => { collect(tree); }],
    });
    recordsByVersion.get(doc.version).push(...searchRecords(doc.route, doc.title, elements));
  }
}

if (dev) await indexSources();
else await indexExports();

const indexDir = resolve(dev ? resolve(root, 'public') : exportDir, 'search-index');
await mkdir(indexDir, { recursive: true });

for (const [version, items] of recordsByVersion) {
  if (!items.length) throw new Error(`No searchable docs found for ${version}`);
  const index = new MiniSearch(indexConfig);
  index.addAll(items.map((item, id) => ({ id, ...item })));

  const output = resolve(indexDir, `${version}.json`);
  const temporary = `${output}.${process.pid}.tmp`;
  await writeFile(temporary, JSON.stringify(index));
  await rename(temporary, output);
  console.log(`Search ${version}  ${items.filter(({ heading }) => !heading).length} pages, ${items.length} results`);
}

// Remove stale indexes for version aliases.
await Promise.all(versions.flatMap(({ aliases = [] }) => aliases
  .filter((alias) => !recordsByVersion.has(alias))
  .map((alias) => rm(resolve(indexDir, `${alias}.json`), { force: true }))));
