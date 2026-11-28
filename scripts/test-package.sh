#!/bin/sh
# Packs the built library and loads it from a clean project with both
# ESM `import` and CommonJS `require`, the way consumers install it, then
# type-checks it from TypeScript across the common module resolution modes.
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

cat > types.ts <<'TS'
import { hexToRgb } from 'colore-js';
const rgb: string = hexToRgb('#ff5733');
// @ts-expect-error hexToRgb returns a string, so the types must not resolve to `any`
const wrong: number = hexToRgb('#ff5733');
TS
cp types.ts types.mts

cat > types.cts <<'TS'
import colore = require('colore-js');
const rgb: string = colore.hexToRgb('#ff5733');
// @ts-expect-error hexToRgb returns a string, so the types must not resolve to `any`
const wrong: number = colore.hexToRgb('#ff5733');
TS

TSC="$ROOT/node_modules/.bin/tsc"
check_types() {
    "$TSC" --noEmit --strict --skipLibCheck false --target es2020 \
        --moduleResolution "$1" --module "$2" "$3"
    echo "Types ok: moduleResolution $1, $3"
}

check_types node10 commonjs types.ts
check_types bundler esnext types.ts
check_types node16 node16 types.mts
check_types node16 node16 types.cts

cd "$ROOT"
