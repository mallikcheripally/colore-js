import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import matter from 'gray-matter';
import { cache } from 'react';

import sidebars from '../content/sidebars.json' with { type: 'json' };
import versions from '../content/versions.json' with { type: 'json' };

const contentDir = path.join(process.cwd(), 'src', 'content');
const base = '/docs';
const sourceExtension = /\.mdx?$/i;
const snapshots = new Map(versions.map(({ id, snapshot }) => [id, snapshot ?? id]));

/** @typedef {(typeof versions)[number]['id']} VersionId */
/** @typedef {string | {label: string, items: SidebarItem[]}} SidebarItem */
/** @typedef {{id: string, route: string, version: VersionId, title: string, sidebarLabel: string, seoTitle: string, description: string, keywords: string[], source: string, file: string}} DocPage */

/** @type {{pages: DocPage[], byRoute: Map<string, DocPage>, byVersion: Record<VersionId, Map<string, DocPage>>} | undefined} */
let saved;

/** @param {VersionId} version @param {string} source */
function readDocSource(version, source) {
  return matter(readFileSync(path.join(contentDir, snapshots.get(version) ?? version, source), 'utf8'));
}

function readDocs() {
  /** @type {DocPage[]} */
  const pages = [];
  /** @type {Record<VersionId, Map<string, DocPage>>} */
  const byVersion = {};
  const byRoute = new Map();

  for (const version of versions) {
    const versionId = version.id;
    const versionPages = new Map();
    byVersion[versionId] = versionPages;
    const folder = path.join(contentDir, version.snapshot ?? versionId);
    const prefix = version.segment ? `${base}/${version.segment}` : base;
    const files = readdirSync(folder, { recursive: true }).filter((file) => sourceExtension.test(file)).sort();
    for (const file of files) {
      const source = file.split(path.sep).join('/');
      const { content, data } = readDocSource(versionId, source);
      const stem = path.posix.basename(source, path.posix.extname(source));
      const id = path.posix.join(path.posix.dirname(source), String(data.id ?? stem));
      // Keep the audit page's original public URL.
      const slug = data.slug ?? (id === 'api/audit/audit' ? 'api/audit' : id);
      const route = `${prefix}/${String(slug).replace(/^\/+|\/+$/g, '')}`;
      const title = String(data.title ?? content.match(/^# (.+)$/m)?.[1] ?? stem);
      const doc = { id, route, version: versionId, source, ...pageFields(data, title), file: content };
      if (versionPages.has(id) || byRoute.has(route)) {
        throw new Error(`Duplicate documentation route or ID: ${versionId} ${id} → ${route}`);
      }
      versionPages.set(id, doc);
      byRoute.set(route, doc);
      pages.push(doc);
    }
  }

  return { pages, byRoute, byVersion };
}

const readDevelopmentDocs = cache(readDocs);

function loadDocs() {
  // Cache development docs per request so the next request sees MDX edits.
  if (process.env.NODE_ENV === 'development') return readDevelopmentDocs();
  return saved ??= readDocs();
}

/**
 * The front matter can give the page, sidebar, and search results separate titles.
 * @param {Record<string, unknown>} data
 * @param {string} fallbackTitle
 */
function pageFields(data, fallbackTitle) {
  const title = String(data.title ?? fallbackTitle);
  return {
    title,
    sidebarLabel: String(data.sidebar_label ?? title),
    seoTitle: String(data.seo_title ?? title),
    description: String(data.description ?? ''),
    keywords: Array.isArray(data.keywords) ? data.keywords.map(String) : [],
  };
}

export function getDocPages() {
  return loadDocs().pages;
}

/** @param {string} route */
export function getDoc(route) {
  return loadDocs().byRoute.get(route.replace(/\/$/, ''));
}

/** @param {VersionId} version */
export function getSidebar(version) {
  return sidebars[snapshots.get(version) ?? version];
}

/**
 * @param {VersionId} version
 * @param {string} id
 */
export function getDocById(version, id) {
  return loadDocs().byVersion[version]?.get(id);
}

/**
 * @param {VersionId} version
 * @param {readonly SidebarItem[]} [items]
 * @param {string[]} [parents]
 * @returns {{doc: DocPage, parents: string[]}[]}
 */
export function getSidebarPages(version, items = getSidebar(version), parents = []) {
  return items.flatMap((item) => {
    if (typeof item === 'string') {
      const doc = getDocById(version, item);
      if (!doc) throw new Error(`Unknown sidebar document: ${version} ${item}`);
      return [{ doc, parents }];
    }
    return getSidebarPages(version, item.items, [...parents, item.label]);
  });
}

/**
 * @param {string} route
 * @param {VersionId} version
 */
export function getVersionLink(route, version) {
  const doc = loadDocs().byRoute.get(route.replace(/\/$/, ''));
  const fallback = getDocById(version, 'getting-started')?.route
    ?? getDocById(version, 'introduction')?.route
    ?? '/docs/getting-started';
  if (!doc) return fallback;
  if (doc.version === version) return doc.route;
  const equivalentId = version === 'v2' && doc.id.startsWith('getting-started/') ? 'getting-started' : doc.id;
  const equivalent = getDocById(version, equivalentId)
    ?? (doc.id === 'getting-started' ? getDocById(version, 'getting-started/installation') : undefined);
  if (equivalent) return equivalent.route;
  return version === 'v2' && doc.id.startsWith('api/') ? '/docs/api/overview' : fallback;
}

export function getVersionLinks() {
  return Object.fromEntries(getDocPages().map(({ route }) => [
    route,
    Object.fromEntries(versions.map(({ id }) => [id, getVersionLink(route, id)])),
  ]));
}

/**
 * Resolve relative links from the source file to support custom public slugs.
 * @param {DocPage} doc
 * @param {string} href
 */
export function resolveDocHref(doc, href) {
  if (href.startsWith('/') || href.startsWith('#') || /^[a-z][a-z\d+.-]*:/i.test(href)) return href;

  const match = /^([^?#]+)(.*)$/.exec(href);
  if (!match) return href;
  const [, pathname, fragment] = match;
  const source = path.posix.normalize(path.posix.join(path.posix.dirname(doc.source), pathname)).replace(sourceExtension, '');
  const target = getDocById(doc.version, source) ?? getDocPages().find((entry) =>
    entry.version === doc.version && entry.source.replace(sourceExtension, '') === source);
  if (target) return target.route + fragment;

  // Fall back to resolving against the public route for links written as slugs.
  const fallback = new URL(pathname.replace(sourceExtension, ''), `https://colorejs.dev${doc.route}`).pathname;
  return fallback + fragment;
}
