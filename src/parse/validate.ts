/**
 * Non-throwing validation backed by the same grammar as the public parser.
 * Use `detectFormat()` to learn which format a valid string uses.
 */

import { parse } from './parser';

function parses(input: string): boolean {
  if (!input || typeof input !== 'string') return false;
  try {
    parse(input);
    return true;
  } catch {
    return false;
  }
}

export function isValidColor(input: string): boolean {
  return parses(input);
}
