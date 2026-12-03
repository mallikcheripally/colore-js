'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type MouseEvent, type RefObject } from 'react';
import { Check, ChevronDown, Copy, Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import { serializePalette, type NamedPalette, type PaletteColor, type PaletteExportFormat } from './palette-exports';
import styles from './PaletteCollections.module.css';

type Format = PaletteExportFormat;
type ExportFile = ReturnType<typeof serializePalette>;
type Feedback = { file: ExportFile; message: string };
type ColorGroup = { id: string; name: string; colors: PaletteColor[] };
type Confirmation = { action: 'clear' | 'delete'; paletteId: string };

type Props = {
  dialog: RefObject<HTMLDialogElement | null>;
  palette: NamedPalette;
  palettes: NamedPalette[];
  libraryCount: number;
  includedCount: number;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onRemove: (familyId: string, shade?: number) => void;
  onAddAll: () => void;
  onClear: () => void;
};

const formats = [
  { id: 'css', label: 'CSS' },
  { id: 'tailwind', label: 'Tailwind v4' },
  { id: 'json', label: 'JSON' },
] as const;

function paletteName(name: string) {
  return name.trim() || 'Untitled palette';
}

export function hitsBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

function groupColors(colors: PaletteColor[]) {
  const groups = new Map<string, ColorGroup>();
  for (const color of colors) {
    const group = groups.get(color.familyId);
    if (group) group.colors.push(color);
    else groups.set(color.familyId, { id: color.familyId, name: color.familyName, colors: [color] });
  }
  for (const group of groups.values()) group.colors.sort((left, right) => left.shade - right.shade);
  return [...groups.values()];
}

export default function PaletteCollections({
  dialog, palette, palettes, libraryCount, includedCount, onSelect, onCreate, onRename, onDelete, onRemove, onAddAll, onClear,
}: Props) {
  const formatName = useId();
  const selectorId = useId();
  const nameId = useId();
  const colorsId = useId();
  const exportId = useId();
  const confirmTitle = useId();
  const confirmDescription = useId();
  const [format, setFormat] = useState<Format>('css');
  const [includePaletteName, setIncludePaletteName] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>();
  const [confirmation, setConfirmation] = useState<Confirmation>();
  const [draftName, setDraftName] = useState<string | null>(null);
  const palettePicker = useRef<HTMLSelectElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const renameTrigger = useRef<HTMLButtonElement>(null);
  const confirmationDialog = useRef<HTMLDialogElement>(null);
  const pointerStartedOutside = useRef(false);
  const colorsHeading = useRef<HTMLHeadingElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const preview = useRef<HTMLTextAreaElement>(null);
  const groups = useMemo(() => groupColors(palette.colors), [palette.colors]);
  const exported = useMemo(
    () => serializePalette({ ...palette, name: paletteName(palette.name) }, format, includePaletteName),
    [palette, format, includePaletteName],
  );
  const formatLabel = formats.find(option => option.id === format)?.label ?? format;
  const colorCount = palette.colors.length;
  const canAddAll = includedCount < libraryCount;
  const countLabel = colorCount.toLocaleString('en-US');
  const libraryTotal = libraryCount.toLocaleString('en-US');
  const activeName = paletteName(palette.name);
  const clearing = confirmation?.action === 'clear';
  const status = feedback?.file === exported ? feedback.message : '';

  useEffect(() => {
    const element = dialog.current;
    function reset() {
      confirmationDialog.current?.close();
      setDraftName(null);
    }
    element?.addEventListener('close', reset);
    return () => element?.removeEventListener('close', reset);
  }, [dialog]);

  function editName(name: string) {
    setDraftName(name);
    requestAnimationFrame(() => {
      nameInput.current?.focus();
      nameInput.current?.select();
    });
  }

  function finishName() {
    setDraftName(null);
    requestAnimationFrame(() => renameTrigger.current?.focus({ preventScroll: true }));
  }

  function rename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draftName !== null) onRename(paletteName(draftName));
    finishName();
  }

  function askConfirmation(action: Confirmation['action']) {
    setConfirmation({ action, paletteId: palette.id });
    requestAnimationFrame(() => {
      if (dialog.current?.open) confirmationDialog.current?.showModal();
    });
  }

  function confirmChange() {
    confirmationDialog.current?.close();
    if (confirmation?.paletteId !== palette.id) return;
    if (confirmation.action === 'delete') {
      if (palettes.length < 2) return;
      onDelete();
      setDraftName(null);
      palettePicker.current?.focus({ preventScroll: true });
    } else {
      onClear();
      colorsHeading.current?.focus({ preventScroll: true });
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(exported.content);
      setFeedback({ file: exported, message: `${formatLabel} copied` });
      trackEvent('copy_palette_export', { format });
    } catch {
      if (preview.current?.value === exported.content && dialog.current?.open) {
        preview.current.focus();
        preview.current.select();
      }
      setFeedback({ file: exported, message: 'Clipboard unavailable. Copy the selected code.' });
    }
  }

  function download() {
    try {
      const objectUrl = URL.createObjectURL(new Blob([exported.content], { type: exported.mimeType }));
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = exported.filename;
      (dialog.current ?? document.body).append(link);
      try {
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
      setFeedback({ file: exported, message: 'Download started' });
    } catch {
      setFeedback({ file: exported, message: 'Download unavailable. Copy the export instead.' });
    }
  }

  function remove(event: MouseEvent<HTMLButtonElement>, familyId: string, shade?: number) {
    const controls = Array.from(list.current?.querySelectorAll<HTMLButtonElement>('button[data-remove-family]') ?? []);
    const index = controls.indexOf(event.currentTarget);
    const inFocusOrder = [...controls.slice(index + 1), ...controls.slice(0, index).reverse()];
    const candidates = shade === undefined
      ? inFocusOrder.filter(control => control.dataset.removeFamily !== familyId)
      : inFocusOrder;
    onRemove(familyId, shade);
    requestAnimationFrame(() => {
      const next = candidates.find(control => control.isConnected) ?? colorsHeading.current;
      next?.focus({ preventScroll: true });
    });
  }

  return (
    <div className={styles.panel} data-populated={colorCount > 0 || undefined}>
      <header className={styles.header}>
        <h2 id="palette-collections-title">Saved palettes</h2>
        <div className={styles.picker}>
          <label className={styles.visuallyHidden} htmlFor={selectorId}>Palette</label>
          <select ref={palettePicker} id={selectorId} value={palette.id} onChange={event => {
            setDraftName(null);
            onSelect(event.currentTarget.value);
          }}>
            {palettes.map(entry => <option key={entry.id} value={entry.id}>{paletteName(entry.name)}</option>)}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </div>
        <button type="button" className={`${styles.secondary} ${styles.newPalette}`} onClick={() => {
          onCreate();
          editName('');
        }}><Plus size={15} aria-hidden="true" />New palette</button>
        <button type="button" className={`${styles.iconButton} ${styles.close}`} aria-label="Close saved palettes" onClick={() => dialog.current?.close()}>
          <X size={19} aria-hidden="true" />
        </button>
      </header>
      <div className={`${styles.scroller} scrollbar`}>
        <div className={styles.paletteIdentity}>
          {draftName === null ? (
            <>
              <h3 title={activeName}>{activeName}</h3>
              <div className={styles.identityActions}>
                <button ref={renameTrigger} type="button" className={styles.quiet} aria-label="Rename palette" title="Rename palette" onClick={() => editName(palette.name)}>
                  <Pencil size={14} aria-hidden="true" /><span>Rename</span>
                </button>
                {palettes.length > 1 && (
                  <button type="button" className={`${styles.quiet} ${styles.deleteButton}`} aria-label="Delete palette" title="Delete palette" onClick={() => askConfirmation('delete')}>
                    <Trash2 size={14} aria-hidden="true" /><span>Delete palette</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <form className={styles.rename} onSubmit={rename} onKeyDown={event => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              finishName();
            }}>
              <label htmlFor={nameId} className={styles.visuallyHidden}>Palette name</label>
              <input ref={nameInput} id={nameId} type="text" value={draftName} placeholder="Untitled palette" spellCheck={false} onChange={event => setDraftName(event.currentTarget.value)} />
              <button type="submit" className={styles.secondary}><Check size={15} aria-hidden="true" />Save name</button>
              <button type="button" className={styles.iconButton} aria-label="Cancel rename" onClick={finishName}><X size={16} aria-hidden="true" /></button>
            </form>
          )}
        </div>
        <div className={styles.workspace}>
          <section className={styles.colors} aria-labelledby={colorsId}>
            <div className={styles.sectionHeader}>
              <div className={styles.countedTitle}>
                <h4 ref={colorsHeading} id={colorsId} tabIndex={-1}>Colors</h4>
                <span className={styles.colorCount} aria-hidden="true">{countLabel}</span>
                <span className={styles.visuallyHidden} role="status">{countLabel} saved {colorCount === 1 ? 'color' : 'colors'}</span>
              </div>
              <div className={styles.bulkActions}>
                {colorCount > 0 && <button type="button" className={styles.quiet} onClick={() => askConfirmation('clear')}>Remove all</button>}
                <button type="button" className={styles.secondary} aria-disabled={!canAddAll} onClick={() => {
                  if (canAddAll) onAddAll();
                }}>{canAddAll ? `Add all ${libraryTotal} colors` : `All ${libraryTotal} added`}</button>
              </div>
            </div>
            {groups.length > 0 && (
              <ul className={`${styles.families} scrollbar`} ref={list}>
                {groups.map(group => (
                  <li className={styles.family} key={group.id}>
                    <div className={styles.familyHeader}>
                      <h5>{group.name}</h5>
                      <button type="button" className={styles.removeFamily} aria-label={`Remove all ${group.name} colors`} data-remove-family={group.id} onClick={event => remove(event, group.id)}>Remove family</button>
                    </div>
                    <ul className={styles.swatches} aria-label={`${group.name} shades`}>
                      {group.colors.map(({ shade, hex }) => (
                        <li key={shade}>
                          <button type="button" className={styles.swatch} data-remove-family={group.id} aria-label={`Remove ${group.name} ${shade}, ${hex}`} title={`${group.name} ${shade} · ${hex}`} onClick={event => remove(event, group.id, shade)}>
                            <span className={styles.colorChip} style={{ backgroundColor: hex }} aria-hidden="true" />
                            <span>{shade}</span>
                            <X size={12} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className={styles.export} aria-labelledby={exportId}>
            <div className={styles.sectionHeader}>
              <h4 id={exportId}>Export preview</h4>
              <label className={styles.exportNameOption}>
                <input type="checkbox" checked={includePaletteName} onChange={event => setIncludePaletteName(event.currentTarget.checked)} />
                Include palette name
              </label>
            </div>
            {colorCount ? (
              <>
                <p className={styles.filename} title={exported.filename}>{exported.filename}</p>
                <textarea ref={preview} className={`${styles.code} scrollbar`} aria-label={`${formatLabel} export preview`} value={exported.content} spellCheck={false} readOnly wrap="off" />
              </>
            ) : <p className={styles.empty}>Add colors to preview the export.</p>}
          </section>
        </div>
      </div>
      <footer className={styles.footer}>
        <span className={styles.feedback} role="status">{status}</span>
        <fieldset className={styles.format}>
          <legend className={styles.visuallyHidden}>Export format</legend>
          {formats.map(option => (
            <label key={option.id}>
              <input type="radio" name={formatName} value={option.id} checked={format === option.id} onChange={() => setFormat(option.id)} />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.exportActions}>
          <button type="button" className={styles.secondary} disabled={!colorCount} onClick={copy}><Copy size={15} aria-hidden="true" />Copy {formatLabel}</button>
          <button type="button" className={styles.primary} disabled={!colorCount} onClick={download}><Download size={15} aria-hidden="true" />Download</button>
        </div>
      </footer>
      <dialog
        ref={confirmationDialog}
        className={styles.confirmationDialog}
        aria-labelledby={confirmTitle}
        aria-describedby={confirmDescription}
        onPointerDown={event => { pointerStartedOutside.current = hitsBackdrop(event); }}
        onPointerCancel={() => { pointerStartedOutside.current = false; }}
        onClick={event => {
          if (pointerStartedOutside.current && hitsBackdrop(event)) event.currentTarget.close();
          pointerStartedOutside.current = false;
        }}
      >
        <div className={styles.confirmationMark}><Trash2 size={20} aria-hidden="true" /></div>
        <h3 id={confirmTitle}>{clearing ? 'Remove all colors?' : 'Delete palette?'}</h3>
        <p id={confirmDescription}>
          {clearing
            ? <>Remove {countLabel} saved {colorCount === 1 ? 'shade' : 'shades'} from <strong>{activeName}</strong>.</>
            : <>Delete <strong>{activeName}</strong>{colorCount ? ` and its ${countLabel} saved ${colorCount === 1 ? 'shade' : 'shades'}` : ''}.</>}
        </p>
        <div className={styles.confirmationActions}>
          <button type="button" className={styles.secondary} autoFocus onClick={() => confirmationDialog.current?.close()}>Cancel</button>
          <button type="button" className={styles.danger} onClick={confirmChange}>{clearing ? 'Remove all colors' : 'Delete palette'}</button>
        </div>
      </dialog>
    </div>
  );
}
