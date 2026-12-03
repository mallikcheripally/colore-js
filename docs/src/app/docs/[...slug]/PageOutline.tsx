'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import styles from './docs.module.css';

export type Heading = { id: string; label: string; depth: number };

const CurrentSection = createContext<string | undefined>(undefined);

export function PageOutline({ headings, children }: { headings: Heading[]; children: ReactNode }) {
  const [activeId, setActiveId] = useState(headings[0]?.id);

  useEffect(() => {
    const sections = headings.flatMap(({ id }) => {
      const element = document.getElementById(id);
      return element ? [element] : [];
    });
    if (!sections.length) return;

    const trackedIds = new Set(sections.map(({ id }) => id));
    let frame = 0;
    let readHash = false;
    let hashPosition: number | undefined;
    let readingLine = readOffset();

    function readOffset() {
      const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      return (Number.isFinite(scrollPadding) ? scrollPadding : 0) + 12;
    }

    function update() {
      frame = 0;
      const scrollTop = window.scrollY;

      if (readHash) {
        readHash = false;
        let id = window.location.hash.slice(1);
        try {
          id = decodeURIComponent(id);
        } catch {
          // Use the raw fragment when percent decoding fails.
        }
        if (trackedIds.has(id)) {
          hashPosition = scrollTop;
          setActiveId(id);
          return;
        }
        hashPosition = undefined;
      }

      // A linked heading near the page end may never reach the reading line.
      // Keep it active until scrolling resumes.
      if (hashPosition !== undefined && Math.abs(scrollTop - hashPosition) < 1) return;
      hashPosition = undefined;

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll > 2 && scrollTop >= maxScroll - 2) {
        setActiveId(sections[sections.length - 1].id);
        return;
      }

      // Binary search relies on headings appearing in document order.
      let low = 0;
      let high = sections.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (sections[mid].getBoundingClientRect().top <= readingLine) low = mid + 1;
        else high = mid;
      }
      setActiveId(sections[Math.max(0, low - 1)].id);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function selectHash() {
      readHash = true;
      schedule();
    }

    function onResize() {
      readingLine = readOffset();
      schedule();
    }

    function onAnchorClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const link = event.target instanceof Element && event.target.closest('a[href^="#"]');
      // Clicking the current fragment can scroll without firing hashchange.
      if (link) selectHash();
    }

    selectHash();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('hashchange', selectHash);
    document.addEventListener('click', onAnchorClick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('hashchange', selectHash);
      document.removeEventListener('click', onAnchorClick);
    };
  }, [headings]);

  return <CurrentSection.Provider value={activeId}>{children}</CurrentSection.Provider>;
}

export function OutlineLinks({ headings }: { headings: Heading[] }) {
  const activeId = useContext(CurrentSection);

  return (
    <ul>
      {headings.map(({ id, label, depth }) => (
        <li key={id} className={depth === 3 ? styles.tocNested : undefined}>
          <a href={`#${id}`} aria-current={id === activeId ? 'location' : undefined}>{label}</a>
        </li>
      ))}
    </ul>
  );
}
