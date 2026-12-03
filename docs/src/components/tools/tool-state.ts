'use client';

import { useEffect, useState } from 'react';

const DEFAULT_SEED = '#78324e';

export const PRESETS = [
  { name: 'Burgundy', color: DEFAULT_SEED },
  { name: 'Terracotta', color: '#bd6047' },
  { name: 'Ochre', color: '#c4862f' },
  { name: 'Juniper', color: '#2d7c6d' },
  { name: 'Indigo', color: '#635cca' },
];

export function normalizeSeed(value: string) {
  const hex = value.trim().replace(/^#/, '').toLowerCase();
  if (/^[\da-f]{6}$/.test(hex)) return '#' + hex;
  if (/^[\da-f]{3}$/.test(hex)) return '#' + [...hex].map(digit => digit.repeat(2)).join('');
  return null;
}

export function toolHref(path: string, seed: string) {
  return `${path}?${new URLSearchParams({ seed })}`;
}

export function updateToolQuery(name: string, value: string | null) {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  if (url.href !== window.location.href) window.history.replaceState(null, '', url);
}

export function useToolSeed() {
  const [seed, saveSeed] = useState(DEFAULT_SEED);
  const [draft, saveDraft] = useState(DEFAULT_SEED);

  useEffect(() => {
    const readSeed = () => {
      const search = new URLSearchParams(window.location.search);
      const next = normalizeSeed(search.get('seed') ?? '') ?? DEFAULT_SEED;
      saveSeed(next);
      saveDraft(next);
    };
    readSeed();
    window.addEventListener('popstate', readSeed);
    return () => window.removeEventListener('popstate', readSeed);
  }, []);

  function setSeed(value: string) {
    const next = normalizeSeed(value);
    if (!next) return;
    saveSeed(next);
    saveDraft(next);
    updateToolQuery('seed', next);
  }

  function setDraft(value: string) {
    saveDraft(value);
    const next = normalizeSeed(value);
    if (next) {
      saveSeed(next);
      updateToolQuery('seed', next);
    }
  }

  const error = normalizeSeed(draft) ? undefined : 'Enter a 3- or 6-digit hex color.';
  return { seed, draft, setDraft, setSeed, error };
}
