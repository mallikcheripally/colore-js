import type { Metadata } from 'next';
import { baseOpenGraph } from '@/lib/open-graph';
import PaletteTool from '@/components/tools/PaletteTool';

const title = 'Tailwind v4 Color Palette Generator: 50–950 Shades from Hex';
const description = 'Turn a hex color into a 50–950 shade scale built in OKLCH, or browse named scales. Copy shades as Hex, RGB or OKLCH, or export a Tailwind v4 @theme block.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/palette' },
  openGraph: { ...baseOpenGraph, title: `${title} | Colore JS`, description, url: '/palette' },
};

export default function PalettePage() {
  return <PaletteTool />;
}
