import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { colore } from '../dist/colore.esm.js';
import { ToolError } from './errors.mjs';

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
}

/** Decode a non-interlaced PNG to RGBA bytes. */
export function decodePng(buffer) {
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (!signature.every((byte, i) => buffer[i] === byte)) throw new ToolError('Not a PNG file');
  let offset = 8;
  let width = 0, height = 0, depth = 0, type = 0, interlace = 0;
  let palette, transparency;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const kind = buffer.toString('ascii', offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (kind === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      depth = data[8];
      type = data[9];
      interlace = data[12];
    } else if (kind === 'PLTE') palette = data;
    else if (kind === 'tRNS') transparency = data;
    else if (kind === 'IDAT') idat.push(data);
    else if (kind === 'IEND') break;
    offset += 12 + length;
  }
  if (interlace) throw new ToolError('Interlaced PNGs are not supported; re-save the image without interlacing');
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (!channels) throw new ToolError(`Unsupported PNG color type ${type}`);
  if (depth === 16 ? false : depth !== 8 && type !== 3 && type !== 0) {
    throw new ToolError(`Unsupported PNG bit depth ${depth}`);
  }
  const raw = inflateSync(Buffer.concat(idat));
  const bitsPerPixel = channels * depth;
  const stride = Math.ceil((width * bitsPerPixel) / 8);
  const bpp = Math.max(1, bitsPerPixel >> 3);
  const pixels = Buffer.alloc(width * height * 4);
  let previous = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const left = x >= bpp ? line[x - bpp] : 0;
      const up = previous[x];
      const upLeft = x >= bpp ? previous[x - bpp] : 0;
      if (filter === 1) line[x] = (line[x] + left) & 255;
      else if (filter === 2) line[x] = (line[x] + up) & 255;
      else if (filter === 3) line[x] = (line[x] + ((left + up) >> 1)) & 255;
      else if (filter === 4) line[x] = (line[x] + paeth(left, up, upLeft)) & 255;
    }
    for (let x = 0; x < width; x++) {
      const out = (y * width + x) * 4;
      const sample = (i) => {
        if (depth === 16) return line[(x * channels + i) * 2];
        if (depth === 8) return line[x * channels + i];
        const bit = x * depth;
        const value = (line[bit >> 3] >> (8 - depth - (bit & 7))) & ((1 << depth) - 1);
        return type === 3 ? value : Math.round((value * 255) / ((1 << depth) - 1));
      };
      if (type === 3) {
        const index = sample(0);
        pixels[out] = palette[index * 3];
        pixels[out + 1] = palette[index * 3 + 1];
        pixels[out + 2] = palette[index * 3 + 2];
        pixels[out + 3] = transparency && index < transparency.length ? transparency[index] : 255;
      } else if (type === 0 || type === 4) {
        pixels[out] = pixels[out + 1] = pixels[out + 2] = sample(0);
        pixels[out + 3] = type === 4 ? sample(1) : 255;
      } else {
        pixels[out] = sample(0);
        pixels[out + 1] = sample(1);
        pixels[out + 2] = sample(2);
        pixels[out + 3] = type === 6 ? sample(3) : 255;
      }
    }
    previous = line;
  }
  return { width, height, pixels };
}

const COLOR_VALUE = String.raw`#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|hsla?\([^)]*\)|oklch\([^)]*\)|[a-zA-Z]+`;
const ELEMENT = /<(rect|circle|ellipse|path|polygon|polyline|line|text|stop|g|use)\b([^>]*)>/gi;

function attr(attrs, name) {
  const direct = new RegExp(String.raw`(?:^|\s)${name}\s*=\s*["']([^"']*)["']`, 'i').exec(attrs);
  if (direct) return direct[1];
  const style = /style\s*=\s*["']([^"']*)["']/i.exec(attrs);
  const inStyle = style && new RegExp(String.raw`(?:^|;)\s*${name}\s*:\s*([^;]+)`, 'i').exec(style[1]);
  return inStyle ? inStyle[1].trim() : undefined;
}

const num = (value, fallback = 0) => {
  const n = parseFloat(value ?? '');
  return Number.isFinite(n) ? n : fallback;
};

/** Estimate painted area so larger shapes carry more weight. */
function svgArea(tag, attrs, text) {
  switch (tag) {
    case 'rect': return Math.max(1, num(attr(attrs, 'width'), 10) * num(attr(attrs, 'height'), 10));
    case 'circle': return Math.max(1, Math.PI * num(attr(attrs, 'r'), 5) ** 2);
    case 'ellipse': return Math.max(1, Math.PI * num(attr(attrs, 'rx'), 5) * num(attr(attrs, 'ry'), 5));
    case 'text': return Math.max(1, num(attr(attrs, 'font-size'), 16) ** 2 * 0.5 * Math.max(1, text.length));
    case 'path': {
      const nums = (attr(attrs, 'd') ?? '').match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
      if (nums.length < 4) return 10;
      const xs = nums.filter((_, i) => i % 2 === 0);
      const ys = nums.filter((_, i) => i % 2 === 1);
      return Math.max(10, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) * 0.6);
    }
    case 'polygon': case 'polyline': {
      const nums = (attr(attrs, 'points') ?? '').match(/-?\d*\.?\d+/g)?.map(Number) ?? [];
      const xs = nums.filter((_, i) => i % 2 === 0);
      const ys = nums.filter((_, i) => i % 2 === 1);
      return xs.length ? Math.max(10, (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) * 0.6) : 10;
    }
    default: return 50;
  }
}

function svgColors(text) {
  const counts = new Map();
  const add = (value, weight) => {
    if (!value || /^(none|currentcolor|transparent|inherit|url)/i.test(value.trim())) return;
    let hex;
    try { hex = colore(value.trim()).hex(); } catch { return; }
    counts.set(hex, (counts.get(hex) ?? 0) + weight);
  };
  for (const match of text.matchAll(ELEMENT)) {
    const [, rawTag, attrs] = match;
    const tag = rawTag.toLowerCase();
    const after = text.slice(match.index + match[0].length, match.index + match[0].length + 200);
    const area = svgArea(tag, attrs, tag === 'text' ? after.split('<')[0] : '');
    add(attr(attrs, 'fill'), area);
    const stroke = attr(attrs, 'stroke');
    if (stroke) add(stroke, Math.sqrt(area) * Math.max(1, num(attr(attrs, 'stroke-width'), 1)) * 4);
    add(attr(attrs, 'stop-color'), area);
  }
  // Give colors found in <style> rules a low weight since their painted area is unknown.
  for (const rule of text.matchAll(new RegExp(String.raw`(?:fill|stroke|stop-color)\s*:\s*(${COLOR_VALUE})`, 'g'))) add(rule[1], 20);
  return counts;
}

function rasterColors({ width, height, pixels }) {
  const counts = new Map();
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 60000)));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      if (pixels[i + 3] < 128) continue;
      const key = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2];
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  const out = new Map();
  for (const [key, count] of counts) out.set(`#${key.toString(16).padStart(6, '0')}`, count);
  return out;
}

/**
 * Merge near-identical colors (ΔEOK < 0.04, e.g. anti-aliased edges), keeping
 * the most common exact color as the representative.
 */
function cluster(counts) {
  const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3000);
  const groups = [];
  for (const [hex, count] of entries) {
    const color = colore(hex);
    const group = groups.find(g => g.color.deltaEOK(color) < 0.04);
    if (group) group.count += count;
    else groups.push({ hex, color, count });
  }
  return groups;
}

/**
 * Rank an image's colors. `brand` holds the chromatic colors most likely to be
 * the brand (frequent and saturated); `neutrals` the grays, whites and blacks.
 */
export function extractColors(path) {
  let buffer;
  try { buffer = readFileSync(path); } catch { throw new ToolError(`Cannot read ${path}`); }
  const head = buffer.subarray(0, 512).toString('utf8');
  let counts;
  if (/\.svg$/i.test(path) || /<svg[\s>]/i.test(head)) counts = svgColors(buffer.toString('utf8'));
  else if (buffer[0] === 0x89 && buffer[1] === 0x50) counts = rasterColors(decodePng(buffer));
  else {
    throw new ToolError(
      'Only SVG and PNG images are supported. Convert first, for example `sips -s format png logo.jpg --out logo.png` ' +
      'on macOS or `magick logo.webp logo.png`.'
    );
  }
  const groups = cluster(counts);
  const total = groups.reduce((sum, g) => sum + g.count, 0) || 1;
  const describe = (g) => {
    const o = g.color.toOklch();
    return {
      hex: g.hex,
      share: Number((g.count / total).toFixed(3)),
      oklch: { l: Number(o.l.toFixed(3)), c: Number(o.c.toFixed(3)), h: Number((Number.isFinite(o.h) ? o.h : 0).toFixed(1)) },
    };
  };
  const chromatic = groups.filter(g => g.color.toOklch().c >= 0.04);
  const neutral = groups.filter(g => g.color.toOklch().c < 0.04);
  const score = (g) => (g.count / total) * (0.35 + Math.min(g.color.toOklch().c, 0.25) * 4);
  const brand = chromatic.filter(g => g.count / total >= 0.005).sort((a, b) => score(b) - score(a)).slice(0, 6).map(describe);
  return {
    path,
    brand,
    neutrals: neutral.sort((a, b) => b.count - a.count).slice(0, 4).map(describe),
    suggestion: brand[0]?.hex ?? null,
  };
}
