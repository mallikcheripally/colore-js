#!/usr/bin/env node

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const entry = path.join(root, 'dist/fn/colore-fn.esm.js');
const historicalBaselinePath = path.join(root, 'benchmarks/baselines/find-accessible-lgc025.pre-change.json');

if (!fs.existsSync(entry)) {
    throw new Error('Missing built functional entry. Run "yarn build" first.');
}

const { ensureContrast } = await import(entry);
// Benchmarks the minimal-change search behind ensureContrast (formerly findAccessible).
const findAccessible = (color, background, options) => ensureContrast(color, background, options).color;
const historicalBaseline = JSON.parse(fs.readFileSync(historicalBaselinePath, 'utf8'));
const json = process.argv.includes('--json');
let sink = 0;

function percentile(values, fraction) {
    const ordered = [...values].sort((a, b) => a - b);
    return ordered[Math.min(ordered.length - 1, Math.floor(ordered.length * fraction))];
}

function measure(operation, iterations = 1000, batches = 41) {
    for (let i = 0; i < 500; i += 1) sink += operation().length;
    const samples = [];
    for (let batch = 0; batch < batches; batch += 1) {
        const started = process.hrtime.bigint();
        for (let i = 0; i < iterations; i += 1) sink += operation().length;
        const elapsed = Number(process.hrtime.bigint() - started);
        samples.push(elapsed / iterations / 1e6);
    }
    return {
        medianMs: percentile(samples, 0.5),
        p95Ms: percentile(samples, 0.95),
    };
}

const scenarios = {
    defaultHue: () =>
        findAccessible('#94a3b8', '#f8fafc', {
            direction: 'darken',
        }),
    hue: () =>
        findAccessible('#94a3b8', '#f8fafc', {
            preserve: 'hue',
            direction: 'darken',
        }),
    both: () =>
        findAccessible('#94a3b8', '#f8fafc', {
            preserve: 'both',
            direction: 'darken',
        }),
    chromaFast: () =>
        findAccessible('#94a3b8', '#f8fafc', {
            preserve: 'chroma',
            direction: 'darken',
        }),
    chromaFallback: () =>
        findAccessible('oklch(70% 0.25 100)', '#ffffff', {
            preserve: 'chroma',
            direction: 'darken',
        }),
    hueHigh: () =>
        findAccessible('oklch(70% 0.25 100)', '#ffffff', {
            preserve: 'hue',
            direction: 'darken',
        }),
    apcaHue: () =>
        findAccessible('#94a3b8', '#f8fafc', {
            algorithm: 'apca',
            preserve: 'hue',
            direction: 'darken',
        }),
    apcaBoth: () =>
        findAccessible('#94a3b8', '#f8fafc', {
            algorithm: 'apca',
            preserve: 'both',
            direction: 'darken',
        }),
};

const results = Object.fromEntries(Object.entries(scenarios).map(([name, operation]) => [name, measure(operation)]));

// Add a small denominator floor before comparing ratios. It is negligible for
// real searches but prevents timer/scheduler noise in sub-microsecond fast
// paths from looking like an algorithmic regression.
const noiseFloorMs = 0.002;
const ratio = (candidate, baseline, metric) =>
    (results[candidate][metric] + noiseFloorMs) / (results[baseline][metric] + noiseFloorMs);

const gates = {
    bothMedian: ratio('both', 'hue', 'medianMs') <= 1.25,
    bothP95: ratio('both', 'hue', 'p95Ms') <= 1.25,
    apcaBothMedian: ratio('apcaBoth', 'apcaHue', 'medianMs') <= 1.25,
    apcaBothP95: ratio('apcaBoth', 'apcaHue', 'p95Ms') <= 1.25,
    chromaFastMedian: ratio('chromaFast', 'hue', 'medianMs') <= 1.5,
    chromaFallbackP95: ratio('chromaFallback', 'hueHigh', 'p95Ms') <= 4,
};

const currentEnvironment = {
    platform: process.platform,
    arch: process.arch,
    cpuModel: os.cpus()[0]?.model ?? 'unknown',
    nodeMajor: Number(process.versions.node.split('.')[0]),
};
const baselineEnvironment = historicalBaseline.environment;
const historicalApplicable =
    currentEnvironment.platform === baselineEnvironment.platform &&
    currentEnvironment.arch === baselineEnvironment.arch &&
    currentEnvironment.cpuModel === baselineEnvironment.cpuModel &&
    currentEnvironment.nodeMajor === baselineEnvironment.nodeMajor;
const historicalMaximum = 1 + historicalBaseline.maximumRegression;
const historicalComparison = {
    baselineId: historicalBaseline.id,
    portable: false,
    applicable: historicalApplicable,
    reason: historicalApplicable
        ? 'Current runtime matches the workstation baseline environment.'
        : 'Skipped: historical microsecond timings are not portable to this runtime/hardware.',
    environment: {
        baseline: baselineEnvironment,
        current: currentEnvironment,
    },
    baselineMs: historicalBaseline.metricsMs,
    maximumAllowedMs: {
        median: historicalBaseline.metricsMs.median * historicalMaximum,
        p95: historicalBaseline.metricsMs.p95 * historicalMaximum,
    },
    currentMs: results.defaultHue,
    ratios: {
        median: results.defaultHue.medianMs / historicalBaseline.metricsMs.median,
        p95: results.defaultHue.p95Ms / historicalBaseline.metricsMs.p95,
    },
    gates: historicalApplicable
        ? {
              defaultHueMedianWithin10Percent:
                  results.defaultHue.medianMs <= historicalBaseline.metricsMs.median * historicalMaximum,
              defaultHueP95Within10Percent:
                  results.defaultHue.p95Ms <= historicalBaseline.metricsMs.p95 * historicalMaximum,
          }
        : null,
};

const report = { results, relativeGates: gates, historicalComparison, sink };
if (json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else {
    console.table(results);
    console.table(gates);
    console.log(historicalComparison.reason);
    if (historicalComparison.gates) console.table(historicalComparison.gates);
}

const historicalFailed =
    historicalComparison.gates && Object.values(historicalComparison.gates).some((passed) => !passed);
if (Object.values(gates).some((passed) => !passed) || historicalFailed) {
    throw new Error('LGC-025 ensureContrast search performance regression gate failed.');
}
