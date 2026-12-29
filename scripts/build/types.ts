import { Generations } from '@pkmn/data';
import { Dex } from '@pkmn/dex';
import { NON_ATTACKING_TYPES, SHADOW_TYPE_ID } from '../history/chart.ts';
import { marker } from '../history/markers.ts';
import type { Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import type { RawType } from '../pipeline/rawTypes';
import { ShadowTypeSchema, TypeSchema, type PokemonType } from '../schema/moves.ts';
import { pokeapiNames } from './lib/pokeapiNames';
import { hiddenPowerOf, immunitiesOf } from './lib/typeFacts.ts';

/** @pkmn `damageTaken` codes: 0 normal, 1 weakness, 2 resistance, 3 immunity. */
const MULTIPLIER: Readonly<Record<number, number>> = { 0: 1, 1: 2, 2: 0.5, 3: 0 };

/** Types that can attack. @pkmn lists Stellar as a type, but no move of it hits and no type takes damage from it. */
export const attackingTypes = () => Dex.types.all().filter(t => t.exists && !NON_ATTACKING_TYPES.has(toId(t.name)));

/** The `???` type: only `@pkmn/data` holds it, in Generations 2 to 4. Its ID is unrelated to the presence state `unknown` (spec 9.1). */
export const UNKNOWN_TYPE = { id: 'unknown', name: '???', introducedIn: 2, lastGeneration: 4 } as const;

/** The generations of `UNKNOWN_TYPE`, first to last. */
export const UNKNOWN_GENERATIONS: readonly number[] = Array.from({ length: UNKNOWN_TYPE.lastGeneration - UNKNOWN_TYPE.introducedIn + 1 }, (_, i) => UNKNOWN_TYPE.introducedIn + i);

type GenerationsLike = { get(generation: never): { types: { get(name: string): { exists?: boolean } | undefined } } };

/** The generations (1 to 9) in which `@pkmn/data` lists `???`. */
export function pkmnUnknownGenerations(generations: GenerationsLike = new Generations(Dex) as unknown as GenerationsLike): number[] {
  const held: number[] = [];
  for (let generation = 1; generation <= 9; generation++) {
    if (generations.get(generation as never).types.get(UNKNOWN_TYPE.name)?.exists) held.push(generation);
  }
  return held;
}

/** A sentence when `@pkmn/data` disagrees with `UNKNOWN_TYPE` about the generations that hold `???` (spec 9.1), else undefined. */
export function unknownTypeProblem(held: readonly number[]): string | undefined {
  if (held.length === UNKNOWN_GENERATIONS.length && held.every((g, i) => g === UNKNOWN_GENERATIONS[i])) return undefined;
  return `@pkmn/data holds ${UNKNOWN_TYPE.name} in generations [${held.join(', ')}], and the build expects introducedIn ${UNKNOWN_TYPE.introducedIn} to lastGeneration ${UNKNOWN_TYPE.lastGeneration}`;
}

/**
 * Builds one record per @pkmn type (Stellar included), the `???` record and, from its PokeAPI row alone, the Shadow record (spec 9.2).
 * `introducedIn` is PokeAPI's `generation_id`, because @pkmn gives every type gen 0 (spec 6.1).
 * `???` takes a neutral top-level chart over the attacking types, and its history rewrites the smaller chart of each group.
 */
export function buildTypes(rows: readonly RawType[], crosswalk: Crosswalk): Record<string, PokemonType> {
  const problem = unknownTypeProblem(pkmnUnknownGenerations());
  if (problem) throw new Error(problem);
  const types = Dex.types.all().filter(t => t.exists);
  const ids = new Map(types.map(t => [toId(t.name), t]));
  if (ids.size !== types.length) throw new Error('two @pkmn types share a pkdex ID');
  const shadow = rows.find(r => r.name === SHADOW_TYPE_ID);
  const names = pokeapiNames('type', rows.filter(r => r !== shadow), new Set(ids.keys()), crosswalk);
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
    const immuneTo = immunitiesOf(t.id, 9);
    const hiddenPower = hiddenPowerOf(t.id);
    out[id] = TypeSchema.parse({ id, name: t.name, sourceIds: sourceIds(t.id, pokeapi), introducedIn, damageTaken, ...(immuneTo ? { immuneTo } : {}), ...(hiddenPower ? { hiddenPower } : {}) });
  }
  const { id, name, introducedIn, lastGeneration } = UNKNOWN_TYPE;
  out[id] = TypeSchema.parse({ id, name, sourceIds: { pokeapi: 'unknown' }, introducedIn, lastGeneration, damageTaken: Object.fromEntries(attackers.map(a => [toId(a), 1])) });
  if (shadow) {
    const shadowName = shadow.typenames[0]?.name;
    if (!shadowName) throw new Error('the PokeAPI shadow type has no English name');
    out[SHADOW_TYPE_ID] = ShadowTypeSchema.parse({ id: SHADOW_TYPE_ID, name: shadowName, sourceIds: sourceIds(undefined, shadow.name), introducedIn: shadow.generation_id, damageTaken: marker('no-source') }) as unknown as PokemonType;
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a < b ? -1 : 1));
}
