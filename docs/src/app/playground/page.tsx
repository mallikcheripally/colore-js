import type { Metadata } from 'next';
import { siteLinks } from '@/components/site/site-links';
import { baseOpenGraph } from '@/lib/open-graph';
import ThemeBuilder from '@/components/tools/ThemeBuilder';

const title = 'Color Playground';
const description = 'Generate a color system from a brand color and try it across interactive interface examples in light and dark mode.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: siteLinks.playground },
  openGraph: { ...baseOpenGraph, title: `${title} | Colore JS`, description, url: siteLinks.playground },
};

export default function PlaygroundPage() {
  return <ThemeBuilder />;
}
