'use client';

import { useId } from 'react';
import { PRESETS } from './tool-state';
import styles from './ToolSeedControl.module.css';

type Props = {
  draft: string;
  seed: string;
  error?: string;
  onDraft: (value: string) => void;
  onSeed: (value: string) => void;
};

export default function ToolSeedControl({ draft, seed, error, onDraft, onSeed }: Props) {
  const inputId = useId();
  const errorId = useId();

  return (
    <div className={styles.controls}>
      <div className={styles.brand}>
        <label className={styles.label} htmlFor={inputId}>Brand color</label>
        <div className={styles.seedField} data-invalid={Boolean(error)}>
          <input
            className={styles.picker}
            type="color"
            aria-label="Pick brand color"
            title="Pick brand color"
            value={seed}
            onChange={event => onSeed(event.target.value)}
          />
          <input
            className={styles.hex}
            id={inputId}
            type="text"
            value={draft}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? errorId : undefined}
            autoComplete="off"
            spellCheck={false}
            onChange={event => onDraft(event.target.value)}
          />
        </div>
      </div>
      <fieldset className={styles.presets}>
        <legend className={styles.label}>Presets</legend>
        <div className={styles.dots}>
          {PRESETS.map(preset => (
            <button
              className={styles.preset}
              type="button"
              key={preset.name}
              aria-label={preset.name}
              aria-pressed={seed === preset.color}
              title={preset.name}
              onClick={() => onSeed(preset.color)}
            >
              <span style={{ backgroundColor: preset.color }} />
            </button>
          ))}
        </div>
      </fieldset>
      {error && <p className={styles.error} role="status" id={errorId}>{error}</p>}
    </div>
  );
}
