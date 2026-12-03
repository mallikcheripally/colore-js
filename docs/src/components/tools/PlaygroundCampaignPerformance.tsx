'use client';

import { useState, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Scene } from './PlaygroundScene';
import styles from './PlaygroundCampaignPerformance.module.css';

const ranges = {
  week: {
    label: '7 days',
    change: 18,
    ceiling: 600,
    ticks: ['600', '400', '200', '0'],
    points: [
      ['Mon', 'Monday', 238],
      ['Tue', 'Tuesday', 306],
      ['Wed', 'Wednesday', 274],
      ['Thu', 'Thursday', 381],
      ['Fri', 'Friday', 345],
      ['Sat', 'Saturday', 463],
      ['Sun', 'Sunday', 474],
    ],
  },
  month: {
    label: '30 days',
    change: 24,
    ceiling: 2400,
    ticks: ['2.4k', '1.6k', '800', '0'],
    points: [
      ['1–5', 'Days 1–5', 1124],
      ['6–10', 'Days 6–10', 1368],
      ['11–15', 'Days 11–15', 1570],
      ['16–20', 'Days 16–20', 1489],
      ['21–25', 'Days 21–25', 1820],
      ['26–30', 'Days 26–30', 1973],
    ],
  },
} satisfies Record<string, {
  label: string;
  change: number;
  ceiling: number;
  ticks: string[];
  points: [shortLabel: string, label: string, conversions: number][];
}>;

const rangeKeys = ['week', 'month'] as const;
type Range = (typeof rangeKeys)[number];

export function CampaignPerformance() {
  const [range, setRange] = useState<Range>('week');
  const [point, setPoint] = useState<number | null>(null);
  const { label, change, ceiling, ticks, points } = ranges[range];
  const activeIndex = point ?? points.length - 1;
  const [, activeLabel, activeValue] = points[activeIndex];
  const total = points.reduce((sum, [, , value]) => sum + value, 0);

  return (
    <Scene title="Campaign performance">
      <div className={styles.campaign}>
        <div className={styles.summary}>
          <div className={styles.metric}>
            <span>Conversions</span>
            <div className={styles.metricValue}>
              <strong aria-live="polite">{total.toLocaleString('en-US')}</strong>
              <span className={styles.change} role="img" aria-label={`${change}% more than the previous period`} title="Compared with the previous period">
                <ArrowUpRight size={13} aria-hidden="true" /> {change}%
              </span>
            </div>
          </div>
          <div className={styles.range} role="group" aria-label="Campaign date range">
            {rangeKeys.map(key => (
              <button key={key} type="button" aria-pressed={range === key} onClick={() => {
                if (key === range) return;
                setRange(key);
                setPoint(null);
              }}>
                {ranges[key].label}
              </button>
            ))}
          </div>
        </div>
        <figure className={styles.figure} aria-label={`Campaign conversions over ${label}`}>
          <div className={styles.chart} style={{ '--chart-columns': points.length } as CSSProperties}>
            <div className={styles.axis} aria-hidden="true">{ticks.map(tick => <span key={tick}>{tick}</span>)}</div>
            <div className={styles.plot} role="group" aria-label="Conversion periods">
              <div className={styles.gridlines} aria-hidden="true">{ticks.map(tick => <span key={tick} />)}</div>
              {points.map(([, period, value], index) => {
                const pointLabel = `${period}, ${value.toLocaleString('en-US')} conversions`;
                return (
                  <button key={period} className={styles.barButton} type="button" title={pointLabel} aria-label={pointLabel} aria-pressed={index === activeIndex} onClick={() => setPoint(index)}>
                    <span className={styles.bar} aria-hidden="true" style={{ height: `${value / ceiling * 100}%` }} />
                  </button>
                );
              })}
            </div>
            <div className={styles.axisLabels} aria-hidden="true">
              {points.map(([shortLabel]) => <span key={shortLabel}>{shortLabel}</span>)}
            </div>
          </div>
          <figcaption className={styles.detail}>
            <span>{activeLabel}</span>
            <strong>{activeValue.toLocaleString('en-US')} conversions</strong>
          </figcaption>
        </figure>
      </div>
    </Scene>
  );
}
