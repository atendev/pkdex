import { Dex } from '@pkmn/dex';
import { REFERENCE_GROUPS } from './groups';

type GenerationNum = Parameters<typeof Dex.forGen>[0];

interface Entry {
  exists: boolean;
  isNonstandard?: string | null;
}

/**
 * Reading a species below generation 5, `@pkmn/dex` deletes its hidden ability from an object later generations
 * can share. Each earlier generation gets its own copy here, before anything reads a species.
 */
for (const generation of [1, 2, 3, 4] as const) {
  for (const entry of Object.values(Dex.forGen(generation).data.Species as Record<string, { abilities?: object }>)) {
    if (entry.abilities) entry.abilities = { ...entry.abilities };
  }
}

const held = <T extends Entry>(entry: T | undefined): T | undefined => (entry?.exists && entry.isNonstandard !== 'Future' ? entry : undefined);

/**
 * The `@pkmn` values of one generation, which every group of that generation starts from.
 * An entry the simulator keeps only as `Future` is not a value and reads as undefined.
 */
export function loadBase(generation: number) {
  if (!(generation in REFERENCE_GROUPS)) throw new Error(`no @pkmn base for generation ${generation}`);
  const dex = Dex.forGen(generation as GenerationNum);
  return {
    generation,
    species: (id: string) => held(dex.species.get(id)),
    move: (id: string) => held(dex.moves.get(id)),
    rawMove: (id: string): object => (dex.data.Moves as Record<string, object>)[id] ?? {},
    ability: (id: string) => held(dex.abilities.get(id)),
    item: (id: string) => held(dex.items.get(id)),
    type: (id: string) => held(dex.types.get(id)),
  };
}

export type Base = ReturnType<typeof loadBase>;
