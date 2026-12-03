import type { Metadata } from 'next';
import { baseOpenGraph } from '@/lib/open-graph';
import PaletteTool from '@/components/tools/PaletteTool';

const title = 'Palette';
const description = 'Browse named color scales and copy any shade in Hex, RGB, OKLCH, or OKLab. Generate a custom 50–950 scale from your own color.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/palette' },
  openGraph: { ...baseOpenGraph, title: `${title} | Colore JS`, description, url: '/palette' },
};

export default function PalettePage() {
  return <PaletteTool />;
}
