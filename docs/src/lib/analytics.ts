// GA4 events. gtag.js loads lazily, so events go into the dataLayer queue until it arrives.
type GtagWindow = Window & { dataLayer?: unknown[] };

function gtag(..._args: unknown[]) {
  const target = window as GtagWindow;
  target.dataLayer = target.dataLayer || [];
  // gtag.js only reads the arguments object, not an array.
  target.dataLayer.push(arguments);
}

export function trackEvent(name: string, params: Record<string, string> = {}) {
  if (typeof window === 'undefined' || process.env.NODE_ENV !== 'production') return;
  gtag('event', name, params);
}

/** copy_install, copy_cli or copy_code, depending on what was copied. */
export function trackCopy(text: string, params: Record<string, string> = {}) {
  const firstLine = text.trim().split('\n')[0] ?? '';
  const name = /^(npm (i|install)|yarn add|pnpm (add|i)|bun add)\b.*colore-js/.test(firstLine)
    ? 'copy_install'
    : /^npx colore-js\b/.test(firstLine) ? 'copy_cli' : 'copy_code';
  trackEvent(name, params);
}
