import Link from 'next/link';
import type { ReactNode } from 'react';

import CopyButton from '@/components/home/CopyButton';
import styles from './ToolUsage.module.css';

type Snippet = { label: string; code: string };

/** Plain section under a tool: how to use its output in a project, with code that crawlers can read. */
export default function ToolUsage({ id, heading, children, snippets, output, links, contained = true }: {
  id: string;
  /** False when the page already wraps it in a site container. */
  contained?: boolean;
  heading: string;
  children: ReactNode;
  snippets: Snippet[];
  output?: Snippet;
  links: { href: string; label: string }[];
}) {
  return (
    <section className={`${contained ? 'site-container ' : ''}${styles.usage}`} aria-labelledby={id}>
      <div className={styles.copy}>
        <h2 id={id}>{heading}</h2>
        {children}
      </div>
      <div className={styles.snippets}>
        {snippets.map(snippet => <CodeSnippet key={snippet.label} {...snippet} />)}
        {output && (
          <details className={styles.output}>
            <summary>{output.label}</summary>
            <CodeSnippet label={output.label} code={output.code} hideLabel />
          </details>
        )}
      </div>
      <nav className={styles.links} aria-label="Related pages">
        {links.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
    </section>
  );
}

function CodeSnippet({ label, code, hideLabel = false }: Snippet & { hideLabel?: boolean }) {
  return (
    <figure className={styles.snippet}>
      {!hideLabel && <figcaption>{label}</figcaption>}
      <div className={styles.code}>
        <pre><code>{code}</code></pre>
        <div className={styles.copyButton}><CopyButton text={code} label={`Copy ${label}`} /></div>
      </div>
    </figure>
  );
}
