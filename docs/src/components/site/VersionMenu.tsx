'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { Check, ChevronDown } from 'lucide-react';
import versions from '@/content/versions.json';
import { siteLinks } from './site-links';
import styles from './site.module.css';

export type VersionLinks = Record<string, Record<string, string>>;

const entries = versions.map(({ id, label, segment }) => ({
  id,
  title: `v${label}`,
  segment,
  href: segment ? `/docs/${segment}/introduction` : siteLinks.current,
}));
const defaultVersion = entries.find(({ segment }) => !segment) ?? entries[0];

export default function VersionMenu({ links, inSheet = false }: { links: VersionLinks; inSheet?: boolean }) {
  const pathname = usePathname().replace(/\/$/, '') || '/';
  const active = entries.find(({ segment }) => segment && (
    pathname === `/docs/${segment}` || pathname.startsWith(`/docs/${segment}/`)
  )) ?? defaultVersion;
  const disclosure = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const menu = disclosure.current;
    if (menu) menu.open = false;
    if (inSheet) return;

    function closeOutside(event: PointerEvent) {
      if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) {
        menu.open = false;
      }
    }

    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [inSheet, pathname]);

  return (
    <details className={inSheet ? styles.sheetVersionMenu : styles.versionMenu} ref={disclosure} onKeyDown={(event) => {
      if (event.key === 'Escape' && disclosure.current?.open) {
        event.preventDefault();
        event.stopPropagation();
        disclosure.current.open = false;
        disclosure.current.querySelector('summary')?.focus();
      }
    }}>
      <summary className={styles.versionTrigger} aria-label={`Documentation version, ${active.title}`}>
        {inSheet && <span className={styles.sheetVersionLabel}>Docs version</span>}
        <span>{active.title}</span><ChevronDown aria-hidden="true" size={14} />
      </summary>
      <ul className={`${styles.popover} scrollbar`} aria-label="Documentation versions">
        {entries.map((version) => (
          <li key={version.id}>
            <a href={links[pathname]?.[version.id] ?? version.href} aria-current={version.id === active.id ? 'page' : undefined}>
              <strong>{version.title}</strong>
              <span className={styles.versionStatus}>
                {version.id === defaultVersion.id && <span className={styles.currentVersion}>Current</span>}
                {version.id === active.id && <Check aria-hidden="true" size={15} />}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
