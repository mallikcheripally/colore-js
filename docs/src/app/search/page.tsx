import type { Metadata } from 'next';
import OpenSearchButton from './OpenSearchButton';

export const metadata: Metadata = {
  title: 'Search documentation',
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return (
    <main id="main-content" className="site-container not-found">
      <h1>Search documentation</h1>
      <p>Find API functions, examples, and guides.</p>
      <OpenSearchButton />
    </main>
  );
}
