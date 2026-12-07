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

/** The fixed note for each code. A note gives the cause and never names the game, so equal causes give equal markers. */
export const NOTES: Readonly<Record<MissingCode, string>> = {
  'no-source': 'No source supplies this value.',
  'did-not-exist': 'The mechanic this value belongs to did not exist in this game.',
  'none-in-this-game': 'This optional value has no data in this game.',
};

/** The marker for one code, with its fixed note. */
export const marker = (code: MissingCode): Missing => ({ missing: code, note: NOTES[code] });

const CODES: ReadonlySet<unknown> = new Set(Object.keys(NOTES));

/** True for a missing marker. Plain JavaScript treats the marker object as truthy, so test with this and never with `if (value)`. */
export function isMissing(value: unknown): value is Missing {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && 'missing' in value && 'note' in value && CODES.has((value as { missing: unknown }).missing) && typeof (value as { note: unknown }).note === 'string';
}
