import styles from './ColorExamples.module.css';

type ContrastPairProps = {
  fg: string;
  bg: string;
  ratio: string;
  label: string;
};

type ContrastRowProps = {
  pairs: Array<{
    before: ContrastPairProps;
    after: ContrastPairProps;
  }>;
};

export default function ContrastPair({ fg, bg, ratio, label }: ContrastPairProps) {
  return (
    <figure className={styles.contrastPair}>
      <div className={styles.contrastTile} style={{ backgroundColor: bg, color: fg }} aria-hidden="true">
        <span className={styles.contrastSample}>Aa</span>
        <span className={styles.contrastRatio}>{ratio}</span>
      </div>
      <figcaption className={styles.contrastLabel}>
        {label}
        <span className={styles.visuallyHidden}>{`, ${ratio} contrast, ${fg} on ${bg}`}</span>
      </figcaption>
    </figure>
  );
}

export function ContrastRow({ pairs }: ContrastRowProps) {
  return (
    <div className={styles.contrastRow}>
      {pairs.map(({ before, after }) => (
        <div className={styles.contrastComparison} key={`${before.fg}-${after.fg}`}>
          <ContrastPair {...before} />
          <span className={styles.contrastArrow} aria-hidden="true">→</span>
          <ContrastPair {...after} />
        </div>
      ))}
    </div>
  );
}
