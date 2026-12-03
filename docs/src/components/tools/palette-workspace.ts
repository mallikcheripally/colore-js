'use client';

import { useCallback, useEffect, useState } from 'react';
import { RAMP_SHADES } from '@colore/palette/ramp';
import { paletteColorKey, type NamedPalette, type PaletteColor } from './palette-exports';
import { normalizeSeed } from './tool-state';

export type CustomColor = { hex: string; name: string };

type PaletteWorkspace = {
  activeId: string;
  palettes: NamedPalette[];
  customColors: CustomColor[];
};

type StoredWorkspace = Partial<Omit<PaletteWorkspace, 'customColors'>> & { customColors?: unknown };

const storageKey = 'colore.palette.workspace.v1';
const initialWorkspace: PaletteWorkspace = {
  activeId: 'default',
  palettes: [{ id: 'default', name: 'My palette', colors: [] }],
  customColors: [],
};

function isSavedColor(value: unknown): value is PaletteColor {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Partial<PaletteColor>;
  return typeof entry.familyId === 'string' && Boolean(entry.familyId)
    && typeof entry.familyName === 'string' && RAMP_SHADES.some(shade => shade === entry.shade)
    && typeof entry.hex === 'string' && /^#[\da-f]{6}$/i.test(entry.hex);
}

function defaultCustomName(hex: string) {
  return `Custom ${hex.toUpperCase()}`;
}

function readCustomColors(value: unknown): CustomColor[] {
  if (!Array.isArray(value)) return [];

  const colors = new Map<string, CustomColor>();
  for (const item of value as unknown[]) {
    const entry = item && typeof item === 'object' ? item as Partial<CustomColor> : null;
    const rawHex = typeof item === 'string' ? item : entry?.hex;
    const hex = typeof rawHex === 'string' ? normalizeSeed(rawHex) : null;
    if (!hex || colors.has(hex)) continue;

    const name = typeof entry?.name === 'string' ? entry.name.trim() : '';
    colors.set(hex, { hex, name: name || defaultCustomName(hex) });
  }
  return Array.from(colors.values());
}

function readWorkspace(raw: string | null): PaletteWorkspace {
  try {
    const saved = raw ? JSON.parse(raw) as StoredWorkspace : null;
    if (!saved || !Array.isArray(saved.palettes)) return initialWorkspace;

    const palettes = saved.palettes.flatMap(entry => {
      if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' || !Array.isArray(entry.colors)) return [];
      return [{ id: entry.id, name: entry.name, colors: entry.colors.filter(isSavedColor) }];
    });
    if (palettes.length === 0) return initialWorkspace;

    return {
      activeId: palettes.find(entry => entry.id === saved.activeId)?.id ?? palettes[0].id,
      palettes,
      customColors: readCustomColors(saved.customColors),
    };
  } catch {
    return initialWorkspace;
  }
}

function customFamilyId(hex: string) {
  return `custom-${hex.slice(1)}`;
}

function findSavedName(palettes: NamedPalette[], hex: string) {
  const familyId = customFamilyId(hex);
  for (const palette of palettes) {
    const name = palette.colors.find(color => color.familyId === familyId)?.familyName.trim();
    if (name) return name;
  }
  return defaultCustomName(hex);
}

function saveCustomColor(workspace: PaletteWorkspace, color: CustomColor, existing?: CustomColor): PaletteWorkspace {
  const { hex, name } = color;
  const familyId = customFamilyId(hex);
  const needsName = (saved: PaletteColor) => saved.familyId === familyId && saved.familyName !== name;

  return {
    ...workspace,
    customColors: existing
      ? workspace.customColors.map(item => item === existing ? color : item)
      : [color, ...workspace.customColors],
    palettes: workspace.palettes.map(palette => palette.colors.some(needsName)
      ? { ...palette, colors: palette.colors.map(saved => needsName(saved) ? { ...saved, familyName: name } : saved) }
      : palette),
  };
}

export function usePaletteWorkspace() {
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const [ready, setReady] = useState(false);
  const palette = workspace.palettes.find(entry => entry.id === workspace.activeId) ?? workspace.palettes[0];

  useEffect(() => {
    try {
      setWorkspace(readWorkspace(window.localStorage.getItem(storageKey)));
    } catch {
      // Keep an in-memory palette workspace when storage is blocked.
    }
    setReady(true);

    function receiveStorage(event: StorageEvent) {
      if (event.key === storageKey) setWorkspace(readWorkspace(event.newValue));
    }

    window.addEventListener('storage', receiveStorage);
    return () => window.removeEventListener('storage', receiveStorage);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(workspace));
    } catch {
      // Keep edits in memory if browser storage is blocked or full.
    }
  }, [ready, workspace]);

  const rememberCustomColor = useCallback((hex: string, name?: string) => {
    const normalized = normalizeSeed(hex);
    if (!normalized) return;

    const nextName = name?.trim();
    setWorkspace(current => {
      const existing = current.customColors.find(color => color.hex === normalized);
      if (existing && (!nextName || nextName === existing.name)) return current;
      return saveCustomColor(current, {
        hex: normalized,
        name: nextName || findSavedName(current.palettes, normalized),
      }, existing);
    });
  }, []);

  function renameCustomColor(hex: string, name: string) {
    const normalized = normalizeSeed(hex);
    const nextName = name.trim();
    if (!normalized || !nextName) return;

    setWorkspace(current => {
      const existing = current.customColors.find(color => color.hex === normalized);
      if (!existing || nextName === existing.name) return current;
      return saveCustomColor(current, { hex: normalized, name: nextName }, existing);
    });
  }

  function removeCustomColor(hex: string) {
    const normalized = normalizeSeed(hex);
    if (!normalized) return;

    setWorkspace(current => {
      const customColors = current.customColors.filter(color => color.hex !== normalized);
      if (customColors.length === current.customColors.length) return current;
      return { ...current, customColors };
    });
  }

  function editActive(change: (entry: NamedPalette) => NamedPalette) {
    setWorkspace(current => ({
      ...current,
      palettes: current.palettes.map(entry => entry.id === current.activeId ? change(entry) : entry),
    }));
  }

  function selectPalette(id: string) {
    setWorkspace(current => current.palettes.some(entry => entry.id === id) ? { ...current, activeId: id } : current);
  }

  function createPalette() {
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setWorkspace(current => ({
      ...current,
      activeId: id,
      palettes: [...current.palettes, { id, name: 'Untitled palette', colors: [] }],
    }));
  }

  function deletePalette() {
    setWorkspace(current => {
      if (current.palettes.length <= 1) return current;
      const remaining = current.palettes.filter(entry => entry.id !== current.activeId);
      return { ...current, activeId: remaining[0].id, palettes: remaining };
    });
  }

  function renamePalette(name: string) {
    editActive(entry => ({ ...entry, name }));
  }

  function addColors(colors: readonly PaletteColor[]) {
    editActive(entry => {
      const existing = new Set(entry.colors.map(paletteColorKey));
      const additions = colors.filter(color => {
        const key = paletteColorKey(color);
        if (existing.has(key)) return false;
        existing.add(key);
        return true;
      });
      return additions.length ? { ...entry, colors: [...entry.colors, ...additions] } : entry;
    });
  }

  function removeColors(familyId: string, shade?: number) {
    editActive(entry => ({
      ...entry,
      colors: entry.colors.filter(color => color.familyId !== familyId || (shade !== undefined && color.shade !== shade)),
    }));
  }

  function clearPalette() {
    editActive(entry => ({ ...entry, colors: [] }));
  }

  return {
    palette,
    palettes: workspace.palettes,
    customColors: workspace.customColors,
    rememberCustomColor,
    renameCustomColor,
    removeCustomColor,
    selectPalette,
    createPalette,
    deletePalette,
    renamePalette,
    addColors,
    removeColors,
    clearPalette,
  };
}
