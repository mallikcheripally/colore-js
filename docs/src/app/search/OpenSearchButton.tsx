'use client';

export default function OpenSearchButton() {
  return <button className="search-page-button" type="button" onClick={() => window.dispatchEvent(new Event('colore:open-search'))}>Open search</button>;
}
