import type { Metadata } from 'next';

// Next replaces the layout's whole openGraph object when a page sets its own,
// so pages spread this to keep the site name and social card.
export const baseOpenGraph = {
  siteName: 'Colore JS',
  type: 'website',
  images: [{ url: '/img/social-card-v2.png', width: 1200, height: 630, alt: 'Colore JS: the color library that’s right by default' }],
} satisfies NonNullable<Metadata['openGraph']>;
