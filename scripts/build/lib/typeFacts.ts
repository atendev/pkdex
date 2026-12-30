import { Dex } from '@pkmn/dex';
import { Dex as Sim } from '@pkmn/sim';

export const TYPE_IMMUNITIES = ['par', 'brn', 'psn', 'tox', 'frz', 'powder', 'prankster', 'sandstorm', 'hail', 'frostbite'] as const;
export type TypeImmunity = (typeof TYPE_IMMUNITIES)[number];

/** The statuses and effects a type is immune to in one generation, from the keys of Showdown's type chart that name no type. */
export function immunitiesOf(showdownId: string, generation: number): TypeImmunity[] | undefined {
  const chart = Sim.forGen(generation as Parameters<typeof Sim.forGen>[0]).types.get(showdownId).damageTaken as Readonly<Record<string, number>>;
  // Generation 1 has no weather, though Showdown's chart still lists the sandstorm immunity there.
  const held = TYPE_IMMUNITIES.filter(code => chart[code] === 3 && !(generation === 1 && code === 'sandstorm'));
  return held.length > 0 ? held : undefined;
}

/** One IV and one DV spread that give Hidden Power this type. A stat not named is at its maximum. */
export function hiddenPowerOf(showdownId: string) {
  const data = (Dex.data.Types as unknown as Readonly<Record<string, { HPivs?: Record<string, number>; HPdvs?: Record<string, number> }>>)[showdownId];
  return data?.HPivs ? { ivs: { ...data.HPivs }, dvs: { ...data.HPdvs } } : undefined;
}
