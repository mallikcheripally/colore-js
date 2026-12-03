import type { Metadata } from 'next';
import { siteLinks } from '@/components/site/site-links';
import ThemeBuilder from '@/components/tools/ThemeBuilder';

export const metadata: Metadata = {
  title: 'Color Playground',
  description: 'Generate a color system from a brand color and try it across interactive interface examples in light and dark mode.',
  alternates: { canonical: siteLinks.playground },
};

export default function PlaygroundPage() {
  return <ThemeBuilder />;
}
