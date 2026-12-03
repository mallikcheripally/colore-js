// Tells IndexNow (Bing, Yandex, Naver, Seznam and others) which docs pages changed, so they
// recrawl them without waiting. Google doesn't use IndexNow; it reads the sitemap instead.
//
//   node scripts/indexnow.mjs --all            submit every URL in the live sitemap
//   node scripts/indexnow.mjs <base> [head]    submit the pages changed between two commits
//   add --dry-run to print the URLs without submitting them
import { execFileSync } from 'node:child_process';

import { getDocPages } from '../src/lib/docs.mjs';

const site = 'https://colorejs.dev';
const key = 'f489a33babe008a2d4c07ceb068d1c6a'; // served from public/<key>.txt
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const refs = args.filter((arg) => !arg.startsWith('--'));

const sitemapResponse = await fetch(`${site}/sitemap.xml`);
if (!sitemapResponse.ok) throw new Error(`Could not read the sitemap: HTTP ${sitemapResponse.status}`);
const live = [...(await sitemapResponse.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url);

/** URLs whose page changed between two commits. A change outside the v2 pages (layout, styles,
 * components, sidebar) can touch every page, so it submits the whole sitemap. */
function changedUrls(base, head = 'HEAD') {
  const files = execFileSync('git', ['diff', '--name-only', '--relative', base, head], { encoding: 'utf8' })
    .split('\n').filter(Boolean)
    .filter((file) => file !== 'README.md' && !file.startsWith('src/content/1.'));
  const pages = new Map(getDocPages().filter((doc) => doc.version === 'v2').map((doc) => [`src/content/v2/${doc.source}`, doc.route]));
  if (files.some((file) => !file.startsWith('src/content/v2/'))) return live;
  return files.filter((file) => pages.has(file)).map((file) => `${site}${pages.get(file)}`);
}

if (!args.includes('--all') && refs.length === 0) {
  throw new Error('Pass --all, or a base commit to compare against (and optionally a head commit).');
}
const urls = [...new Set(args.includes('--all') ? live : changedUrls(refs[0], refs[1]))]
  .filter((url) => live.includes(url));

if (urls.length === 0) {
  console.log('No live pages changed. Nothing to submit.');
} else if (dryRun) {
  console.log(urls.join('\n'));
  console.log(`${urls.length} URLs (dry run, nothing submitted)`);
} else {
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList: urls }),
  });
  if (response.status !== 200 && response.status !== 202) {
    throw new Error(`IndexNow answered HTTP ${response.status}: ${await response.text()}`);
  }
  console.log(`Submitted ${urls.length} URLs to IndexNow (HTTP ${response.status})`);
}
