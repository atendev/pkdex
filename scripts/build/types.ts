import { Dex } from '@pkmn/dex';
import type { Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import type { RawType } from '../pipeline/rawTypes';
import { TypeSchema, type PokemonType } from '../schema/moves.ts';
import { pokeapiNames } from './lib/pokeapiNames';

/** @pkmn `damageTaken` codes: 0 normal, 1 weakness, 2 resistance, 3 immunity. */
const MULTIPLIER: Readonly<Record<number, number>> = { 0: 1, 1: 2, 2: 0.5, 3: 0 };

/** Types that can attack. @pkmn lists Stellar as a type, but no move of it hits and no type takes damage from it. */
export const attackingTypes = () => Dex.types.all().filter(t => t.exists && t.name !== 'Stellar');

/** The `???` type: only `@pkmn/data` holds it, in Generations 2 to 4. Its ID is unrelated to the presence state `unknown` (spec 9.1). */
export const UNKNOWN_TYPE = { id: 'unknown', name: '???', introducedIn: 2, lastGeneration: 4 } as const;

/**
 * Builds one record per @pkmn type (Stellar included) and the `???` record. The PokeAPI `shadow` row drops through the crosswalk.
 * `introducedIn` is PokeAPI's `generation_id`, because @pkmn gives every type gen 0 (spec 6.1).
 * `???` takes a neutral top-level chart over the attacking types, and its history rewrites the smaller chart of each group.
 */
export function buildTypes(rows: readonly RawType[], crosswalk: Crosswalk): Record<string, PokemonType> {
  const types = Dex.types.all().filter(t => t.exists);
  const ids = new Map(types.map(t => [toId(t.name), t]));
  if (ids.size !== types.length) throw new Error('two @pkmn types share a pkdex ID');
  const names = pokeapiNames('type', rows, new Set(ids.keys()), crosswalk);
  const generation = new Map(rows.map(r => [r.name, r.generation_id]));
  const attackers = attackingTypes().map(t => t.name);

  const out: Record<string, PokemonType> = {};
  for (const id of [...ids.keys()].sort()) {
    const t = ids.get(id)!;
    const pokeapi = names.get(id);
    const introducedIn = pokeapi === undefined ? undefined : generation.get(pokeapi);
    if (introducedIn === undefined) throw new Error(`type ${id}: no PokeAPI row gives its generation`);
    const damageTaken: Record<string, number> = {};
    for (const attacker of attackers) {
      const code = (t.damageTaken as Record<string, number>)[attacker];
      const multiplier = code === undefined ? undefined : MULTIPLIER[code];
      if (multiplier === undefined) throw new Error(`type ${id}: @pkmn has no damage code for ${attacker}`);
      damageTaken[toId(attacker)] = multiplier;
    }
    out[id] = TypeSchema.parse({ id, name: t.name, sourceIds: sourceIds(t.id, pokeapi), introducedIn, damageTaken });
  }
  const { id, name, introducedIn, lastGeneration } = UNKNOWN_TYPE;
  out[id] = TypeSchema.parse({ id, name, sourceIds: { pokeapi: 'unknown' }, introducedIn, lastGeneration, damageTaken: Object.fromEntries(attackers.map(a => [toId(a), 1])) });
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a < b ? -1 : 1));
}
