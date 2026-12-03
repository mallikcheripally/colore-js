'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

import styles from './docs.module.css';

export default function TableScroll({ children }: { children: ReactNode }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    const table = frame?.firstElementChild;
    if (!frame || !table) return;

    const updateScrollable = () => setScrollable(frame.scrollWidth > frame.clientWidth);
    updateScrollable();
    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(updateScrollable);
    observer.observe(frame);
    observer.observe(table);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={frameRef}
      className={`${styles.tableScroll} scrollbar`}
      role={scrollable ? 'group' : undefined}
      aria-label={scrollable ? 'Horizontally scrollable table' : undefined}
      tabIndex={scrollable ? 0 : undefined}
    >
      {children}
    </div>
  );
}
