import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './HomeFinalBand.module.css';

export default function HomeFinalBand({ install, actionClassName }: { install: ReactNode; actionClassName: string }) {
  return (
    <section className={styles.band} aria-labelledby="home-final-title">
      <div className={styles.art} aria-hidden="true">
        <span className={styles.orbitLeft} />
        <span className={styles.orbitRight} />
      </div>
      <div className={styles.content}>
        <h2 className={styles.title} id="home-final-title">Ship color you&apos;re proud of</h2>
        <p>Turn your brand color into a complete, readable palette in minutes.</p>
        <div className={styles.actions}>
          <Link className={actionClassName} href="/docs/getting-started">Read the quick start</Link>
          {install}
        </div>
      </div>
    </section>
  );
}
