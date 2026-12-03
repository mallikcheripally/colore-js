# Benchmarks

This folder contains repeatable micro-benchmarks that compare `colore-js` with 4 popular color libraries:

- `colorjs.io`
- `culori`
- `chroma-js`
- `tinycolor2`

## What Is Measured

Current benchmark suites:

1. Parse + HEX output
2. Parse + RGB output
3. WCAG contrast

Each benchmark runs these operations against a deterministic color dataset so runs are repeatable.
One benchmark "op" in output means one full dataset pass for that suite.

## Run

From repository root:

```bash
yarn bench
```

Quick mode (shorter run):

```bash
yarn bench:quick
```

JSON output:

```bash
yarn bench:json
```

## Prerequisites

1. Build Colore first (benchmark imports from built ESM artifacts):

```bash
yarn build
```

2. Install benchmark dependencies (in root):

```bash
yarn install
```

## Caveats

- This is a micro-benchmark harness, not a full application benchmark.
- Results depend on Node version, CPU, OS, thermal state, and background load.
- Avoid comparing runs across different machines/environments without normalization.
- If one library is not installed, the runner skips it and prints a reason.
