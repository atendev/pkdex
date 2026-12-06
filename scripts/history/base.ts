import { Dex } from '@pkmn/dex';
import { REFERENCE_GROUPS } from './groups';

type GenerationNum = Parameters<typeof Dex.forGen>[0];

interface Entry {
  exists: boolean;
  isNonstandard?: string | null;
}

let primed = false;

/**
 * Reading a species below generation 5, `@pkmn/dex` deletes its hidden ability from data later generations share.
 * Reading every later species first gives each of them its own copy.
 */
function primeLaterGenerations(): void {
  if (primed) return;
  for (const generation of [5, 6, 7, 8, 9] as const) Dex.forGen(generation).species.all();
  primed = true;
}

const held = <T extends Entry>(entry: T | undefined): T | undefined => (entry?.exists && entry.isNonstandard !== 'Future' ? entry : undefined);

/**
 * The `@pkmn` values of one generation, which every group of that generation starts from.
 * An entry the simulator keeps only as `Future` is not a value and reads as undefined.
 */
export function loadBase(generation: number) {
  if (!(generation in REFERENCE_GROUPS)) throw new Error(`no @pkmn base for generation ${generation}`);
  if (generation < 5) primeLaterGenerations();
  const dex = Dex.forGen(generation as GenerationNum);
  return {
    generation,
    species: (id: string) => held(dex.species.get(id)),
    move: (id: string) => held(dex.moves.get(id)),
    ability: (id: string) => held(dex.abilities.get(id)),
    item: (id: string) => held(dex.items.get(id)),
    type: (id: string) => held(dex.types.get(id)),
  };
}

export type Base = ReturnType<typeof loadBase>;
