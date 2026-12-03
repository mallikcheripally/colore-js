'use client';

import { X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import PrimaryNavLinks from './PrimaryNavLinks';
import VersionMenu, { type VersionLinks } from './VersionMenu';
import styles from './site.module.css';

export default function MobileNav({ versionLinks, children }: { versionLinks: VersionLinks; children: ReactNode }) {
  const pathname = usePathname();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 54rem)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (!event.matches) dialog.current?.close();
    }

    mobile.addEventListener('change', closeOnDesktop);
    return () => mobile.removeEventListener('change', closeOnDesktop);
  }, []);

  return (
    <div className={styles.mobileMenu}>
      <button
        className={styles.mobileTrigger}
        type="button"
        aria-label="Open site menu"
        aria-haspopup="dialog"
        aria-controls={id}
        aria-expanded={open}
        onClick={() => {
          dialog.current?.showModal();
          setOpen(true);
        }}
      >
        <span className={styles.mobileMenuIcon} aria-hidden="true" />
      </button>
      <dialog
        id={id}
        ref={dialog}
        data-navigation-sheet
        className={styles.mobileSheet}
        aria-labelledby={`${id}-title`}
        onClose={() => setOpen(false)}
        onPointerDown={(event) => { pressedBackdrop.current = event.target === event.currentTarget; }}
        onClick={(event) => {
          if (event.target === event.currentTarget && pressedBackdrop.current) {
            event.currentTarget.close();
          } else if (
            event.target instanceof Element && event.target.closest('a[href]') &&
            !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey
          ) {
            event.currentTarget.close();
          }
        }}
      >
        <div className={styles.mobileSheetInner}>
          <div className={styles.mobileSheetHeader}>
            <h2 id={`${id}-title`}>Menu</h2>
            <button
              type="button"
              className={styles.mobileClose}
              aria-label="Close site menu"
              onClick={() => dialog.current?.close()}
            >
              <X size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          <nav className={styles.mobilePages} aria-label="Site pages">
            <PrimaryNavLinks showIcons />
          </nav>
          <VersionMenu key={String(open)} links={versionLinks} inSheet />
          <nav className={styles.mobileProjectLinks} aria-label="Project links">
            {children}
          </nav>
        </div>
      </dialog>
    </div>
  );
}
