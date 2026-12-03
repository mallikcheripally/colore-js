'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronsLeftRight, Moon, SquareTerminal, Sun } from 'lucide-react';

import data from '@/data/home-agents.json';
import CopyButton from './CopyButton';
import styles from './HomeAgents.module.css';

type Mode = 'light' | 'dark';
type Palette = Record<string, string>;

type Scene = {
  request: string;
  reply: string;
  modes: [Mode, Mode];
};

const brand = data.steps[0].brand;

// Keep requests in the same order as the generated CLI snapshots.
const scenes: Scene[] = [
  {
    request: 'Use the colors from our logo',
    reply: `I found ${brand} in logo.svg and used it in place of the default violet, for buttons, links, the active menu item and the focus ring, each with readable text. Your grays, charts and red are unchanged. One thing: some gray text was already hard to read before this. Want me to fix it?`,
    modes: ['light', 'light'],
  },
  {
    request: 'Yes, fix that gray text',
    reply: 'Fixed. Your gray text was too faint to read on white, so I darkened that one color until it reads well, and kept it gray so it still looks secondary. Every text color now passes contrast.',
    modes: ['light', 'light'],
  },
  {
    request: 'Add a dark mode',
    reply: 'Done. I built a dark palette around your teal, with chart colors made for a dark background, and checked text and buttons on every dark surface.',
    modes: ['light', 'dark'],
  },
  {
    request: 'Make it warmer and more premium',
    reply: 'I gave the grays and borders a warm tint, lifted the pure black background to a soft near-black and calmed the chart colors. Your teal is exactly as it was.',
    modes: ['dark', 'dark'],
  },
  {
    request: 'We need success and warning colors',
    reply: 'Added success and warning colors for light and dark, and wired them into Tailwind like your other theme colors. Paid and due invoices now show as colored badges. Your red for errors is unchanged.',
    modes: ['light', 'light'],
  },
];

const snapshots: { light: Palette; dark: Palette }[] = [data.before, ...data.steps];
// Hide the --json flag used to capture the demo output.
const commands = data.steps.map(step => step.commands.map(command => command.replace(/ --json$/, '')));

const invoices = [
  { client: 'Lumen Studio', date: 'Nov 28', amount: '$4,200', status: 'Paid', tone: 'success' },
  { client: 'Orbit Labs', date: 'Nov 24', amount: '$1,850', status: 'Due', tone: 'warning' },
  { client: 'Fieldnote', date: 'Nov 19', amount: '$960', status: 'Draft' },
];

const changes: [label: string, token: string][][] = [
  [['Primary', 'primary']],
  [['Gray text', 'muted-foreground']],
  [['Background', 'background'], ['Cards', 'card'], ['Text', 'foreground'], ['Gray text', 'muted-foreground']],
  [['Background', 'background'], ['Cards', 'card'], ['Borders', 'border'], ['Charts', 'chart-2']],
  [['Success', 'success'], ['Warning', 'warning']],
];

function vars(palette: Palette): CSSProperties {
  return Object.fromEntries(Object.entries(palette).map(([name, value]) => [`--app-${name}`, value])) as CSSProperties;
}

function SampleApp({ palette }: { palette: Palette }) {
  const hasStatus = 'success' in palette && 'warning' in palette;

  return (
    <div className={styles.app} style={vars(palette)}>
      <div className={styles.appSide}>
        <span className={styles.appBrand}><span className={styles.appLogo} />Harbor</span>
        <span className={styles.appNav}>
          <span data-active="">Overview</span>
          <span>Invoices</span>
          <span>Clients</span>
          <span>Settings</span>
        </span>
      </div>
      <div className={styles.appMain}>
        <div className={styles.appTop}>
          <span>
            <strong>Overview</strong>
            <span className={styles.appMuted}>November</span>
          </span>
          <span className={styles.appPrimary}>New invoice</span>
        </div>
        <div className={styles.appCard}>
          <div className={styles.appRow}>
            <span className={styles.appLabel}>Revenue</span>
            <span className={styles.appMuted}>Up 12% from last month</span>
          </div>
          <strong className={styles.appValue}>$48,210</strong>
          <span className={styles.appGoal}><span /></span>
          <span className={styles.appMuted}>80% of the $60,000 goal</span>
          <span className={styles.appBars}>
            {[48, 62, 55, 74, 66, 84, 70, 92, 78, 96, 88, 100].map((height, index) => (
              <span key={index} style={{ height: `${height}%`, background: `var(--app-chart-${(index % 3) + 1})` }} />
            ))}
          </span>
        </div>
        <div className={styles.appCard}>
          <div className={`${styles.invoice} ${styles.invoiceHead}`}>
            <span>Client</span><span>Amount</span><span>Status</span>
          </div>
          {invoices.map(({ client, date, amount, status, tone }) => (
            <div key={client} className={styles.invoice}>
              <span>
                {client}
                <span className={styles.appMuted}>{date}</span>
              </span>
              <span className={styles.invoiceAmount}>{amount}</span>
              {tone && hasStatus
                ? <span className={styles.badge} data-tone={tone}>{status}</span>
                : <span className={`${styles.appMuted} ${styles.status}`}>{status}</span>}
            </div>
          ))}
          <span className={styles.appLink}>View all invoices</span>
        </div>
      </div>
    </div>
  );
}

// Pause on the before view so the user can see it before the wipe starts.
const sweep = { from: 100, to: 0, hold: 350, duration: 1200 };

export default function HomeAgents() {
  const [active, setActive] = useState(0);
  const [split, setSplit] = useState(50);
  const [sweeping, setSweeping] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const scene = scenes[active];
  const [beforeMode, afterMode] = scene.modes;

  useEffect(() => {
    if (!sweeping) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start - sweep.hold) / sweep.duration);
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      setSplit(sweep.from + (sweep.to - sweep.from) * eased);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [sweeping]);

  function pick(index: number) {
    setActive(index);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setSplit(sweep.to);
    } else {
      setSplit(sweep.from);
      setSweeping(count => count + 1);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const moves: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next: number | undefined;
    if (event.key in moves) next = (active + moves[event.key] + scenes.length) % scenes.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = scenes.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    pick(next);
    tabs.current[next]?.focus();
  }

  const BeforeIcon = beforeMode === 'dark' ? Moon : Sun;
  const AfterIcon = afterMode === 'dark' ? Moon : Sun;

  return (
    <section className={styles.section} aria-labelledby="home-agents-heading">
      <div className={styles.heading}>
        <div>
          <h2 id="home-agents-heading">Let your coding agent handle the colors</h2>
          <p>
            Install the Colore skill in Claude Code, Cursor or Codex, then ask for changes in your own words. Your agent
            edits the theme you already have and checks contrast before it&apos;s done.
          </p>
        </div>
        <div className={styles.install}>
          <span aria-hidden="true">$</span>
          <code>npx colore-js init</code>
          <CopyButton text="npx colore-js init" label="Copy the skill install command" />
        </div>
      </div>

      <div className={styles.demo}>
        <div className={styles.requests} role="tablist" aria-label="Requests to your agent">
          {scenes.map(({ request }, index) => (
            <button
              key={request}
              ref={(node) => { tabs.current[index] = node; }}
              id={`agents-tab-${index}`}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-controls="agents-panel"
              tabIndex={index === active ? 0 : -1}
              onClick={() => pick(index)}
              onKeyDown={onKeyDown}
            >
              {request}
            </button>
          ))}
        </div>

        <div className={styles.body} id="agents-panel" role="tabpanel" aria-labelledby={`agents-tab-${active}`}>
          <div className={styles.thread}>
            <div className={styles.fromYou}>
              <span className={styles.who}>You</span>
              <p className={styles.yourMessage}>{scene.request}.</p>
            </div>
            <div className={styles.fromAgent}>
              <span className={styles.who}>
                <span className={styles.avatar}><SquareTerminal size={12} aria-hidden="true" /></span>
                Your agent
              </span>
              <div className={styles.agentMessage}>
                <p>{scene.reply}</p>
                <div className={styles.commands} aria-label="Commands it ran">
                  {commands[active].map(command => (
                    <code key={command}>
                      <span aria-hidden="true">$ </span>
                      {/* Keep individual command tokens on one line. */}
                      {command.split(' ').map((part, index) => <span key={index}>{index ? ' ' : ''}<span className={styles.arg}>{part}</span></span>)}
                    </code>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.stage}>
            <div className={styles.stageLabels} aria-hidden="true">
              <span><BeforeIcon size={12} />Before</span>
              <span>After<AfterIcon size={12} /></span>
            </div>
            <div className={styles.compare} style={{ '--split': `${split}%` } as CSSProperties}>
              <div className={styles.layer} aria-hidden="true">
                <SampleApp palette={snapshots[active][beforeMode]} />
              </div>
              <div className={`${styles.layer} ${styles.after}`} aria-hidden="true">
                <SampleApp palette={snapshots[active + 1][afterMode]} />
              </div>
              <span className={styles.divider} aria-hidden="true">
                <span className={styles.knob}><ChevronsLeftRight size={14} /></span>
              </span>
              <input
                className={styles.scrubber}
                type="range"
                min="0"
                max="100"
                value={Math.round(split)}
                aria-label="Drag to compare the app before and after"
                aria-valuetext={`${Math.round(100 - split)}% after`}
                onChange={event => { setSweeping(0); setSplit(event.currentTarget.valueAsNumber); }}
              />
            </div>
          <ul className={styles.changes} aria-label="Colors that changed">
            {changes[active].map(([label, token]) => {
              const before = snapshots[active][beforeMode][token];
              const after = snapshots[active + 1][afterMode][token];
              return (
                <li key={token}>
                  <span className={styles.chip} style={{ background: before }} data-empty={!before || undefined} />
                  <ArrowRight size={12} aria-hidden="true" />
                  <span className={styles.chip} style={{ background: after }} />
                  <span>{label}{before ? '' : ' (new)'}</span>
                </li>
              );
            })}
          </ul>
          </div>
        </div>

        <div className={styles.foot}>
          <span>Colors from real Colore runs on a sample shadcn/ui app</span>
          <Link href="/docs/agents">How the skill works <ArrowUpRight size={13} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  );
}
