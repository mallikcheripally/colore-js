#!/bin/sh
# Packs the built library and loads it from a clean project with both
# ESM `import` and CommonJS `require`, the way consumers install it.
set -eu

ROOT=$(pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
export npm_config_cache="$TMP/.npm-cache"

TARBALL=$(npm pack --silent --pack-destination "$TMP")

cd "$TMP"
npm init -y >/dev/null
npm install --silent "$TMP/$TARBALL" >/dev/null

cat > esm.mjs <<'JS'
import { hexToRgb } from 'colore-js';
const out = hexToRgb('#ff5733');
if (out !== 'rgb(255, 87, 51)') throw new Error(`ESM import returned ${out}`);
console.log('ESM import ok:', out);
JS

cat > cjs.cjs <<'JS'
const { hexToRgb } = require('colore-js');
const out = hexToRgb('#ff5733');
if (out !== 'rgb(255, 87, 51)') throw new Error(`CJS require returned ${out}`);
console.log('CJS require ok:', out);
JS

node esm.mjs
node cjs.cjs

cd "$ROOT"
