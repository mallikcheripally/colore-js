import type MiniSearch from "minisearch";
import versions from "@/content/versions.json";
import indexConfig from "./search-config.json";

type SearchRecord = {
  title: string;
  heading: string;
  url: string;
  excerpt: string;
};

type SearchIndex = MiniSearch<SearchRecord>;

const indexes = new Map<string, Promise<SearchIndex>>();

export const searchVersions = versions;
export const defaultSearchVersion = versions.find(({ segment }) => !segment)!.id;

export function searchVersionForPath(pathname: string) {
  const [, root, segment] = pathname.split("/");
  return (root === "docs" && versions.find((version) => version.segment && version.segment === segment)?.id)
    || defaultSearchVersion;
}

export function loadSearchIndex(version: string) {
  let stored = indexes.get(version);
  if (!stored) {
    stored = Promise.all([fetch(`/search-index/${encodeURIComponent(version)}.json`), import("minisearch")])
      .then(async ([response, { default: SearchEngine }]) => {
        if (!response.ok) throw new Error("Search index could not be loaded");
        return SearchEngine.loadJSON<SearchRecord>(await response.text(), indexConfig);
      })
      .catch((error: unknown) => {
        indexes.delete(version);
        throw error;
      });
    indexes.set(version, stored);
  }
  return stored;
}

export function searchEntries(index: SearchIndex, input: string): SearchRecord[] {
  const terms = (input.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 12);
  if (!terms.length) return [];

  // Rank spaced API names like "hex to rgb" ahead of general matches.
  const exactName = terms.length > 1 ? index.search(terms.join(""), { fields: ["key"] }) : [];
  const matches = index.search(terms.join(" "), {
    boost: { key: 18, primary: 9, page: 2 },
    combineWith: "AND",
    prefix: (term, i, tokens) => term.length > 1 && i === tokens.length - 1,
    fuzzy: (term) => term.length > 3 ? 1 : false,
  });

  const counts = new Map<string, number>();
  const seen = new Set<string>();
  const entries: SearchRecord[] = [];
  for (const { url, title, heading, excerpt } of [...exactName, ...matches]) {
    const page = url.split("#")[0];
    const count = counts.get(page) ?? 0;
    if (count >= 3 || seen.has(url)) continue;

    counts.set(page, count + 1);
    seen.add(url);
    entries.push({ url, title, heading, excerpt });
    if (entries.length >= 12) break;
  }

  return entries;
}
