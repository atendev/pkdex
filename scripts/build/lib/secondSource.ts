/**
 * The check that keeps wiki prose out (ticket 027): text a wiki gives as the game's own ships only when a second, unrelated source has the same
 * words. Case, punctuation, accents and spacing are ignored, because each source types them its own way.
 */
export const comparable = (text: string): string =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export interface TextCheck<T> {
  passed: T[];
  /** The keys of the rows the second source does not have. */
  left: string[];
}

/** Splits `rows` by whether the second source gives the same words under the same key. */
export function checkSecondSource<T>(rows: readonly T[], keyOf: (row: T) => string, textOf: (row: T) => string, second: ReadonlyMap<string, string>): TextCheck<T> {
  const passed: T[] = [];
  const left: string[] = [];
  for (const row of rows) {
    const other = second.get(keyOf(row));
    if (other !== undefined && comparable(other) === comparable(textOf(row))) passed.push(row);
    else left.push(keyOf(row));
  }
  return { passed, left };
}
