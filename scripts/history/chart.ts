/**
 * Type IDs that are never a key of a `damageTaken` chart (spec 9.1): `???` (ID `unknown`) never attacks,
 * and Stellar has no attacking hit.
 */
export const NON_ATTACKING_TYPES: ReadonlySet<string> = new Set(['unknown', 'stellar']);

export const SHADOW_TYPE_ID = 'shadow';

/** The version groups that hold the Shadow type and its moves (spec 9.2). */
export const SHADOW_GROUPS: readonly string[] = ['colosseum', 'xd'];
