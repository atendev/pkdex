/** Why a value is missing. */
export type MissingCode = 'no-source' | 'did-not-exist' | 'none-in-this-game';

/**
 * A value that is missing, written where the value belongs. It reads in the raw JSON without the library.
 * `no-source`: no source supplies the value. `did-not-exist`: the mechanic or thing did not exist in that game.
 * `none-in-this-game`: an optional field the snapshot has that has no value in that game.
 */
export interface Missing {
  /** Why the value is missing. */
  missing: MissingCode;
  /** A plain sentence that gives the cause and never names the game. */
  note: string;
}

const CODES: ReadonlySet<unknown> = new Set<MissingCode>(['no-source', 'did-not-exist', 'none-in-this-game']);

/** True for a missing marker. Plain JavaScript treats the marker object as truthy, so test with this and never with `if (value)`. */
export function isMissing(value: unknown): value is Missing {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && 'missing' in value && 'note' in value && CODES.has((value as { missing: unknown }).missing) && typeof (value as { note: unknown }).note === 'string';
}
