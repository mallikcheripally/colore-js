import { Color } from '../../src/core/Color';
import { generateSystem } from '../../src/system/generator';
import { audit } from '../../src/audit/auditor';

type Leaf = { path: string; $type?: string; $value: { colorSpace: string; components: number[]; alpha?: number; hex?: string } };

function leaves(node: Record<string, unknown>, path: string[] = []): Leaf[] {
  const out: Leaf[] = [];
  for (const [key, value] of Object.entries(node)) {
    if (key.startsWith('$') || !value || typeof value !== 'object') continue;
    const child = value as Record<string, unknown>;
    if ('$value' in child) out.push({ path: [...path, key].join('.'), ...(child as Omit<Leaf, 'path'>) });
    else out.push(...leaves(child, [...path, key]));
  }
  return out;
}

describe('Integration: system DTCG export', () => {
  const system = generateSystem('#2563eb');
  const doc = system.toDTCG() as unknown as Record<string, unknown>;
  const tokens = leaves(doc);
  const byPath = new Map(tokens.map(token => [token.path, token]));

  it('declares the DTCG 2025.10 schema and color groups for both modes', () => {
    expect(doc.$schema).toBe('https://www.designtokens.org/schemas/2025.10/format.json');
    expect(tokens.length).toBeGreaterThan(20);
    for (const path of [
      'colors.light.background',
      'colors.light.text',
      'colors.light.primary.base',
      'colors.light.primary.baseHover',
      'colors.dark.primary.baseFocusRing',
    ]) {
      expect(byPath.has(path)).toBe(true);
    }
  });

  it('writes every token as a typed OKLCH color whose hex matches its components', () => {
    for (const token of tokens) {
      expect(token.$type).toBe('color');
      expect(token.$value.colorSpace).toBe('oklch');
      expect(token.$value.components).toHaveLength(3);
      token.$value.components.forEach(component => expect(Number.isFinite(component)).toBe(true));
      const [l, c, h] = token.$value.components;
      const fromComponents = Color.oklch(l, c, h).hex();
      expect(fromComponents).toBe(token.$value.hex);
    }
  });

  it('matches the system colors and keeps text pairs accessible', () => {
    const hex = (path: string) => byPath.get(path)!.$value.hex!;
    expect(hex('colors.light.primary.base')).toBe(system.light!.primary!.base.hex());
    expect(hex('colors.dark.background')).toBe(system.dark!.background.hex());

    const result = audit(
      {
        lightText: hex('colors.light.text'),
        lightBackground: hex('colors.light.background'),
        darkText: hex('colors.dark.text'),
        darkBackground: hex('colors.dark.background'),
        onPrimary: hex('colors.light.onPrimary'),
        primaryBase: hex('colors.light.primaryBase'),
      },
      {
        pairs: [['lightText', 'lightBackground'], ['darkText', 'darkBackground'], ['onPrimary', 'primaryBase']],
        level: 'aa',
        autoPairs: false,
      }
    );
    expect(result.passed).toBe(true);
  });
});
