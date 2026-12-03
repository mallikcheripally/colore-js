'use client';

import { useState } from 'react';
import { ArrowRight, Check, FileInput, RotateCcw, Send, ShieldCheck, Workflow } from 'lucide-react';
import { Scene } from './PlaygroundScene';
import styles from './PlaygroundReleaseSpotlight.module.css';

const steps = [
  { label: 'Receive request', icon: FileInput },
  { label: 'Request approval', icon: ShieldCheck },
  { label: 'Notify the team', icon: Send },
];

export function ReleaseSpotlight() {
  const [complete, setComplete] = useState(false);

  return (
    <Scene title="Release spotlight">
      <div className={styles.spotlight} data-complete={complete || undefined}>
        <div className={styles.copy}>
          <h3>Put approvals on autopilot</h3>
          <p>Send every request to the right teammate and follow up automatically.</p>
          <button type="button" className={styles.run} onClick={() => setComplete(current => !current)}>
            {complete ? <RotateCcw size={14} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
            {complete ? 'Reset example' : 'Run example'}
          </button>
        </div>
        <div className={styles.flow}>
          <div className={styles.flowHeader}>
            <h4><Workflow size={15} aria-hidden="true" /> Approval flow</h4>
            <span className={styles.status} role="status">{complete ? 'Complete' : 'Ready'}</span>
          </div>
          <ol className={styles.steps} aria-label="Approval workflow steps">
            {steps.map(({ label, icon }) => {
              const Icon = complete ? Check : icon;
              return (
                <li key={label}>
                  <span className={styles.stepIcon}><Icon size={14} aria-hidden="true" /></span>
                  {label}
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </Scene>
  );
}
