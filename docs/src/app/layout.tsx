import type { Metadata } from 'next';
import Script from 'next/script';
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
  openGraph: { siteName: 'Colore JS', type: 'website', images: [{ url: '/img/social-card-v2.png', width: 1200, height: 630, alt: 'Colore JS: the color library that’s right by default' }] },
  twitter: { card: 'summary_large_image' },
};

// Google Analytics 4, property "Colore". Loaded only in production builds.
const gaId = 'G-N7DZEKLZNY';
const analytics = process.env.NODE_ENV === 'production';

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader versionLinks={getVersionLinks()} />
        {children}
        <SiteFooter />
        {analytics && (
          <>
            {/* The stub runs early so copy events queue in dataLayer; gtag.js itself loads after the page. */}
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', '${gaId}');`}
            </Script>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="lazyOnload" />
          </>
        )}
      </body>
    </html>
  );
}
