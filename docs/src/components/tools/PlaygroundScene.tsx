import { useId, type ReactNode } from 'react';
import styles from './PlaygroundScene.module.css';

export function Scene({ title, compact = false, children }: {
  title: string;
  compact?: boolean;
  children: ReactNode;
}) {
  const id = useId();

  return (
    <section className={styles.scene} data-compact={compact || undefined} aria-labelledby={id}>
      <header className={styles.sceneHeader}><h2 id={id}>{title}</h2></header>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
