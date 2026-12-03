'use client';

import { Check, Copy } from 'lucide-react';
import { useEffect, useRef, useState, type ComponentProps } from 'react';

import { trackCopy } from '@/lib/analytics';

import styles from './docs.module.css';

export default function CodeBlock({ children, ...props }: ComponentProps<'pre'>) {
  const pre = useRef<HTMLPreElement>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!message) return;
    const timeout = window.setTimeout(() => setMessage(''), 1600);
    return () => window.clearTimeout(timeout);
  }, [message]);

  async function copyCode() {
    const code = pre.current?.querySelector('code');
    if (!code) return;
    try {
      const text = code.textContent.replace(/\n$/, '');
      await navigator.clipboard.writeText(text);
      setMessage('Copied');
      trackCopy(text);
    } catch {
      setMessage('Copy unavailable');
    }
  }

  return (
    <div className={styles.codeBlock}>
      <pre {...props} ref={pre}>{children}</pre>
      <button className={styles.codeCopy} type="button" aria-label="Copy code" onClick={copyCode}>
        {message === 'Copied' ? <Check size={15} /> : <Copy size={15} />}
      </button>
      <span className={styles.status} role="status">{message}</span>
    </div>
  );
}
