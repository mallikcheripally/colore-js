import { generateSystem } from '../../src/system/generator';

function parsedRules(css: string): CSSRule[] {
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    const rules = Array.from(style.sheet?.cssRules ?? []);
    style.remove();
    return rules;
}

const injected = 'x: #fff;\n}\nhtml { background';
const system = generateSystem('#2563eb', { modes: ['light', 'dark'], roles: ['primary', 'neutral'] });

describe('TST-006 CSS export safety', () => {
    test('system CSS escapes a malicious prefix into identifiers inside its own rules', () => {
        const css = system.toCSS({ prefix: injected });
        const rules = parsedRules(css);

        expect(rules).toHaveLength(2);
        expect((rules[0] as CSSStyleRule).selectorText).toBe(':root');
        expect(css).not.toContain('\n}\nhtml {');
        for (const rule of rules) {
            const style = (rule as CSSStyleRule).style;
            for (let i = 0; i < style.length; i++) {
                expect(style[i].startsWith('--')).toBe(true);
            }
        }
    });

    test('Tailwind CSS escapes a malicious prefix', () => {
        const declarations = system.toTailwindCss({ includeThemeDirective: false, prefix: injected });
        expect(declarations).not.toContain('\n}\nhtml {');
        const lightOnly = generateSystem('#2563eb', { modes: ['light'], roles: ['primary'] })
            .toTailwindCss({ includeThemeDirective: false, prefix: injected });
        const rules = parsedRules(`:root {\n${lightOnly}\n}`);
        expect(rules).toHaveLength(1);
    });

    test.each([':root } html {', ':root\n{', '', 'a{b}'])('rejects selector %j that could close the generated rule', selector => {
        expect(() => system.toCSS({ selector })).toThrow(/selector/);
        expect(() => system.toCSS({ darkSelector: selector })).toThrow(/selector/);
        expect(() => system.toTailwindCss({ darkSelector: selector })).toThrow(/selector/);
        expect(() => system.toShadcnCss({ selector })).toThrow(/selector/);
        expect(() => system.toShadcnCss({ darkSelector: selector })).toThrow(/selector/);
    });

    test('rejects empty or non-string prefixes', () => {
        expect(() => system.toCSS({ prefix: '' })).toThrow(/prefix/);
        expect(() => system.toTailwindCss({ prefix: 42 as never })).toThrow(/prefix/);
    });

    test('shadcn radius accepts CSS lengths only', () => {
        expect(system.toShadcnCss({ radius: '0.5rem' })).toContain('--radius: 0.5rem;');
        expect(system.toShadcnCss({ radius: '8px' })).toContain('--radius: 8px;');
        expect(() => system.toShadcnCss({ radius: '1rem; } html { color: red' })).toThrow(/radius/);
    });

    test('default exports still parse into the expected rules', () => {
        expect(parsedRules(system.toCSS())).toHaveLength(2);
        expect(parsedRules(system.toShadcnCss())).toHaveLength(2);
    });
});
