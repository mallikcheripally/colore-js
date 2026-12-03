import type { Metadata } from 'next';
import { siteLinks } from '@/components/site/site-links';
import LegacyPlaygroundRedirect from './LegacyPlaygroundRedirect';

export const metadata: Metadata = {
  title: 'Color Playground',
  alternates: { canonical: siteLinks.playground },
  robots: { index: false, follow: true },
};

export default function LegacyPlaygroundPage() {
  return <LegacyPlaygroundRedirect />;
}
