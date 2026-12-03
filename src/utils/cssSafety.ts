
/** CSS.escape-compatible identifier escaping for generated custom properties. */
export function escapeCssIdentifier(value: string): string {
    if (typeof value !== 'string' || value.length === 0) {
        throw new Error('CSS identifier must be a non-empty string');
    }

    const codePoints = Array.from(value);
    let result = '';

    for (let index = 0; index < codePoints.length; index++) {
        const character = codePoints[index];
        const code = character.codePointAt(0)!;

        if (code === 0) {
            result += '\uFFFD';
            continue;
        }
        if ((code >= 1 && code <= 31) || code === 127) {
            result += `\\${code.toString(16)} `;
            continue;
        }
        if (
            (index === 0 && code >= 48 && code <= 57) ||
            (index === 1 && code >= 48 && code <= 57 && codePoints[0] === '-')
        ) {
            result += `\\${code.toString(16)} `;
            continue;
        }
        if (index === 0 && character === '-' && codePoints.length === 1) {
            result += '\\-';
            continue;
        }
        if (
            code >= 128 ||
            character === '-' ||
            character === '_' ||
            (code >= 48 && code <= 57) ||
            (code >= 65 && code <= 90) ||
            (code >= 97 && code <= 122)
        ) {
            result += character;
            continue;
        }
        // Hex escapes are unambiguous for structural punctuation such as `}` and
        // remain safe in CSS parsers that mishandle simple punctuation escapes.
        result += `\\${code.toString(16)} `;
    }

    return result;
}

/** Normalize the name portion used after `--` in Tailwind variables. */
export function cssVariableNamePrefix(prefix: unknown, context: string): string {
    if (typeof prefix !== 'string' || prefix.length === 0) {
        throw new Error(`${context} must be a non-empty string`);
    }
    return escapeCssIdentifier(prefix);
}

/** Prevent an option value from closing the generated selector rule. */
export function assertSafeCssSelector(selector: unknown, context: string): asserts selector is string {
    // eslint-disable-next-line no-control-regex -- control characters are deliberately rejected here
    if (typeof selector !== 'string' || selector.length === 0 || /[{}\u0000-\u001f\u007f]/.test(selector)) {
        throw new Error(`${context} must be a non-empty selector without braces or control characters`);
    }
}
