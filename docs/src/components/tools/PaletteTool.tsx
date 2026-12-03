'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ChevronRight, Copy, Ellipsis, Layers2, Minus, Pencil, Plus, Share2, Trash2, X } from 'lucide-react';
import { Color } from '@colore/core/Color';
import { RAMP_SHADES } from '@colore/palette/ramp';
import { siteLinks } from '@/components/site/site-links';
import PaletteCollections, { hitsBackdrop } from './PaletteCollections';
import collectionStyles from './PaletteCollections.module.css';
import ToolCodeView from './ToolCodeView';
import ToolUsage from './ToolUsage';
import { paletteColorKey, type PaletteColor } from './palette-exports';
import { usePaletteWorkspace, type CustomColor } from './palette-workspace';
import { normalizeSeed, toolHref } from './tool-state';
import styles from './PaletteTool.module.css';

const GROUPS = [
  {
    id: 'warm', label: 'Reds & yellows', colors: [
      ['Brick', '#A13F3C'], ['Red', '#DC2626'], ['Vermilion', '#D64A32'],
      ['Terracotta', '#BD6047'], ['Ochre', '#C4862F'], ['Saffron', '#E5C24B'],
    ],
  },
  {
    id: 'green', label: 'Greens', colors: [
      ['Olive', '#758047'], ['Fern', '#58824E'], ['Pine', '#2D5B4C'],
      ['Mint', '#64C7AA'], ['Jade', '#1F9B76'], ['Juniper', '#2D7C6D'],
    ],
  },
  {
    id: 'blue', label: 'Cyans & blues', colors: [
      ['Lagoon', '#287E8A'], ['Cerulean', '#208FBB'], ['Sky', '#62A7D1'],
      ['Navy', '#273857'], ['Cobalt', '#365CBA'], ['Sapphire', '#38478C'],
    ],
  },
  {
    id: 'violet', label: 'Violets & pinks', colors: [
      ['Indigo', '#635CCA'], ['Iris', '#7F65AE'], ['Lilac', '#AF91D6'],
      ['Orchid', '#B652A1'], ['Mulberry', '#7F205E'], ['Burgundy', '#78324E'], ['Rose', '#C55778'],
    ],
  },
  {
    id: 'brown', label: 'Browns', colors: [
      ['Chestnut', '#A36644'], ['Walnut', '#754A30'], ['Espresso', '#482F29'],
    ],
  },
  {
    id: 'neutral', label: 'Neutrals', colors: [
      ['Ink', '#20252F'], ['Graphite', '#41444A'], ['Pewter', '#737984'],
      ['Stone', '#91877D'], ['Sand', '#AC9984'], ['Porcelain', '#E5DED0'],
    ],
  },
] as const;

type Group = (typeof GROUPS)[number]['id'];
type Shade = (typeof RAMP_SHADES)[number];
type Step = { shade: Shade; hex: string };
type Family = { id: string; name: string; seed: string; seedShade: Shade; steps: Step[] };
type Selection = { family: string; shade: Shade };
type CopyLabel = 'Hex' | 'RGB' | 'OKLCH' | 'OKLab' | 'Link';
type CopyFeedback = { label: CopyLabel; value: string; copied: boolean };

const MOBILE_INSPECTOR = '(max-width: 56rem)';

function tailwindTheme(family: Family) {
  const name = family.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand';
  const lines = family.steps.map(({ shade, hex }) => `  --color-${name}-${shade}: ${hex.toLowerCase()};`);
  return ['@theme {', ...lines, '}'].join('\n');
}

function makeFamily(id: string, name: string, seed: string): Family {
  const hexSeed = seed.toUpperCase();
  const steps = new Color(hexSeed).palette().map((color, index) => ({
    shade: RAMP_SHADES[index],
    hex: color.hex().toUpperCase(),
  }));
  const seedShade = steps.find(({ hex }) => hex === hexSeed)?.shade ?? 500;
  return { id, name, seed: hexSeed, seedShade, steps };
}

const LIBRARY = GROUPS.map(({ id, label, colors }) => ({
  id,
  label,
  families: colors.map(([name, seed]) => makeFamily(name.toLowerCase(), name, seed)),
}));
const FAMILIES = LIBRARY.flatMap(({ families }) => families);
const DEFAULT_FAMILY = FAMILIES.find(({ id }) => id === 'burgundy') ?? FAMILIES[0];
const DEFAULT_SELECTION: Selection = { family: DEFAULT_FAMILY.id, shade: DEFAULT_FAMILY.seedShade };

function makeCustomFamily(hex: string, name = `Custom ${hex.toUpperCase()}`) {
  return makeFamily(`custom-${hex.slice(1).toLowerCase()}`, name, hex);
}

function collectedShade(family: Family, step: Step): PaletteColor {
  return { familyId: family.id, familyName: family.name, shade: step.shade, hex: step.hex };
}

function collectedScale(family: Family) {
  return family.steps.map(step => collectedShade(family, step));
}

const LIBRARY_COLORS = FAMILIES.flatMap(collectedScale);

function findStep(family: Family, shade: Shade) {
  return family.steps.find(step => step.shade === shade) ?? family.steps[0];
}

function paletteHref(family: Family, shade: Shade) {
  const query = family.id.startsWith('custom-')
    ? new URLSearchParams({ seed: family.seed.toLowerCase() })
    : new URLSearchParams({ color: family.id });
  query.set('shade', String(shade));
  return `${siteLinks.palette}?${query}`;
}

function seekShade(event: KeyboardEvent<HTMLButtonElement>, index: number) {
  const end = RAMP_SHADES.length - 1;
  switch (event.key) {
    case 'ArrowLeft': return Math.max(index - 1, 0);
    case 'ArrowRight': return Math.min(index + 1, end);
    case 'Home': return 0;
    case 'End': return end;
    default: return null;
  }
}

function CustomScaleActions({ family, onRename, onRemove }: {
  family: Family;
  onRename: (name: string) => void;
  onRemove: (fromKeyboard: boolean) => void;
}) {
  const [mode, setMode] = useState<'actions' | 'rename' | null>(null);
  const [name, setName] = useState('');
  const actions = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const renameInput = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!mode) return;
    if (mode === 'rename') {
      renameInput.current?.focus();
      renameInput.current?.select();
    }
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !actions.current?.contains(event.target)) setMode(null);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [mode]);

  function close() {
    setMode(null);
    trigger.current?.focus();
  }

  return (
    <div className={styles.customActions} ref={actions} onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setMode(null);
    }} onKeyDown={event => {
      if (event.key !== 'Escape' || !mode) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    }}>
      <button ref={trigger} type="button" className={styles.customTrigger} aria-label={`Options for ${family.name}`} aria-expanded={mode !== null} aria-controls={mode ? panelId : undefined} onClick={() => setMode(mode ? null : 'actions')}>
        <Ellipsis size={16} aria-hidden="true" />
      </button>
      {mode === 'actions' && (
        <div id={panelId} className={styles.customPanel}>
          <button type="button" onClick={() => { setName(family.name); setMode('rename'); }}><Pencil size={14} aria-hidden="true" />Rename scale</button>
          <button type="button" className={styles.removeCustom} onClick={event => onRemove(event.detail === 0)}><Trash2 size={14} aria-hidden="true" />Remove custom scale</button>
        </div>
      )}
      {mode === 'rename' && (
        <form id={panelId} className={`${styles.customPanel} ${styles.renameCustom}`} onSubmit={event => {
          event.preventDefault();
          const next = name.trim();
          if (!next) return;
          onRename(next);
          close();
        }}>
          <label htmlFor={`${panelId}-name`}>Scale name</label>
          <div>
            <input ref={renameInput} id={`${panelId}-name`} value={name} onChange={event => setName(event.currentTarget.value)} maxLength={60} required />
            <button type="submit" aria-label="Save scale name" title="Save scale name" disabled={!name.trim()}><Check size={16} aria-hidden="true" /></button>
          </div>
        </form>
      )}
    </div>
  );
}

function ColorScale({ family, selection, onSelect, customActions }: {
  family: Family;
  selection: Selection;
  onSelect: (family: Family, shade: Shade, showInspector?: boolean) => void;
  customActions?: { onRename: (name: string) => void; onRemove: (fromKeyboard: boolean) => void };
}) {
  const selected = selection.family === family.id;
  const tabShade = selected ? selection.shade : family.seedShade;

  return (
    <div className={styles.family} data-selected={selected || undefined}>
      <div className={styles.familyHeading} data-custom={customActions ? true : undefined}>
        <div className={styles.familyIdentity}>
          <h3 id={`palette-family-${family.id}`} title={family.name}>{family.name}</h3>
          {family.name !== `Custom ${family.seed}` && <code>{family.seed}</code>}
        </div>
        {customActions && <CustomScaleActions family={family} {...customActions} />}
      </div>
      <div
        className={styles.scale}
        role="group"
        aria-labelledby={`palette-family-${family.id}`}
        aria-describedby="palette-scale-keys"
      >
        {family.steps.map(({ shade, hex }, index) => {
          const isBase = shade === family.seedShade;
          const active = selected && shade === selection.shade;
          return (
            <button
              key={shade}
              className={styles.swatch}
              type="button"
              style={{ backgroundColor: hex }}
              aria-label={`${family.name} ${shade}, ${hex}${isBase ? ', base color' : ''}`}
              aria-pressed={active}
              title={`${family.name} ${shade} · ${hex}${isBase ? ' · Base color' : ''}`}
              tabIndex={shade === tabShade ? 0 : -1}
              onClick={() => onSelect(family, shade, true)}
              onKeyDown={event => {
                const nextIndex = seekShade(event, index);
                if (nextIndex === null) return;
                event.preventDefault();
                onSelect(family, RAMP_SHADES[nextIndex]);
                event.currentTarget.parentElement?.querySelectorAll('button')[nextIndex]?.focus();
              }}
            >
              {isBase && <span className={styles.seedDot} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ColorSpecimen({ family, step, color, feedback, onCopy, paletteName, shadeAdded, scaleAdded, onToggleShade, onToggleScale, onOpenPalettes }: {
  family: Family;
  step: Step;
  color: Color;
  feedback: CopyFeedback | null;
  onCopy: (label: CopyLabel, value: string) => void;
  paletteName: string;
  shadeAdded: boolean;
  scaleAdded: boolean;
  onToggleShade: () => void;
  onToggleScale: () => void;
  onOpenPalettes: () => void;
}) {
  const ink = color.contrastRatio('#000') >= color.contrastRatio('#fff') ? '#000' : '#fff';
  const isBase = step.shade === family.seedShade;
  const formats = [
    ['Hex', step.hex], ['RGB', color.rgb()], ['OKLCH', color.oklch()], ['OKLab', color.oklab()],
  ] as const;

  return (
    <>
      <div className={styles.sample} style={{ backgroundColor: step.hex, color: ink }}>
        <div>
          <div className={styles.sampleName}>{family.name}</div>
          <div className={styles.sampleMeta}>
            <span>Shade {step.shade}</span>
            {isBase && <span className={styles.sampleSeed}><i aria-hidden="true" />Base color</span>}
          </div>
        </div>
        <code>{step.hex}</code>
      </div>
      <dl className={styles.formats} aria-label="Color formats">
        {formats.map(([label, value]) => {
          const copied = feedback?.label === label && feedback.value === value && feedback.copied;
          return (
            <div className={styles.format} key={label}>
              <dt>{label}</dt>
              <dd><code>{value}</code></dd>
              <button
                type="button"
                aria-label={copied ? `${label} copied` : `Copy ${label}`}
                title={copied ? 'Copied' : `Copy ${label}`}
                onClick={() => onCopy(label, value)}
              >
                {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              </button>
            </div>
          );
        })}
      </dl>
      <div className={styles.specimenFooter}>
        <span className={styles.visuallyHidden} role="status">
          {feedback?.copied && feedback.label !== 'Link' ? `${feedback.label} copied` : ''}
        </span>
        {feedback && !feedback.copied && feedback.label !== 'Link' &&
          <p className={styles.copyError} role="status">Clipboard unavailable. Select and copy the value.</p>}
        <div className={styles.collectionActions}>
          <div className={styles.paletteDestination}>
            <span>Palette</span>
            <button type="button" aria-haspopup="dialog" aria-label={`Manage palette ${paletteName}`} title={paletteName} onClick={onOpenPalettes}>
              <span>{paletteName}</span><ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className={styles.paletteEdits}>
            <button type="button" data-saved={shadeAdded || undefined} title={shadeAdded ? `Remove shade from ${paletteName}` : `Add shade to ${paletteName}`} onClick={onToggleShade}>
              {shadeAdded ? <Minus size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
              {shadeAdded ? 'Remove shade' : 'Add shade'}
            </button>
            <button type="button" data-saved={scaleAdded || undefined} title={scaleAdded ? `Remove scale from ${paletteName}` : `Add scale to ${paletteName}`} onClick={onToggleScale}>
              {scaleAdded ? <Minus size={14} aria-hidden="true" /> : <Layers2 size={14} aria-hidden="true" />}
              {scaleAdded ? 'Remove scale' : 'Add scale'}
            </button>
          </div>
        </div>
        <Link className={styles.previewLink} href={toolHref(siteLinks.playground, step.hex.toLowerCase())}>
          Preview in Playground <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </>
  );
}

export default function PaletteTool() {
  const {
    palette, palettes, customColors, rememberCustomColor, selectPalette, createPalette,
    deletePalette, renamePalette, addColors, removeColors, clearPalette, renameCustomColor, removeCustomColor,
  } = usePaletteWorkspace();
  const [group, setGroup] = useState<Group | 'all'>('all');
  const [selection, setSelection] = useState<Selection>(DEFAULT_SELECTION);
  const [draft, setDraft] = useState(DEFAULT_FAMILY.seed);
  const [draftName, setDraftName] = useState('');
  const [draftError, setDraftError] = useState(false);
  const [removedCustom, setRemovedCustom] = useState<CustomColor | null>(null);
  const [feedback, setFeedback] = useState<CopyFeedback | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const undoRemove = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const palettesDialog = useRef<HTMLDialogElement>(null);
  const backdropPressed = useRef(false);
  const customFamilies = useMemo(() => customColors.map(({ hex, name }) => makeCustomFamily(hex, name)), [customColors]);
  const family = (selection.family.startsWith('custom-') ? customFamilies : FAMILIES)
    .find(({ id }) => id === selection.family) ?? DEFAULT_FAMILY;
  const step = findStep(family, selection.shade);
  const pickerColor = normalizeSeed(draft) ?? step.hex.toLowerCase();
  const selectedColor = useMemo(() => new Color(step.hex), [step.hex]);
  const displayedGroups = group === 'all' ? LIBRARY : LIBRARY.filter(entry => entry.id === group);
  const currentShade = collectedShade(family, step);
  const currentScale = collectedScale(family);
  const allColors = useMemo(() => [...LIBRARY_COLORS, ...customFamilies.flatMap(collectedScale)], [customFamilies]);
  const selectedKeys = useMemo(() => new Set(palette.colors.map(paletteColorKey)), [palette.colors]);
  const includedCount = allColors.reduce((count, color) => count + Number(selectedKeys.has(paletteColorKey(color))), 0);
  const shadeAdded = selectedKeys.has(paletteColorKey(currentShade));
  const scaleAdded = currentScale.every(color => selectedKeys.has(paletteColorKey(color)));
  const paletteName = palette.name.trim() || 'Untitled palette';

  useEffect(() => {
    const viewport = window.matchMedia(MOBILE_INSPECTOR);
    function readLink() {
      const query = new URLSearchParams(window.location.search);
      const seed = normalizeSeed(query.get('seed') ?? '');
      const customFamily = seed ? makeCustomFamily(seed) : null;
      const named = FAMILIES.find(({ id }) => id === query.get('color'));
      const linked = named ?? customFamily ?? DEFAULT_FAMILY;
      const linkedStep = linked.steps.find(step => String(step.shade) === query.get('shade')) ?? findStep(linked, linked.seedShade);
      if (seed) rememberCustomColor(seed);
      setDraft(linkedStep.hex);
      setDraftError(false);
      setSelection({ family: linked.id, shade: linkedStep.shade });
      setFeedback(null);
    }
    function closeDesktopDialog(event: MediaQueryListEvent) {
      if (!event.matches) dialog.current?.close();
    }
    readLink();
    window.addEventListener('popstate', readLink);
    viewport.addEventListener('change', closeDesktopDialog);
    return () => {
      window.removeEventListener('popstate', readLink);
      viewport.removeEventListener('change', closeDesktopDialog);
    };
  }, [rememberCustomColor]);

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 2400);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    if (!removedCustom) return;
    const timer = window.setTimeout(() => {
      if (document.activeElement === undoRemove.current) nameInput.current?.focus({ preventScroll: true });
      setRemovedCustom(current => current === removedCustom ? null : current);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [removedCustom]);

  function inspectOnMobile() {
    if (window.matchMedia(MOBILE_INSPECTOR).matches && !dialog.current?.open) dialog.current?.showModal();
  }

  function editDraft(value: string) {
    setDraft(value);
    setDraftError(false);
  }

  function select(nextFamily: Family, shade: Shade, showInspector = false) {
    const nextStep = findStep(nextFamily, shade);
    setSelection({ family: nextFamily.id, shade: nextStep.shade });
    editDraft(nextStep.hex);
    setFeedback(null);
    const url = paletteHref(nextFamily, nextStep.shade);
    if (`${window.location.pathname}${window.location.search}` !== url) {
      window.history.replaceState(null, '', url);
    }
    if (showInspector) inspectOnMobile();
  }

  function submitCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const valid = normalizeSeed(draft);
    if (!valid) {
      setDraftError(true);
      return;
    }
    const nextFamily = makeCustomFamily(valid);
    rememberCustomColor(valid, draftName);
    setDraftName('');
    setRemovedCustom(null);
    setGroup('all');
    select(nextFamily, nextFamily.seedShade);
  }

  function removeScale(entry: Family, fromKeyboard: boolean) {
    removeCustomColor(entry.seed);
    setRemovedCustom({ hex: entry.seed, name: entry.name });
    if (selection.family === entry.id) {
      const next = customFamilies.find(candidate => candidate.id !== entry.id) ?? DEFAULT_FAMILY;
      select(next, next.seedShade);
    }
    if (fromKeyboard) requestAnimationFrame(() => undoRemove.current?.focus({ preventScroll: true }));
  }

  function restoreScale() {
    if (!removedCustom) return;
    rememberCustomColor(removedCustom.hex, removedCustom.name);
    setRemovedCustom(null);
    nameInput.current?.focus({ preventScroll: true });
  }

  async function copy(label: CopyLabel, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({ label, value, copied: true });
    } catch {
      setFeedback({ label, value, copied: false });
    }
  }

  async function shareSelection() {
    const link = new URL(paletteHref(family, step.shade), window.location.origin).href;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: `${family.name} ${step.shade} · Colore JS`, url: link });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    await copy('Link', link);
  }

  function openPalettes() {
    if (palettesDialog.current?.open) return;
    backdropPressed.current = false;
    palettesDialog.current?.showModal();
  }

  const copiedLink = feedback?.copied && feedback.label === 'Link' && feedback.value.endsWith(paletteHref(family, step.shade));
  const specimen = {
    family, step, color: selectedColor, feedback, onCopy: copy, paletteName, shadeAdded, scaleAdded,
    onToggleShade: () => shadeAdded ? removeColors(family.id, step.shade) : addColors([currentShade]),
    onToggleScale: () => scaleAdded ? removeColors(family.id) : addColors(currentScale),
    onOpenPalettes: openPalettes,
  };

  return (
    <main id="main-content" className={`site-container ${styles.page}`}>
      <header className={styles.header}>
        <div>
          <h1>Color palette generator</h1>
          <p>Type a hex color to get its 50–950 scale, or explore {FAMILIES.length} named scales. Pick any shade to copy its values or save it to a palette.</p>
        </div>
        <div className={styles.headerActions}>
          <div className={styles.shareGroup}>
            <button
              className={styles.share}
              type="button"
              onClick={shareSelection}
            >
              {copiedLink ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
              {copiedLink ? 'Link copied' : 'Share'}
            </button>
            <span className={styles.visuallyHidden} role="status">{copiedLink ? 'Palette link copied' : ''}</span>
            {feedback?.label === 'Link' && !feedback.copied &&
              <span className={styles.shareError} role="status">Copy the URL from your address bar.</span>}
          </div>
          <ToolCodeView
            getSource={() => `import { Color } from 'colore-js';\n\nconst shades = new Color('${family.seed}')\n  .palette().map(color => color.hex());`}
            apiLink={{ href: '/docs/api/operations/scales-and-palette/palette', label: 'Palette API' }}
          />
          <button className={styles.openPalettes} type="button" aria-haspopup="dialog" onClick={openPalettes}>
            <Layers2 size={16} aria-hidden="true" /> My palettes
            {palette.colors.length > 0 && <span className={styles.paletteCount} aria-hidden="true">{palette.colors.length}</span>}
          </button>
          <span className={styles.visuallyHidden} role="status">
            {palette.colors.length} {palette.colors.length === 1 ? 'shade' : 'shades'} in {paletteName}
          </span>
        </div>
      </header>

      <div className={styles.workbench}>
        <div className={styles.collection}>
          <div className={styles.toolbar}>
            <form className={styles.customForm} onSubmit={submitCustom}>
              <div>
                <label htmlFor="palette-custom-hex">Custom color</label>
                <div className={styles.customInput} data-invalid={draftError || undefined}>
                  <input
                    className={styles.picker}
                    type="color"
                    value={pickerColor}
                    aria-label="Pick a custom color"
                    onChange={event => editDraft(event.currentTarget.value.toUpperCase())}
                  />
                  <input
                    type="text"
                    id="palette-custom-hex"
                    value={draft}
                    spellCheck={false}
                    autoComplete="off"
                    aria-invalid={draftError || undefined}
                    aria-describedby={draftError ? 'palette-custom-error' : undefined}
                    onChange={event => editDraft(event.currentTarget.value)}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="palette-custom-name">Scale name</label>
                <input ref={nameInput} className={styles.scaleNameInput} type="text" id="palette-custom-name" value={draftName} placeholder="Optional" maxLength={60} autoComplete="off" onChange={event => setDraftName(event.currentTarget.value)} />
              </div>
              <button type="submit" className={styles.generate}>Generate</button>
              {draftError && <p id="palette-custom-error" role="status">Enter a 3- or 6-digit hex color.</p>}
            </form>
            <div className={styles.filters} role="group" aria-label="Filter color families">
              <button type="button" aria-pressed={group === 'all'} onClick={() => setGroup('all')}>All colors</button>
              {GROUPS.map(({ id, label }) => (
                <button type="button" key={id} aria-pressed={id === group} onClick={() => setGroup(id)}>{label}</button>
              ))}
              <span className={styles.seedLegend}><i className={styles.seedDot} aria-hidden="true" />Base color</span>
            </div>
          </div>
          <div className={styles.mobileRail}>
            <button
              className={styles.mobileInspector}
              type="button"
              aria-haspopup="dialog"
              aria-label={`Inspect ${family.name} ${step.shade}, ${step.hex}`}
              onClick={inspectOnMobile}
            >
              <span className={styles.mobileChip} style={{ backgroundColor: step.hex }} aria-hidden="true" />
              <span className={styles.mobileSelection}>{family.name} {step.shade}</span>
              <code>{step.hex}</code>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
          <p id="palette-scale-keys" className={styles.visuallyHidden}>
            Use the left and right arrows, Home, and End to select a shade.
          </p>
          <div className={styles.browse}>
            <div className={styles.shadeAxis} aria-hidden="true">
              <span className={styles.axisHeading}>Family</span>
              <div className={styles.scaleLabels}>
                {RAMP_SHADES.map(shade => (
                  <span key={shade} data-active={shade === step.shade || undefined}>{shade}</span>
                ))}
              </div>
            </div>
            {customFamilies.length > 0 && (
              <section className={styles.group} aria-labelledby="palette-group-custom">
                <div className={styles.groupHeading}><h2 id="palette-group-custom">Your scales</h2></div>
                <div className={styles.familyRows}>
                  {customFamilies.map(entry => <ColorScale
                    family={entry}
                    selection={selection}
                    onSelect={select}
                    customActions={{ onRename: name => renameCustomColor(entry.seed, name), onRemove: fromKeyboard => removeScale(entry, fromKeyboard) }}
                    key={entry.id}
                  />)}
                </div>
              </section>
            )}
            {displayedGroups.map(entry => (
              <section className={styles.group} key={entry.id} aria-labelledby={`palette-group-${entry.id}`}>
                <div className={styles.groupHeading}>
                  <h2 id={`palette-group-${entry.id}`}>{entry.label}</h2>
                </div>
                <div className={styles.familyRows}>
                  {entry.families.map(family => (
                    <ColorScale family={family} selection={selection} onSelect={select} key={family.id} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
        <aside className={styles.desktopInspector} aria-label="Selected shade">
          <ColorSpecimen {...specimen} />
        </aside>
      </div>
      <span className={styles.visuallyHidden} role="status">{removedCustom ? `${removedCustom.name} removed. Undo is available for five seconds.` : ''}</span>
      {removedCustom && <div className={styles.removedNotice}>
        <Check size={15} aria-hidden="true" />
        <span title={removedCustom.name}>{removedCustom.name} removed</span>
        <button ref={undoRemove} type="button" onClick={restoreScale}>Undo</button>
      </div>}
      <dialog className={`${styles.dialog} scrollbar`} ref={dialog} aria-label="Selected shade">
        <div className={styles.closeSlot}>
          <button className={styles.close} type="button" aria-label="Close shade details" onClick={() => dialog.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <ColorSpecimen {...specimen} />
      </dialog>
      <dialog
        className={collectionStyles.dialog}
        ref={palettesDialog}
        aria-labelledby="palette-collections-title"
        onPointerDown={event => { backdropPressed.current = hitsBackdrop(event); }}
        onPointerCancel={() => { backdropPressed.current = false; }}
        onClick={event => {
          if (backdropPressed.current && hitsBackdrop(event)) event.currentTarget.close();
          backdropPressed.current = false;
        }}
      >
        <PaletteCollections
          dialog={palettesDialog}
          palette={palette}
          palettes={palettes}
          libraryCount={allColors.length}
          includedCount={includedCount}
          onSelect={selectPalette}
          onCreate={createPalette}
          onRename={renamePalette}
          onDelete={deletePalette}
          onClear={clearPalette}
          onRemove={removeColors}
          onAddAll={() => addColors(allColors)}
        />
      </dialog>
      <ToolUsage
        id="palette-usage"
        contained={false}
        heading="How the scales are made"
        snippets={[
          { label: 'Install', code: 'npm install colore-js' },
          { label: 'Generate this scale in code', code: `import { palette } from 'colore-js/fn';\n\nconst shades = palette('${family.seed.toLowerCase()}');` },
        ]}
        output={{ label: `Tailwind CSS v4 @theme for ${family.name}`, code: tailwindTheme(family) }}
        links={[
          { href: '/docs/guides/tailwind-v4-colors', label: 'Tailwind CSS v4 colors guide' },
          { href: '/docs/api/operations/scales-and-palette/palette', label: 'palette reference' },
          { href: '/playground', label: 'Theme generator' },
        ]}
      >
        <p>
          Each scale has eleven steps named 50 to 950, the shade names Tailwind CSS uses. Colore&apos;s{' '}
          <Link href="/docs/api/operations/scales-and-palette/palette">palette</Link> function builds them in OKLCH and
          places your color at the step closest to its lightness, so the hex you typed stays in the scale unchanged.
        </p>
        <p>
          Save shades to a palette under My palettes and download it as CSS variables, a Tailwind CSS v4 @theme block
          or DTCG design tokens.
        </p>
      </ToolUsage>
    </main>
  );
}
