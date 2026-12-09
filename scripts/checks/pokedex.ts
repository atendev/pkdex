import { presenceIn, type PresenceRoster } from '../../src/evolutionStatus.ts';
import type { Pokedex, Species, VersionGroup } from '../../src/records.ts';
import type { Finding } from '../pipeline/report';

export interface PokedexEntryInput {
  versionGroups: Record<string, Pick<VersionGroup, 'id' | 'generation' | 'pokedexes'>>;
  pokedexes: Record<string, Pick<Pokedex, 'id' | 'entries'>>;
  species: Record<string, Pick<Species, 'introducedIn' | 'formes'>>;
  presence?: Record<string, { formes?: PresenceRoster }>;
}

/**
 * A version group's own Pokédexes against the group, `national` left out. A species introduced after the group's generation fails.
 * A species with every forme absent there is only reported.
 */
export function checkPokedexEntries({ versionGroups, pokedexes, species, presence = {} }: PokedexEntryInput): Finding[] {
  const out: Finding[] = [];
  for (const group of Object.values(versionGroups)) {
    for (const id of group.pokedexes) {
      if (id === 'national') continue;
      const future: string[] = [];
      const absent: string[] = [];
      for (const { species: name } of pokedexes[id]?.entries ?? []) {
        const record = species[name];
        if (!record) continue;
        if (typeof record.introducedIn === 'number' && record.introducedIn > group.generation) future.push(name);
        else if (record.formes.every(forme => presenceIn(presence[group.id]?.formes, forme) === 'absent')) absent.push(name);
      }
      const dex = `${group.id}: the ${id} Pokédex lists`;
      if (future.length > 0) out.push({ severity: 'error', check: 'pokedex:future-entry', message: `${dex} species from a later generation: ${future.join(', ')}` });
      if (absent.length > 0) out.push({ severity: 'report', check: 'pokedex:absent-entry', message: `${dex} ${absent.length} species with no forme there: ${absent.join(', ')}` });
    }
  }
  return out;
}
