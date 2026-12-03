import type { DTCGDocument, DTCGToken } from '@colore/system/dtcg';

export type PaletteColor = {
  familyId: string;
  familyName: string;
  shade: number;
  hex: string;
};

export type NamedPalette = {
  id: string;
  name: string;
  colors: PaletteColor[];
};

const schema = 'https://www.designtokens.org/schemas/2025.10/format.json';

export function paletteColorKey(color: PaletteColor): string {
  return `${color.familyId}:${color.shade}`;
}

function slugify(value: string): string {
  return value.normalize('NFKD')
    .replace(/\p{Mark}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '');
}

function normalizeHex(value: string): string {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim());
  if (!match) throw new Error('Palette exports require opaque sRGB hex colors.');

  const digits = match[1].toLowerCase();
  return `#${digits.length === 3 ? Array.from(digits, digit => digit.repeat(2)).join('') : digits}`;
}

function groupColors(colors: PaletteColor[]) {
  const groups = new Map<string, { name: string; stem: string; shades: Map<number, string> }>();
  for (const { familyId, familyName, shade, hex } of colors) {
    if (!Number.isSafeInteger(shade) || shade < 0) {
      throw new Error('Palette export shade numbers must be non-negative integers.');
    }
    let group = groups.get(familyId);
    if (!group) {
      const nameSlug = slugify(familyName);
      const customStem = familyId.startsWith('custom-') && nameSlug
        ? (nameSlug.startsWith('custom-') ? nameSlug : `custom-${nameSlug}`)
        : '';
      const stem = customStem || slugify(familyId) || nameSlug || 'color';
      group = { name: familyName.trim() || stem, stem, shades: new Map() };
      groups.set(familyId, group);
    }
    if (!group.shades.has(shade)) group.shades.set(shade, normalizeHex(hex));
  }

  const stems = new Set(Array.from(groups.values(), group => group.stem));
  const used = new Set<string>();
  return Array.from(groups.values(), ({ name, stem, shades }) => {
    let slug = stem;
    if (used.has(slug)) {
      let suffix = 2;
      do {
        slug = `${stem}-${suffix++}`;
      } while (used.has(slug) || stems.has(slug));
    }
    used.add(slug);
    return { name, slug, shades: Array.from(shades).sort(([left], [right]) => left - right) };
  });
}

function colorToken(hex: string): DTCGToken {
  const components = [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16) / 255);
  return { $type: 'color', $value: { colorSpace: 'srgb', components, hex } };
}

export type PaletteExportFormat = 'css' | 'tailwind' | 'json';

export function serializePalette(palette: NamedPalette, format: PaletteExportFormat, includePaletteName = true): {
  filename: string;
  content: string;
  mimeType: string;
} {
  const name = palette.name.trim() || 'Palette';
  const slug = includePaletteName ? slugify(name) || 'palette' : 'palette';
  const families = groupColors(palette.colors);

  if (format === 'css' || format === 'tailwind') {
    const prefix = includePaletteName ? `--color-${slug}-` : '--color-';
    const declarations = families.flatMap(family => family.shades.map(([shade, hex]) =>
      `  ${prefix}${family.slug}-${shade}: ${hex};`,
    ));
    // Tailwind CSS v4 turns --color-* variables in @theme into utilities such as bg-<name>-500.
    const tailwind = format === 'tailwind';
    return {
      filename: `colore-${slug}${tailwind ? '.theme' : ''}.css`,
      content: [tailwind ? '@theme {' : ':root {', ...declarations, '}', ''].join('\n'),
      mimeType: 'text/css;charset=utf-8',
    };
  }

  const familyGroups = Object.fromEntries(families.map(family => [family.slug, {
    $description: family.name,
    ...Object.fromEntries(family.shades.map(([shade, hex]) => [shade, colorToken(hex)])),
  }]));
  const document: DTCGDocument = {
    $schema: schema,
    colors: {
      $type: 'color',
      ...(includePaletteName ? { [slug]: { $description: name, ...familyGroups } } : familyGroups),
    },
  };
  return {
    filename: `colore-${slug}.tokens.json`,
    content: `${JSON.stringify(document, null, 2)}\n`,
    mimeType: 'application/json;charset=utf-8',
  };
}
