import { ColorError } from '../core/types';

/** Throw a `ColorError` if `options` is not a plain object or has an unknown key. */
export function assertOptions(
  name: string,
  options: unknown,
  keys: readonly string[]
): void {
  const proto = typeof options === 'object' && options !== null ? Object.getPrototypeOf(options) : undefined;
  if (proto !== Object.prototype && proto !== null) {
    const got = Array.isArray(options) ? 'an array'
      : options === null ? 'null'
      : typeof options === 'object' ? (options as object).constructor?.name ?? 'object'
      : typeof options;
    throw new ColorError(`${name} options must be an object, got ${got}`);
  }
  for (const key of Object.keys(options as object)) {
    if (!keys.includes(key)) {
      throw new ColorError(`Unknown ${name} option: ${key}. Expected one of: ${keys.join(', ')}`);
    }
  }
}

/** Throw unless `value` is undefined or one of `allowed`. */
export function assertOneOf(label: string, value: unknown, allowed: readonly unknown[]): void {
  if (value !== undefined && !allowed.includes(value)) {
    throw new ColorError(
      `${label} must be one of ${allowed.map(v => JSON.stringify(v)).join(', ')}, got ${JSON.stringify(value)}`
    );
  }
}

/**
 * Validate a 0–100 adjustment amount (`lighten`, `darken`, `saturate`,
 * `desaturate`). Values strictly between 0 and 1 are rejected: they are
 * nearly always a 0–1 fraction meant as a percentage, and would otherwise
 * be a silent no-op (`darken(0.1)` moves lightness by 0.1%).
 */
export function assertPercentAmount(operation: string, amount: unknown): asserts amount is number {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || amount > 100) {
    throw new ColorError(`${operation} amount must be between 0 and 100, got ${String(amount)}`);
  }
  if (amount > 0 && amount < 1) {
    const percent = Number((amount * 100).toFixed(6));
    throw new ColorError(
      `${operation} amount is a percentage from 0 to 100, got ${amount}. For ${percent}%, pass ${percent}`
    );
  }
}

/**
 * Validate a 0–1 ratio. Values from 1 to 100 get a hint, since they are
 * nearly always a percentage (`mix(a, b, 30)`).
 */
export function assertUnitRatio(label: string, value: unknown): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
    const hint = typeof value === 'number' && value >= 2 && value <= 100
      ? `. For ${value}%, pass ${Number((value / 100).toFixed(6))}`
      : '';
    throw new ColorError(`${label} must be a finite number between 0 and 1, got ${String(value)}${hint}`);
  }
}

/** Throw unless `value` is an array; `usage` shows the correct call. */
export function assertArray(label: string, value: unknown, usage: string): asserts value is unknown[] {
  if (!Array.isArray(value)) {
    throw new ColorError(`${label} takes an array of colors: ${usage}`);
  }
}
