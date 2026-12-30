import { Dex } from '@pkmn/dex';
import { Dex as SimDex } from '@pkmn/sim';
import type { Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { toId } from '../ids/toId.ts';
import { SPECIAL_KINDS, type SpecialEntry } from '../schema/apart.ts';
import { apartIdOf, isCap } from './cap.ts';
import { simulatorTagsOf } from './lib/simulatorTags.ts';
import { eventsOf } from './species.ts';

export type SpecialVersionGroups = Readonly<Record<(typeof SPECIAL_KINDS)[number], readonly string[]>>;

/** Ships as an appearance of Xerneas, not as a special entry. */
const ORDINARY = 'Xerneas-Neutral';

/** The Pokéstar props and MissingNo.: every species with no positive number that is not CAP. */
export async function buildSpecial(crosswalk: Crosswalk, groups: SpecialVersionGroups): Promise<Record<string, SpecialEntry>> {
  const all = Dex.species.all().filter(s => s.num <= 0 && !isCap(s) && s.name !== ORDINARY);
  const idOf = (name: string) => apartIdOf(crosswalk, 'special', Dex.species.get(name).name);
  const out: SpecialEntry[] = [];
  for (const s of all.filter(s => !s.isCosmeticForme)) {
    const sim = SimDex.species.get(s.name);
    const id = idOf(s.name);
    const events = [];
    for (const name of [s.name, ...(s.cosmeticFormes ?? [])]) {
      const source = await Dex.learnsets.get(toId(name));
      events.push(...((source && eventsOf(Dex, source, id)) ?? []));
    }
    const learnset = (await Dex.learnsets.get(s.id))?.learnset;
    const kind = s.name.startsWith('Pokestar ') ? 'pokestar' : 'glitch';
    const abilities = Object.entries(s.abilities).filter(([, a]) => a).map(([slot, a]) => [slot, toId(Dex.abilities.get(a).name)]);
    const simulatorTags = simulatorTagsOf(s);
    out.push({
      id,
      name: s.name,
      kind,
      num: s.num,
      types: s.types.map(toId),
      baseStats: s.baseStats,
      abilities: Object.fromEntries(abilities) as SpecialEntry['abilities'],
      ...(sim.heightm > 0 ? { height: sim.heightm } : {}),
      ...(sim.weightkg > 0 ? { weight: sim.weightkg } : {}),
      ...(sim.color ? { color: toId(sim.color) } : {}),
      eggGroups: s.eggGroups.map(toId),
      genderRatio: s.gender === 'N' ? 'genderless' : { female: s.gender === 'F' ? 8 : s.gender === 'M' ? 0 : Math.round(sim.genderRatio.F * 8) },
      versionGroups: [...groups[kind]],
      ...(s.name !== s.baseSpecies ? { formeOf: idOf(s.baseSpecies) } : {}),
      ...(learnset ? { learnset: Object.keys(learnset).map(m => toId(Dex.moves.get(m).name)).sort() } : {}),
      ...(events.length ? { events } : {}),
      ...(simulatorTags ? { simulatorTags } : {}),
      sourceIds: sourceIds(s.id),
    });
  }
  return Object.fromEntries(out.sort((a, b) => (a.id < b.id ? -1 : 1)).map(r => [r.id, r]));
}
