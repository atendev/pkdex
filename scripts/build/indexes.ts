import type { SourceIds } from '../ids/sourceIds.ts';
import type { Forme } from '../schema/species.ts';

/** One row of `formes/index.json`: the fields the formes filter accepts (spec 6.6, 13.4) plus the appearance source IDs. */
export interface FormeIndexEntry {
  id: string;
  name: string;
  sourceIds: SourceIds;
  species: string;
  kind: Forme['kind'];
  /** True when the forme reverts to another (spec 4.3). */
  battleOnly: boolean;
  types: string[];
  /** The forme's ability IDs in slot order (`0`, `1`, `H`, `S`), each once. */
  abilities: string[];
  availability: Forme['availability'];
  /** Absent when the forme has no region. A region keeps "regional formes" filterable where `kind` alone misses Darmanitan-Galar-Zen. */
  region?: string;
  /** Appearance IDs and source IDs of a forme that has appearances. Not a filter field: it serves `formes.bySource` only (spec 14.3). */
  appearances?: { id: string; sourceIds: SourceIds }[];
}

const SLOTS = ['0', '1', 'H', 'S'] as const;
const alphabetical = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** The formes index in ID order. Species tags are not copied onto it (spec 6.6). */
export function buildFormesIndex(formes: Readonly<Record<string, Forme>>): FormeIndexEntry[] {
  return Object.keys(formes).sort(alphabetical).map(id => {
    const f = formes[id]!;
    return {
      id: f.id,
      name: f.name,
      sourceIds: f.sourceIds,
      species: f.species,
      kind: f.kind,
      battleOnly: f.revertsTo !== undefined,
      types: [...f.types],
      abilities: [...new Set(SLOTS.flatMap(s => (f.abilities[s] === undefined ? [] : [f.abilities[s]])))],
      availability: f.availability,
      ...(f.region !== undefined ? { region: f.region } : {}),
      ...(f.appearances?.length ? { appearances: f.appearances.map(a => ({ id: a.id, sourceIds: a.sourceIds })) } : {}),
    };
  });
}
