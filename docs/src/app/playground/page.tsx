import type { Metadata } from 'next';
import { siteLinks } from '@/components/site/site-links';
import { baseOpenGraph } from '@/lib/open-graph';
import ThemeBuilder from '@/components/tools/ThemeBuilder';

const title = 'Shadcn Theme Generator: Light and Dark Themes from One Color';
const description = 'Pick a brand color and get light and dark theme colors with contrast-checked text. Preview them on 18 UI examples and copy shadcn/ui, Tailwind v4 or CSS code.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: siteLinks.playground },
  openGraph: { ...baseOpenGraph, title: `${title} | Colore JS`, description, url: siteLinks.playground },
};

export default function PlaygroundPage() {
  return <ThemeBuilder />;
}
