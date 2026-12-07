import { Dex } from '@pkmn/dex';
import type { Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import type { RawNamedRow } from '../pipeline/rawTypes';
import type { TextRedactions } from '../pipeline/redactions';
import { AbilitySchema, type Ability } from '../schema/moves.ts';
import { availabilityOf } from './lib/availability';
import { pokeapiNames } from './lib/pokeapiNames';

/** Every non-CAP @pkmn ability. */
export function abilityCandidates() {
  return Dex.abilities.all().filter(a => a.isNonstandard !== 'CAP' && a.num > 0);
}

export function buildAbilities(rows: readonly RawNamedRow[], crosswalk: Crosswalk, redactions: TextRedactions): Record<string, Ability> {
  const candidates = abilityCandidates();
  const ids = new Map(candidates.map(a => [toId(a.name), a]));
  if (ids.size !== candidates.length) throw new Error('two @pkmn abilities share a pkdex ID');
  const names = pokeapiNames('ability', rows, new Set(ids.keys()), crosswalk);
  const pokeapiNumbers = new Map(rows.map(row => [row.name, row.id]));

  const out: Record<string, Ability> = {};
  for (const id of [...ids.keys()].sort()) {
    const a = ids.get(id)!;
    const effect = redactions.text('ability', id, 'effect', a.desc);
    const shortEffect = redactions.text('ability', id, 'shortEffect', a.shortDesc);
    out[id] = AbilitySchema.parse({
      id,
      name: a.name,
      sourceIds: sourceIds(a.id, names.get(id)),
      introducedIn: a.gen,
      num: pokeapiNumbers.get(names.get(id) ?? '') ?? a.num,
      availability: availabilityOf(a.isNonstandard),
      ...(effect ? { effect } : {}),
      ...(shortEffect ? { shortEffect } : {}),
      flags: Object.keys(a.flags).sort(),
    });
  }
  redactions.assertNoStale(['ability']);
  return out;
}
