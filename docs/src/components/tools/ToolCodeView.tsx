'use client';

import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Code2, X } from 'lucide-react';
import { trackEvent } from '@/lib/analytics';
import styles from './ToolCodeView.module.css';

export type ToolCodeFormat = 'js' | 'css' | 'tailwind' | 'shadcn';
type Formats = { js: string } & Partial<Record<ToolCodeFormat, string>>;
type CopyStatus = { source: string; message: string };

const javaScriptOnly: Formats = { js: 'JavaScript' };

export default function ToolCodeView({ formats = javaScriptOnly, getSource, apiLink }: {
  formats?: Formats;
  getSource: (format: ToolCodeFormat) => string;
  apiLink: { href: string; label: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialogId = useId();
  const titleId = useId();
  const [hasOpened, setHasOpened] = useState(false);
  const [format, setFormat] = useState<ToolCodeFormat>('js');
  const [status, setStatus] = useState<CopyStatus | null>(null);
  const formatIds = Object.keys(formats) as ToolCodeFormat[];
  const source = useMemo(() => hasOpened ? getSource(format) : '', [format, getSource, hasOpened]);

  useEffect(() => {
    if (hasOpened && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [hasOpened]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(source);
      setStatus({ source, message: 'Code copied' });
      trackEvent('copy_tool_code', { format });
    } catch {
      setStatus({ source, message: 'Select and copy the code below.' });
    }
  }

  return (
    <>
      <button ref={trigger} className={styles.secondaryButton} type="button" aria-haspopup="dialog" aria-controls={hasOpened ? dialogId : undefined} onClick={() => {
        if (dialog.current) dialog.current.showModal();
        else setHasOpened(true);
      }}><Code2 size={16} aria-hidden="true" /> View code</button>
      {hasOpened && createPortal(
        <dialog className={styles.dialog} id={dialogId} ref={dialog} aria-labelledby={titleId} onClose={() => {
          setStatus(null);
          trigger.current?.focus({ preventScroll: true });
        }}>
          <div className={styles.dialogHeader}>
            <h2 id={titleId}>How it’s colored</h2>
            <form method="dialog"><button className={styles.iconButton} type="submit" aria-label="Close code"><X size={20} aria-hidden="true" /></button></form>
          </div>
          <div className={styles.exportControls}>
            {formatIds.length > 1 ? (
              <div className={styles.segmented} role="group" aria-label="Code format">
                {formatIds.map(value => (
                  <button type="button" key={value} aria-pressed={format === value} onClick={() => {
                    setFormat(value);
                    setStatus(null);
                  }}>{formats[value]}</button>
                ))}
              </div>
            ) : <span className={styles.language}>{formats.js}</span>}
            <button className={styles.secondaryButton} type="button" onClick={copy}>Copy code</button>
          </div>
          <p className={styles.copyStatus} role="status">{status?.source === source ? status.message : ''}</p>
          <pre className={styles.exportCode} data-format={format} tabIndex={0} aria-label="Code for the current colors"><code>{source}</code></pre>
          {format === 'js' && <Link className={styles.apiLink} href={apiLink.href}>{apiLink.label}</Link>}
        </dialog>,
        document.body,
      )}
    </>
  );
}
