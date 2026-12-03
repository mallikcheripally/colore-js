'use client';

import { useEffect, useState } from 'react';

import styles from './ColorExamples.module.css';

type ColorSwatchesProps = {
  colors: string[];
  labels?: string[];
  background?: string;
  variant?: 'row' | 'strip';
};

type CopyFeedback = {
  index: number;
  message: string;
};

export default function ColorSwatches({
  colors,
  labels,
  background,
  variant = 'row',
}: ColorSwatchesProps) {
  const [feedback, setFeedback] = useState<CopyFeedback>();

  useEffect(() => {
    if (!feedback) return;

    const timeout = window.setTimeout(() => setFeedback(undefined), 1200);
    return () => window.clearTimeout(timeout);
  }, [feedback]);

  async function copyColor(color: string, index: number) {
    try {
      await navigator.clipboard.writeText(color);
      setFeedback({ index, message: 'Copied' });
    } catch {
      setFeedback({ index, message: 'Copy unavailable' });
    }
  }

  return (
    <div className={styles.swatches}>
      <div
        className={variant === 'strip' ? styles.strip : styles.row}
        data-preview-background={background}
        style={{ backgroundColor: background }}
      >
        {colors.map((color, index) => (
          <div className={styles.swatch} key={`${color}-${index}`}>
            <button
              type="button"
              className={styles.swatchButton}
              style={{ backgroundColor: color }}
              aria-label={`Copy ${color}`}
              title={`Copy ${color}`}
              onClick={() => copyColor(color, index)}
            />
            <span className={styles.swatchLabel}>{labels?.[index] ?? color}</span>
            {feedback?.index === index && (
              <span className={styles.copyFeedback} aria-hidden="true">{feedback.message}</span>
            )}
          </div>
        ))}
      </div>
      <span className={styles.visuallyHidden} role="status">{feedback?.message}</span>
    </div>
  );
}
