import type { Metadata } from 'next';
import PaletteTool from '@/components/tools/PaletteTool';

export const metadata: Metadata = {
  title: 'Palette',
  description: 'Explore 30 named color scales and copy any shade in Hex, RGB, OKLCH, or OKLab. Generate a custom scale from your own color.',
  alternates: { canonical: '/palette' },
};

export default function PalettePage() {
  return <PaletteTool />;
}
