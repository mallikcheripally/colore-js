'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import styles from './site.module.css';

export default function HeaderSurface({ children }: { children: ReactNode }) {
  const isHome = usePathname() === '/';
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!isHome) return;

    function updateSurface() {
      setScrolled(window.scrollY > 16);
    }

    updateSurface();
    window.addEventListener('scroll', updateSurface, { passive: true });
    return () => window.removeEventListener('scroll', updateSurface);
  }, [isHome]);

  const surface = isHome && !scrolled ? 'hero' : 'solid';
  return <header className={styles.header} data-surface={surface}>{children}</header>;
}
