'use client';

import { useEffect } from 'react';
import { siteLinks } from '@/components/site/site-links';

export default function LegacyPlaygroundRedirect() {
  useEffect(() => {
    window.location.replace(`${siteLinks.playground}${window.location.search}${window.location.hash}`);
  }, []);

  return (
    <main id="main-content" className="site-container not-found">
      <h1>Color Playground has moved</h1>
      <a href={siteLinks.playground}>Open Playground</a>
    </main>
  );
}
