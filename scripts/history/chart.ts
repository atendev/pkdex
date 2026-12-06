/**
 * Type IDs that are never a key of a `damageTaken` chart (spec 9.1, 9.2): `???` (ID `unknown`) never attacks,
 * Stellar has no attacking hit, and the Shadow type sits outside the chart.
 */
export const NON_ATTACKING_TYPES: ReadonlySet<string> = new Set(['unknown', 'stellar', 'shadow']);
