import type { Metadata } from 'next';
import Link from 'next/link';

import { baseOpenGraph } from '@/lib/open-graph';

import CopyButton from '../components/home/CopyButton';
import HomeAgents from '../components/home/HomeAgents';
import HomeBento from '../components/home/HomeBento';
import SystemPreview from '../components/home/SystemPreview';
import styles from './page.module.css';

const siteUrl = 'https://colorejs.dev';
const title = 'Colore JS: TypeScript Color Library for OKLCH and Themes';
const description =
  'Zero-dependency TypeScript color library for JavaScript. Convert and mix colors in OKLCH, check WCAG and APCA contrast, and build Tailwind or shadcn/ui themes.';

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: '/' },
  openGraph: { ...baseOpenGraph, title, description, url: '/' },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Person',
      '@id': `${siteUrl}/#person`,
      name: 'Mallik Cheripally',
      url: 'https://mallikcheripally.com',
      sameAs: [
        'https://github.com/mallikcheripally',
        'https://www.npmjs.com/~mallikcheripally',
        'https://www.linkedin.com/in/mallikcheripally/',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      name: 'Colore JS',
      alternateName: ['Colore', 'colore-js'],
      url: `${siteUrl}/`,
      inLanguage: 'en-US',
      publisher: { '@id': `${siteUrl}/#person` },
    },
    {
      '@type': 'SoftwareSourceCode',
      '@id': `${siteUrl}/#software-source-code`,
      name: 'Colore',
      alternateName: ['colore-js', 'Colore JS'],
      description,
      codeRepository: 'https://github.com/mallikcheripally/colore-js',
      sameAs: [
        'https://www.npmjs.com/package/colore-js',
        'https://github.com/mallikcheripally/colore-js',
      ],
      programmingLanguage: ['JavaScript', 'TypeScript'],
      runtimePlatform: 'Node.js 20 or later',
      softwareVersion: '2.0.1',
      license: 'https://opensource.org/licenses/MIT',
      author: { '@id': `${siteUrl}/#person` },
      maintainer: { '@id': `${siteUrl}/#person` },
      datePublished: '2024-06-16',
      releaseNotes: `${siteUrl}/docs/release/v2-release-notes`,
    },
    {
      '@type': 'WebPage',
      '@id': `${siteUrl}/#webpage`,
      url: `${siteUrl}/`,
      name: title,
      isPartOf: { '@id': `${siteUrl}/#website` },
      about: { '@id': `${siteUrl}/#software-source-code` },
      inLanguage: 'en-US',
    },
  ],
};

function HeroSection() {
  return (
    <header className={styles.hero}>
      <div className="site-container">
        <div className={styles.heroInner}>
          <div>
            <p className={styles.eyebrow}>TypeScript color library</p>
            <h1 className={styles.heroTitle}>The color library that&apos;s right by default</h1>
            <p className={styles.heroSubtitle}>
              Colore is a zero-dependency TypeScript color library. Convert and mix colors in OKLCH, generate on-brand
              palettes and themes, and keep every text color readable, automatically.
            </p>
            <div className={styles.heroActions}>
              <Link className={styles.btnPrimary} href="/docs/getting-started">
                Get started
              </Link>
              <Link className={styles.btnSecondary} href="/playground">
                Try Playground
              </Link>
            </div>
            <InstallWidget />
            <div className={styles.heroMeta}>
              <span>CSS Color 4</span>
              <span>OKLCH</span>
              <span>WCAG 2 + APCA</span>
              <span>Display P3</span>
              <span>Works with AI agents</span>
              <span>Zero dependencies</span>
            </div>
          </div>
          <div className={styles.systemPreview}><SystemPreview /></div>
        </div>
      </div>
    </header>
  );
}

function InstallWidget() {
  const command = 'npm install colore-js';

  return (
    <div className={styles.installWidget}>
      <span className={styles.installPrompt} aria-hidden="true">$</span>
      <code className={styles.installCmd}>{command}</code>
      <CopyButton text={command} label="Copy install command" />
    </div>
  );
}

export default function Home() {
  return (
    <main id="main-content" className={styles.home}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replaceAll('<', '\\u003c') }} />
      <HeroSection />
      <HomeBento actionClassName={styles.btnPrimary} install={<InstallWidget />}>
        <HomeAgents />
      </HomeBento>
    </main>
  );
}
