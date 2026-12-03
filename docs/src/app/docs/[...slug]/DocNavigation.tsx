'use client';

import { ChevronDown, ListTree, PanelLeft, X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

import { OutlineLinks, type Heading } from './PageOutline';
import styles from './docs.module.css';

function NavigationSheet({ title, sections, children }: {
  title: string;
  sections?: boolean;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const id = useId();
  const Icon = sections ? ListTree : PanelLeft;
  const breakpoint = sections ? 1120 : 740;

  useEffect(() => {
    const media = window.matchMedia(`(max-width: ${breakpoint}px)`);
    function closeOnResize() {
      if (!media.matches) dialog.current?.close();
    }

    media.addEventListener('change', closeOnResize);
    return () => media.removeEventListener('change', closeOnResize);
  }, [breakpoint]);

  return (
    <>
      <button
        type="button"
        className={sections ? styles.sectionsButton : styles.browseButton}
        aria-haspopup="dialog"
        aria-controls={id}
        onClick={() => dialog.current?.showModal()}
      >
        <Icon size={16} aria-hidden="true" />
        {title}
        <ChevronDown className={styles.controlChevron} size={14} aria-hidden="true" />
      </button>
      <dialog
        id={id}
        ref={dialog}
        className={styles.docSheet}
        data-navigation-sheet
        aria-labelledby={`${id}-title`}
        onPointerDown={(event) => { pressedBackdrop.current = event.target === event.currentTarget; }}
        onClick={(event) => {
          if (event.target === event.currentTarget && pressedBackdrop.current) {
            dialog.current?.close();
          } else if (
            event.target instanceof Element && event.target.closest('a[href]') &&
            !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
          ) {
            dialog.current?.close();
          }
        }}
      >
        <header className={styles.sheetHeader}>
          <h2 id={`${id}-title`}>{title}</h2>
          <button type="button" aria-label={`Close ${title.toLowerCase()}`} onClick={() => dialog.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>
        <nav className={`${sections ? styles.sheetOutline : styles.sheetPages} scrollbar`} aria-label={sections ? 'On this page' : 'Documentation pages'}>
          {children}
        </nav>
      </dialog>
    </>
  );
}

export default function DocNavigation({ headings, pages }: { headings: Heading[]; pages: ReactNode }) {
  return (
    <div className={styles.docControls} data-search-ignore>
      <NavigationSheet title="Browse docs">{pages}</NavigationSheet>
      {headings.length > 0 && (
        <NavigationSheet title="On this page" sections><OutlineLinks headings={headings} /></NavigationSheet>
      )}
    </div>
  );
}
