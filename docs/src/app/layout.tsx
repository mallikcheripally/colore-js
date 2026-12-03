import type { Metadata } from 'next';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import { getVersionLinks } from '@/lib/docs.mjs';
import SiteHeader, { SiteFooter } from '@/components/site/SiteHeader';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://colorejs.dev'),
  title: { default: 'Colore JS', template: '%s | Colore JS' },
  description: 'Colore is a zero-dependency TypeScript color library. Convert and mix colors in OKLCH, generate on-brand palettes and themes, and keep every text color readable, automatically.',
  icons: { icon: '/img/favicon.ico' },
  openGraph: { siteName: 'Colore JS', type: 'website', images: ['/img/social-card.png'] },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader versionLinks={getVersionLinks()} />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
