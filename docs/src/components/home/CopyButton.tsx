'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';

import { trackCopy } from '@/lib/analytics';

import styles from './CopyButton.module.css';

type CopyFeedback = { type: 'copied' | 'failed'; message: string };

export default function CopyButton({ text, label }: { text: string; label: string }) {
  const [feedback, setFeedback] = useState<CopyFeedback>();

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(undefined), 1600);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setFeedback({ type: 'copied', message: 'Copied' });
      trackCopy(text);
    } catch {
      setFeedback({ type: 'failed', message: 'Copy unavailable' });
    }
  }

  return (
    <div className={styles.control}>
      <button className={styles.button} type="button" aria-label={label} title={label} onClick={copy}>
        {feedback?.type === 'copied' ? <Check aria-hidden="true" size={15} /> : <Copy aria-hidden="true" size={15} />}
      </button>
      <span className={styles.status} role="status">{feedback?.message}</span>
    </div>
  );
}
