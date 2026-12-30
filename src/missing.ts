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

/**
 * The places only a version group overlay fills with a marker, as `field` or `field.key` per record, so the record type does not list `Missing` there.
 * The overlay schemas and the view types both read this list.
 */
export const OVERLAY_ONLY_PLACES = {
  Move: ['type', 'power', 'accuracy', 'pp', 'critRatio', 'cooldown', 'duration', 'windUpFrames', 'executionFrames', 'range', 'plusMove', 'rogueMega', 'styles', 'effect', 'shortEffect', 'statChanges', 'ailments', 'drain', 'recoil', 'heal', 'multihit', 'ohko', 'hpCut',
    'alwaysCrits', 'breaksProtect', 'stalling', 'callsMove', 'thawsTarget', 'cures', 'switchesTarget', 'switchesUser', 'crashDamage', 'ignoresDefenseStages', 'ignoresEvasionStages', 'ignoresAbility', 'typeImmunity',
    'accuracyPerHit', 'noPpBoosts', 'ignoresRedirection', 'usableAsleep', 'boostedBySheerForce', 'stealsBoosts', 'smartTarget', 'defensiveStat', 'offensiveStat', 'offensiveStatOwner', 'fixedDamage', 'weather', 'fieldEffect', 'effectTurns'],
  ShadowMove: ['power', 'effect', 'shortEffect'],
  Forme: ['abilities', 'abilities.H', 'baseStats.atk', 'hiddenAbilityUnreleased', 'evYield'],
  Species: ['eggGroups'],
  PokemonType: ['immuneTo'],
} as const;

/** The marker for one code, with its fixed note. */
export const marker = (code: MissingCode): Missing => ({ missing: code, note: NOTES[code] });

const CODES: ReadonlySet<unknown> = new Set(Object.keys(NOTES));

/** True for a missing marker. Plain JavaScript treats the marker object as truthy, so test with this and never with `if (value)`. */
export function isMissing(value: unknown): value is Readonly<Missing> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && 'missing' in value && 'note' in value && CODES.has((value as { missing: unknown }).missing) && typeof (value as { note: unknown }).note === 'string';
}
