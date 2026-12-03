'use client';

import { ArrowRight, BookOpen, PanelsTopLeft, SwatchBook } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { siteLinks } from './site-links';
import styles from './site.module.css';

const links = [
  { title: 'Documentation', description: 'Guides and API reference', href: siteLinks.docs, section: '/docs', icon: BookOpen },
  { title: 'Playground', description: 'Try color systems on real UI patterns', href: siteLinks.playground, section: siteLinks.playground, icon: PanelsTopLeft },
  { title: 'Palette', description: 'Explore and export color scales', href: siteLinks.palette, section: siteLinks.palette, icon: SwatchBook },
];

export default function PrimaryNavLinks({ showIcons = false }: { showIcons?: boolean }) {
  const pathname = usePathname().replace(/\/$/, '') || '/';

  return links.map(({ title, description, href, section, icon: Icon }) => {
    const inSection = pathname === section || pathname.startsWith(`${section}/`);

    return (
      <a key={href} href={href} aria-current={pathname === href ? 'page' : inSection ? 'location' : undefined}>
        {showIcons ? (
          <>
            <span className={styles.mobilePageIcon}><Icon size={17} strokeWidth={1.7} aria-hidden="true" /></span>
            <span className={styles.mobilePageCopy}><strong>{title}</strong><small>{description}</small></span>
            <ArrowRight size={16} aria-hidden="true" />
          </>
        ) : title}
      </a>
    );
  });
}
