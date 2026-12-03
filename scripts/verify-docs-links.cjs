const fs = require('node:fs');
const path = require('node:path');

const buildDir = path.resolve(__dirname, '..', 'docs', 'out');

if (!fs.existsSync(buildDir)) {
  throw new Error('Documentation build not found. Run the documentation build first.');
}

function filesBelow(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...filesBelow(absolute));
    else files.push(absolute);
  }
  return files;
}

const allFiles = filesBelow(buildDir);
const htmlFiles = allFiles.filter((file) => file.endsWith('.html'));
const knownFiles = new Set(allFiles.map((file) => path.normalize(file)));
const htmlCache = new Map();
const failures = [];
let checked = 0;

function routeFor(file) {
  const relative = path.relative(buildDir, file).split(path.sep).join('/');
  if (relative === 'index.html') return '/';
  if (relative.endsWith('/index.html')) return `/${relative.slice(0, -'index.html'.length)}`;
  if (relative.endsWith('.html')) return `/${relative.slice(0, -'.html'.length)}`;
  return `/${relative}`;
}

function resolveBuildFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
  const relative = decoded.replace(/^\/+/, '');
  const base = path.normalize(path.join(buildDir, relative));
  if (!base.startsWith(path.normalize(buildDir))) return undefined;
  const candidates = [base, `${base}.html`, path.join(base, 'index.html')];
  return candidates.find((candidate) => knownFiles.has(path.normalize(candidate)));
}

function hasAnchor(file, hash) {
  if (!hash) return true;
  let id;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return false;
  }
  if (!id) return true;
  const html = htmlCache.get(file) ?? fs.readFileSync(file, 'utf8');
  htmlCache.set(file, html);
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:id|name)=["']${escaped}["']`).test(html);
}

for (const sourceFile of htmlFiles) {
  const html = fs.readFileSync(sourceFile, 'utf8');
  const sourceUrl = new URL(routeFor(sourceFile), 'https://docs.local');
  const attributes = html.matchAll(/\b(?:href|src)=["']([^"']+)["']/gi);

  for (const [, raw] of attributes) {
    if (/^(?:https?:|mailto:|tel:|data:|javascript:)/i.test(raw)) continue;
    if (raw.startsWith('//')) continue;
    checked += 1;

    let targetUrl;
    try {
      targetUrl = new URL(raw, sourceUrl);
    } catch {
      failures.push(`${routeFor(sourceFile)} -> invalid URL ${raw}`);
      continue;
    }

    const targetFile = resolveBuildFile(targetUrl.pathname);
    if (!targetFile) {
      failures.push(`${routeFor(sourceFile)} -> missing ${raw}`);
      continue;
    }
    if (targetUrl.hash && targetFile.endsWith('.html') && !hasAnchor(targetFile, targetUrl.hash)) {
      failures.push(`${routeFor(sourceFile)} -> missing anchor ${raw}`);
    }
  }
}

// llms.txt: every listed page has its Markdown copy, every current docs page
// is listed, and no MDX syntax leaks outside code fences.
const llmsIndex = path.join(buildDir, 'llms.txt');
const llmsFull = path.join(buildDir, 'llms-full.txt');
let llmsPages = 0;
if (!fs.existsSync(llmsIndex) || !fs.existsSync(llmsFull)) {
  failures.push('llms.txt or llms-full.txt was not generated');
} else {
  const listed = new Set();
  for (const [, url] of fs.readFileSync(llmsIndex, 'utf8').matchAll(/\]\((https:\/\/colorejs\.dev\/docs\/[^)]+\.md)\)/g)) {
    const file = path.join(buildDir, new URL(url).pathname);
    listed.add(file);
    if (!fs.existsSync(file)) failures.push(`llms.txt -> missing ${url}`);
  }
  llmsPages = listed.size;
  const currentPages = allFiles.filter(file => {
    const relative = path.relative(buildDir, file).split(path.sep).join('/');
    return relative.startsWith('docs/') && relative.endsWith('.html') && !/^docs\/\d+\.\d+\.\d+(\/|\.html$)/.test(relative);
  });
  for (const page of currentPages) {
    if (!listed.has(page.replace(/\.html$/, '.md'))) failures.push(`llms.txt does not list ${path.relative(buildDir, page)}`);
  }
  let fence = null;
  fs.readFileSync(llmsFull, 'utf8').split('\n').forEach((line, index) => {
    const marker = line.match(/^\s*(```+|~~~+)/);
    if (marker) fence = fence ? (line.trim().startsWith(fence) ? null : fence) : marker[1];
    else if (!fence && /^(import|export)\s|^\s*<\/?[A-Za-z][\w.]*[\s>/]/.test(line)) {
      failures.push(`llms-full.txt:${index + 1} leaks MDX: ${line.trim().slice(0, 80)}`);
    }
  });
}

if (failures.length > 0) {
  console.error(failures.join('\n'));
  throw new Error(`${failures.length} broken generated documentation link(s) found.`);
}

console.log(`Documentation link check passed: ${checked} internal links/assets across ${htmlFiles.length} pages; llms.txt lists ${llmsPages} pages.`);

