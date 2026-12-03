'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, Check, Moon, Plus, Sun } from 'lucide-react';
import Link from 'next/link';
import { generateSystem } from '@colore/system/generator';
import { siteLinks } from '../site/site-links';
import styles from './SystemPreview.module.css';

type Mode = 'light' | 'dark';
type Period = 'week' | 'month';
type Metric = 'visits' | 'orders';
type Channel = 'direct' | 'email' | 'social';

const brands = [
  { name: 'Burgundy', color: '#78324e' },
  { name: 'Cobalt', color: '#315ad0' },
  { name: 'Jade', color: '#167a62' },
  { name: 'Amber', color: '#c87926' },
  { name: 'Iris', color: '#7654bf' },
  { name: 'Slate', color: '#527187' },
];

const periods = {
  week: {
    label: 'Last 7 days',
    start: 'Mon',
    end: 'Sun',
    direct: [550, 605, 610, 660, 680, 770, 810],
    email: [320, 650, 420, 810, 550, 755, 680],
    social: [220, 225, 360, 460, 530, 695, 1120],
  },
  month: {
    label: 'Last 30 days',
    start: 'Day 1',
    end: 'Day 30',
    direct: [1100, 1230, 1310, 1420, 1710, 1770, 1910, 1860, 2040, 2410],
    email: [570, 930, 830, 920, 1530, 1130, 1820, 1690, 1910, 2570],
    social: [470, 550, 750, 810, 1090, 1200, 1380, 1670, 1840, 2390],
  },
};

const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const formatVisits = new Intl.NumberFormat('en-US');
const chartWidth = 280;
const chartFloor = 79;
const channels = [
  { key: 'direct', label: 'Direct', rate: 0.046 },
  { key: 'email', label: 'Email', rate: 0.081 },
  { key: 'social', label: 'Paid social', rate: 0.032 },
] as const;

function total(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0);
}

function pointLabel(period: Period, index: number) {
  return period === 'week' ? weekdays[index] : `Days ${index * 3 + 1}–${index * 3 + 3}`;
}

function PerformanceChart({ period, values, metric }: { period: Period; values: number[]; metric: Metric }) {
  const trend = periods[period];
  const [position, setPosition] = useState<number | null>(null);
  const top = Math.max(...values) * 1.1;
  const points = values.map((value, index) => ({
    x: index * chartWidth / (values.length - 1),
    y: chartFloor - value / top * chartFloor,
  }));
  const path = points.reduce((line, point, index) => {
    if (index === 0) return `M${point.x} ${point.y}`;
    const previous = points[index - 1];
    const midpoint = (previous.x + point.x) / 2;
    return `${line} C${midpoint} ${previous.y} ${midpoint} ${point.y} ${point.x} ${point.y}`;
  }, '');
  const last = points[points.length - 1];
  const selected = position === null ? undefined : points[position];
  const activeIndex = position ?? points.length - 1;
  const activeLabel = pointLabel(period, activeIndex);
  const activeValue = formatVisits.format(values[activeIndex]);

  return (
    <div className={styles.chart}>
      <div className={styles.chartPlot}>
        <svg viewBox="0 0 280 84" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="hero-visit-fill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="currentColor" stopOpacity=".34" />
              <stop offset="100%" stopColor="currentColor" stopOpacity=".015" />
            </linearGradient>
          </defs>
          <path className={styles.chartGrid} d="M0 25H280 M0 52H280 M0 79H280" />
          <path d={`${path} V${chartFloor} H0 Z`} fill="url(#hero-visit-fill)" />
          <path className={styles.chartLine} d={path} />
          {selected && <path className={styles.chartGuide} d={`M${selected.x} 5V${chartFloor}`} />}
          <circle className={styles.chartEnd} cx={(selected ?? last).x} cy={(selected ?? last).y} r="3" />
        </svg>
        <input
          className={styles.chartScrubber}
          type="range"
          min="0"
          max={points.length - 1}
          value={activeIndex}
          aria-label={`Sample ${metric}, ${trend.label.toLowerCase()}`}
          aria-valuetext={`${activeLabel}, ${activeValue} ${metric}`}
          onFocus={() => setPosition(current => current ?? points.length - 1)}
          onBlur={() => setPosition(null)}
          onChange={event => setPosition(event.currentTarget.valueAsNumber)}
          onPointerMove={event => {
            if (event.pointerType !== 'mouse') return;
            const { left, width } = event.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (event.clientX - left) / width));
            setPosition(Math.round(ratio * (points.length - 1)));
          }}
          onPointerLeave={() => setPosition(null)}
        />
        {selected && (
          <span className={styles.chartReadout} style={{ '--plot-x': `${selected.x / chartWidth * 100}%` } as CSSProperties} aria-hidden="true">
            {activeLabel} · <strong>{activeValue}</strong>
          </span>
        )}
      </div>
      <div className={styles.chartLabels} aria-hidden="true"><span>{trend.start}</span><span>{trend.end}</span></div>
    </div>
  );
}

function previewColors(system: ReturnType<typeof generateSystem>, mode: Mode): CSSProperties {
  const theme = system.theme(mode);
  const primary = theme.primary!;
  const ramp = system.theme('dark').primary!;
  const secondary = theme.secondary!;
  const chartShade = mode === 'dark' ? 300 : 700;

  return {
    colorScheme: mode,
    '--campaign-scene-bg': theme.background.hex(),
    '--campaign-scene-surface': theme.surface.hex(),
    '--campaign-scene-text': theme.text.hex(),
    '--campaign-scene-muted': theme.textSubtle.hex(),
    '--campaign-scene-edge': theme.border.hex(),
    '--campaign-scene-primary': primary.base.hex(),
    '--campaign-scene-on-primary': primary.onBase.hex(),
    '--campaign-scene-hover': primary.baseHover.hex(),
    '--campaign-scene-chart': (primary[chartShade] ?? primary.base).hex(),
    '--campaign-scene-chart-secondary': (secondary[chartShade] ?? secondary.base).hex(),
    '--campaign-scene-tint': primary.surface.hex(),
    '--campaign-scene-on-tint': primary.onSurface.hex(),
    '--campaign-scene-tint-edge': primary.border.hex(),
    '--scene-focus': primary.baseFocusRing.hex(),
    '--campaign-art-light': (ramp[300] ?? ramp.base).hex(),
    '--campaign-art-ink': (ramp[900] ?? ramp.surface).hex(),
    '--campaign-art-deep': (ramp[950] ?? ramp.surface).hex(),
  } as CSSProperties;
}

export default function SystemPreview() {
  const [brand, setBrand] = useState(brands[0].color);
  const [hex, setHex] = useState(brands[0].color.toUpperCase());
  const [mode, setMode] = useState<Mode>('light');
  const [blendBrand, setBlendBrand] = useState(false);
  const [period, setPeriod] = useState<Period>('week');
  const [channel, setChannel] = useState<Channel | 'all'>('all');
  const [metric, setMetric] = useState<Metric>('visits');
  const [launched, setLaunched] = useState(false);
  const previousBrand = useRef(brand);
  const ribbonLight = useRef<HTMLDivElement>(null);
  const system = useMemo(() => generateSystem(brand, { level: 'aa', neutralHue: 'auto' }), [brand]);
  const trend = periods[period];
  const activeChannels = channels.filter(source => channel === 'all' || source.key === channel);
  const visits = trend.direct.map((_, index) => total(activeChannels.map(source => trend[source.key][index])));
  const orders = trend.direct.map((_, index) => total(activeChannels.map(source => Math.round(trend[source.key][index] * source.rate))));
  const chartValues = metric === 'visits' ? visits : orders;
  const conversionRate = total(orders) / total(visits) * 100;
  const channelVisits = channels.map(source => total(trend[source.key]));
  const allVisits = total(channelVisits);

  useEffect(() => {
    if (previousBrand.current === brand) return;
    previousBrand.current = brand;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const sweep = ribbonLight.current?.animate([
      { transform: 'translateX(-45%) rotate(-39deg)', opacity: 0 },
      { opacity: 0.3, offset: 0.42 },
      { transform: 'translateX(88%) rotate(-39deg)', opacity: 0 },
    ], { duration: 650, easing: 'cubic-bezier(0.2, 0.55, 0.3, 1)' });

    return () => sweep?.cancel();
  }, [brand]);

  function selectBrand(color: string) {
    setBlendBrand(true);
    setBrand(color.toLowerCase());
    setHex(color.toUpperCase());
  }

  function editHex(value: string) {
    setHex(value);
    if (/^#?[0-9a-f]{6}$/i.test(value)) {
      setBlendBrand(true);
      setBrand(`#${value.replace(/^#/, '').toLowerCase()}`);
    }
  }

  function selectMode(nextMode: Mode) {
    if (nextMode === mode) return;
    setBlendBrand(false);
    setMode(nextMode);
  }

  return (
    <section className={styles.preview} aria-label="Interactive campaign color preview">
      <div className={styles.toolbar}>
        <div className={styles.brandField}>
          <label htmlFor="hero-brand-hex">Brand color</label>
          <div className={styles.brandInput}>
            <label className={styles.colorPicker} style={{ backgroundColor: brand }} title="Pick a custom color">
              <Plus size={13} aria-hidden="true" />
              <input
                type="color"
                value={brand}
                aria-label="Pick a custom brand color"
                onChange={event => selectBrand(event.target.value)}
              />
            </label>
            <input
              id="hero-brand-hex"
              type="text"
              value={hex}
              maxLength={7}
              spellCheck={false}
              autoComplete="off"
              onChange={event => editHex(event.target.value)}
              onBlur={() => setHex(brand.toUpperCase())}
            />
          </div>
        </div>
        <div className={styles.modes} role="group" aria-label="Preview appearance">
          <button type="button" aria-label="Light preview" aria-pressed={mode === 'light'} onClick={() => selectMode('light')} title="Light preview"><Sun size={13} aria-hidden="true" /><span>Light</span></button>
          <button type="button" aria-label="Dark preview" aria-pressed={mode === 'dark'} onClick={() => selectMode('dark')} title="Dark preview"><Moon size={12} aria-hidden="true" /><span>Dark</span></button>
        </div>
      </div>
      <div className={styles.presets} role="group" aria-label="Brand presets">
        {brands.map(({ name, color }) => (
          <button key={color} type="button" style={{ '--swatch-color': color } as CSSProperties} aria-pressed={brand === color} onClick={() => selectBrand(color)}>
            <span className={styles.swatch} aria-hidden="true" />
            {name}
          </button>
        ))}
      </div>
      <div className={styles.scene} data-blend-brand={blendBrand || undefined} style={previewColors(system, mode)}>
        <div className={styles.cover}>
          <div className={styles.art} aria-hidden="true">
            <div className={styles.orbitFar} />
            <div className={styles.orbitNear} />
            <div className={styles.ribbonLight} ref={ribbonLight} />
          </div>
          <div className={styles.coverCopy}>
            <p>Autumn campaign</p>
            <h2>Afterglow</h2>
            <button className={styles.launch} type="button" aria-disabled={launched} onClick={() => setLaunched(true)}>
              <span aria-live="polite">{launched ? 'Launched' : 'Launch campaign'}</span>
              {launched ? <Check size={14} aria-hidden="true" /> : <ArrowUpRight size={14} aria-hidden="true" />}
            </button>
          </div>
        </div>
        <div className={styles.performance}>
          <div className={styles.performanceHeading}>
            <h3>Campaign performance</h3>
            <div className={styles.periods} role="group" aria-label="Performance period">
              <button type="button" aria-label="Last 7 days" aria-pressed={period === 'week'} onClick={() => setPeriod('week')}>7d</button>
              <button type="button" aria-label="Last 30 days" aria-pressed={period === 'month'} onClick={() => setPeriod('month')}>30d</button>
            </div>
          </div>
          <div className={styles.metrics}>
            <div className={styles.metricsDetail} aria-live="polite">
              <span>{metric === 'visits' ? 'Visits' : 'Orders'}</span>
              <strong>{formatVisits.format(total(chartValues))}</strong>
              <span className={styles.seriesName}>{channels.find(source => source.key === channel)?.label ?? 'All channels'}</span>
            </div>
            <PerformanceChart key={period} period={period} values={chartValues} metric={metric} />
          </div>
          <div className={styles.breakdown}>
            <div className={styles.channels}>
              <div className={styles.breakdownHeading}>
                <h3>Traffic sources</h3>
                <button className={styles.allChannels} type="button" aria-pressed={channel === 'all'} onClick={() => setChannel('all')}>All<span> channels</span></button>
              </div>
              <div className={styles.channelBar} aria-hidden="true">
                {channels.map((source, index) => (
                  <span key={source.key} data-channel={source.key} data-muted={channel !== 'all' && channel !== source.key} style={{ flexGrow: channelVisits[index] }} />
                ))}
              </div>
              <div className={styles.channelButtons} role="group" aria-label="Filter by traffic source">
                {channels.map((source, index) => (
                  <button key={source.key} type="button" data-channel={source.key} aria-pressed={channel === source.key} onClick={() => setChannel(source.key)}>
                    <span>{source.label}</span>
                    <strong>{Math.round(channelVisits[index] / allVisits * 100)}%</strong>
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.conversions}>
              <h3>Conversion rate</h3>
              <div className={styles.conversionStat}>
                <span className={styles.conversionRing} style={{ '--conversion-fill': `${conversionRate}%` } as CSSProperties} aria-hidden="true" />
                <div aria-live="polite">
                  <strong>{conversionRate.toFixed(1)}%</strong>
                  <span>{formatVisits.format(total(orders))} orders</span>
                </div>
              </div>
              <button type="button" className={styles.plotOrders} aria-pressed={metric === 'orders'} onClick={() => setMetric(metric === 'visits' ? 'orders' : 'visits')}>
                {metric === 'orders' ? 'Plot visits' : 'Plot orders'}
                <ArrowUpRight size={12} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className={styles.previewFoot}>
        <span>Colors generated by Colore</span>
        <Link href={`${siteLinks.playground}?seed=${encodeURIComponent(brand)}`}>Open in Playground <ArrowUpRight size={13} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
