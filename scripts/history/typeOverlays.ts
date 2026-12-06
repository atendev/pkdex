import { isDeepStrictEqual } from 'node:util';
import type { Missing } from '../../src/missing.ts';
import type { PokemonType } from '../schema/moves.ts';
import { NON_ATTACKING_TYPES } from './chart.ts';
import { marker } from './markers.ts';

interface GroupLike { generation: number }

/** Whether a type exists in a generation: from `introducedIn` to `lastGeneration` (only `???` has one). */
export const typePresentAt = (type: Pick<PokemonType, 'introducedIn' | 'lastGeneration'>, generation: number): boolean =>
  generation >= type.introducedIn && generation <= (type.lastGeneration ?? Infinity);

/** Types that can attack. Stellar never attacks and `???` is never an attacking key (spec 9.1). */
const attacks = (type: PokemonType) => !NON_ATTACKING_TYPES.has(type.id);

/**
 * Writes each type's `history`: for every version group where the type exists and the chart differs from the snapshot,
 * the whole `damageTaken` of that group. The keys are exactly the attacking types present there, so an absent attacker
 * has no key, and a key no source supplies holds a `no-source` marker (spec 9.1, 10.1).
 */
export function buildTypeHistory(
  types: Readonly<Record<string, PokemonType>>,
  values: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>> | undefined,
  groups: Readonly<Record<string, GroupLike>>,
): Record<string, PokemonType> {
  const out: Record<string, PokemonType> = {};
  for (const [id, type] of Object.entries(types)) {
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation }] of Object.entries(groups)) {
      if (!typePresentAt(type, generation)) continue;
      const resolved = values?.[id]?.[group];
      if (resolved === undefined) continue;
      const chart: Record<string, number | Missing> = {};
      for (const attacker of Object.values(types)) {
        if (!attacks(attacker) || !typePresentAt(attacker, generation)) continue;
        const value = resolved[`damageTaken.${attacker.id}`];
        chart[attacker.id] = typeof value === 'number' ? value : marker('no-source');
      }
      const snapshot = Object.fromEntries(Object.entries(chart).map(([attacker]) => [attacker, type.damageTaken[attacker]]));
      const same = isDeepStrictEqual(chart, snapshot) && Object.keys(type.damageTaken).length === Object.keys(chart).length;
      if (!same) history[group] = { damageTaken: chart };
    }
    out[id] = Object.keys(history).length === 0 ? type : { ...type, history };
  }
  return out;
}
