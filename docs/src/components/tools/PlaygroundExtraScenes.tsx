'use client';

import { useMemo, useState } from 'react';
import { Check, FileText, Layers3, LayoutList, List, ReceiptText, Star } from 'lucide-react';
import { categoricalColors } from '@colore/palette/categoricalColors';
import { ensureContrast } from '@colore/resolve/ensureContrast';
import { Scene } from './PlaygroundScene';
import extras from './PlaygroundExtraScenes.module.css';

const sessionCount = 1200;

const traffic = [
  { name: 'Direct', percent: 46 },
  { name: 'Organic', percent: 28 },
  { name: 'Referral', percent: 17 },
  { name: 'Email', percent: 9 },
];

export function TrafficSourcesScene({ seed, background }: { seed: string; background: string }) {
  const [simulated, setSimulated] = useState(false);
  const colors = useMemo(() => {
    const chartSeed = ensureContrast(seed, background, { target: 3 }).color.hex();
    return categoricalColors(traffic.length, { background, seed: chartSeed });
  }, [seed, background]);

  const sources = traffic.map(({ name, percent }, index) => {
    const color = simulated ? colors[index].simulate('deuteranopia') : colors[index];
    const ink = color.contrastRatio('#fff') >= color.contrastRatio('#000') ? '#fff' : '#000';
    return { name, percent, hex: color.hex(), ink };
  });

  return (
    <Scene title="Traffic sources">
      <div className={extras.trafficPanel}>
        <div className={extras.trafficHeader}>
          <div className={extras.sessionSummary}>
            <strong>{sessionCount.toLocaleString('en-US')}</strong>
            <span>Sessions this week</span>
          </div>
          <button
            className={extras.simulate}
            type="button"
            role="switch"
            aria-checked={simulated}
            onClick={() => setSimulated(current => !current)}
            title="Simulate deuteranopia"
          >
            <span className={extras.switch} aria-hidden="true"><i /></span>
            Deuteranopia
          </button>
        </div>
        <div
          className={extras.chart}
          style={{ gridTemplateColumns: sources.map(({ percent }) => `${percent}fr`).join(' ') }}
          aria-hidden="true"
        >
          {sources.map(({ name, percent, hex, ink }) => (
            <div
              key={name}
              className={extras.segment}
              style={{ backgroundColor: hex, color: ink }}
              data-small={percent < 12 || undefined}
            >
              {percent}%
            </div>
          ))}
        </div>
        <ul className={extras.legend} aria-label="Sessions by source">
          {sources.map(({ name, percent, hex }) => (
            <li key={name}>
              <span className={extras.channel}>
                <i style={{ backgroundColor: hex }} aria-hidden="true" />
                {name}
              </span>
              <span className={extras.channelValue}>
                <strong>{sessionCount * percent / 100}</strong>
                <span>{percent}%</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Scene>
  );
}

const activities = [
  { label: 'Architecture brief', age: '12 min', icon: FileText },
  { label: 'Component review', age: '43 min', icon: Layers3 },
  { label: 'Billing update', age: '2 hr', icon: ReceiptText },
];

export function ViewDensityScene() {
  const [compact, setCompact] = useState(true);

  return (
    <Scene title="List appearance">
      <div className={extras.densityToolbar}>
        <span>Recent activity</span>
        <div className={extras.densityControl} role="group" aria-label="List density">
          <button type="button" aria-pressed={compact} onClick={() => setCompact(true)}>
            <List size={14} aria-hidden="true" /> Compact
          </button>
          <button type="button" aria-pressed={!compact} onClick={() => setCompact(false)}>
            <LayoutList size={14} aria-hidden="true" /> Comfortable
          </button>
        </div>
      </div>
      <ul className={extras.activity} data-compact={compact}>
        {activities.map(({ label, age, icon: Icon }) => (
          <li key={label}>
            <Icon size={17} strokeWidth={1.65} aria-hidden="true" />
            <span>{label}</span>
            <span className={extras.activityTime}>{age}</span>
          </li>
        ))}
      </ul>
    </Scene>
  );
}

const checklist = ['Review changes', 'Verify mobile layout', 'Confirm redirects'] as const;
type Task = (typeof checklist)[number];

export function PublishingChecklistScene() {
  const [done, setDone] = useState<Task[]>(['Review changes']);
  const complete = done.length === checklist.length;

  function toggle(task: Task) {
    setDone(current => current.includes(task) ? current.filter(item => item !== task) : [...current, task]);
  }

  return (
    <Scene title="Publishing checklist">
      <div className={extras.release} data-complete={complete || undefined}>
        <div className={extras.releaseProgress}>
          <div className={extras.releaseCount}>
            <strong>{done.length} <small>/ {checklist.length}</small></strong>
            <span>Complete</span>
          </div>
          <span className={extras.releaseStatus} role="status">
            {complete && <Check size={14} aria-hidden="true" />}
            {complete ? 'Ready to publish' : 'In progress'}
          </span>
        </div>
        <progress
          className={extras.visuallyHidden}
          aria-label="Publishing progress"
          value={done.length}
          max={checklist.length}
        />
        <div className={extras.releaseRail} aria-hidden="true">
          {checklist.map((task, index) => <span key={task} data-completed={index < done.length || undefined} />)}
        </div>
        <ul className={extras.tasks}>
          {checklist.map(task => {
            const checked = done.includes(task);
            return (
              <li key={task}>
                <button type="button" className={extras.task} aria-pressed={checked} onClick={() => toggle(task)}>
                  <span className={extras.checkbox} aria-hidden="true">{checked && <Check size={13} strokeWidth={2.3} />}</span>
                  {task}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Scene>
  );
}

export function SatisfactionScene() {
  const [rating, setRating] = useState(0);
  const [sent, setSent] = useState(false);

  return (
    <Scene title="Satisfaction survey" compact>
      <div className={extras.survey}>
        <p>How was your experience?</p>
        <div className={extras.stars} role="group" aria-label="Select a rating">
          {[1, 2, 3, 4, 5].map(value => (
            <button
              className={extras.star}
              type="button"
              key={value}
              aria-label={`Rate ${value} out of 5`}
              aria-pressed={value === rating}
              data-included={value < rating || undefined}
              onClick={() => { setRating(value); setSent(false); }}
            >
              <Star size={18} strokeWidth={value <= rating ? 2.25 : 1.5} aria-hidden="true" />
            </button>
          ))}
        </div>
        <div className={extras.ratingBounds} aria-hidden="true"><span>Poor</span><span>Excellent</span></div>
        <button type="button" className={extras.submit} disabled={!rating || sent} onClick={() => setSent(true)}>
          Send feedback
        </button>
        <span className={extras.feedback} role="status">
          {sent && <><Check size={14} aria-hidden="true" /> Feedback recorded</>}
        </span>
      </div>
    </Scene>
  );
}
