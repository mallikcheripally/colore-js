import { siteLinks } from '@/components/site/site-links';

export default function NotFound() {
  return (
    <main id="main-content" className="site-container not-found">
      <h1>Page not found</h1>
      <p>Start from the current documentation or open the v1 archive.</p>
      <div>
        <a href={siteLinks.docs}>Current documentation</a>
        <a href={siteLinks.legacy}>v1 archive</a>
      </div>
    </main>
  );
}
