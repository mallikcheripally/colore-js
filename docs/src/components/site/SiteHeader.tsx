import { ArrowUpRight } from 'lucide-react';
import Image from 'next/image';
import { siGithub, siNpm } from 'simple-icons';
import DocsSearch from '@/components/search/DocsSearch';
import HeaderSurface from './HeaderSurface';
import MobileNav from './MobileNav';
import PrimaryNavLinks from './PrimaryNavLinks';
import VersionMenu, { type VersionLinks } from './VersionMenu';
import { siteLinks } from './site-links';
import styles from './site.module.css';

const projectLinks = [
  { title: 'GitHub', href: siteLinks.github, icon: siGithub },
  { title: 'npm', href: siteLinks.npm, icon: siNpm },
];

function ExternalIcon({ icon }: { icon: typeof siGithub }) {
  return <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" fill="currentColor"><path d={icon.path} /></svg>;
}

export default function SiteHeader({ versionLinks }: { versionLinks: VersionLinks }) {
  return (
    <HeaderSurface>
      <div className={`site-container ${styles.headerInner}`}>
        <a href="/" className={styles.brand}>
          {/* The static export serves the fixed-size logo directly from public/. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/logo.png" width="29" height="29" alt="" />
          <span>Colore JS</span>
        </a>
        <nav aria-label="Primary" className={styles.primary}>
          <PrimaryNavLinks />
        </nav>
        <div className={styles.controls}>
          <DocsSearch />
          <VersionMenu links={versionLinks} />
          <nav aria-label="Project links" className={styles.projectLinks}>
            {projectLinks.map(({ title, href, icon }) => (
              <a key={title} href={href} title={title} aria-label={title} className={styles.iconLink}><ExternalIcon icon={icon} /></a>
            ))}
          </nav>
          <MobileNav versionLinks={versionLinks}>
            {projectLinks.map(({ title, href, icon }) => (
              <a key={title} href={href}>
                <ExternalIcon icon={icon} /> {title}<ArrowUpRight size={13} aria-hidden="true" />
              </a>
            ))}
          </MobileNav>
        </div>
      </div>
    </HeaderSurface>
  );
}

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`site-container ${styles.footerInner}`}>
        <div className={styles.footerMain}>
          <a href="/" className={styles.footerBrand}>
            <Image src="/img/logo.png" width={24} height={24} alt="" />
            Colore JS
          </a>
          <div className={styles.footerNavigation}>
            <nav aria-label="Documentation" className={styles.footerLinks}>
              <a href={siteLinks.docs}>Getting started</a>
              <a href="/docs/guides/check-color-contrast">Guides</a>
              <a href="/docs/api/overview">API reference</a>
              <a href="/docs/comparison">Comparison</a>
            </nav>
            <nav aria-label="Tools" className={styles.footerLinks}>
              <a href={siteLinks.playground}>Theme generator</a>
              <a href={siteLinks.palette}>Palette generator</a>
            </nav>
            <nav aria-label="Project links" className={styles.footerLinks}>
              {projectLinks.map(({ title, href }) => (
                <a key={title} href={href}>{title}<ArrowUpRight size={12} aria-hidden="true" /></a>
              ))}
            </nav>
          </div>
        </div>
        <div className={styles.footerMeta}>
          <a href="/license.txt" className={styles.footerLicense}>MIT License</a>
          <p className={styles.footerCredit}>
            Built by <a href={siteLinks.portfolio}>Mallik Cheripally <ArrowUpRight size={12} aria-hidden="true" /></a>
          </p>
        </div>
      </div>
    </footer>
  );
}
