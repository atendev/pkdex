import { isDeepStrictEqual } from 'node:util';
import { applyOverlay, type History } from '../../src/overlay.ts';
import { isMissing, type Missing } from '../../src/missing.ts';
import type { SourceIds } from '../ids/sourceIds.ts';
import type { Forme } from '../schema/species.ts';

/** One row of `formes/index.json`: the fields the formes filter accepts (spec 6.6, 13.4) plus the appearance source IDs. */
export interface FormeIndexEntry {
  id: string;
  name: string;
  sourceIds: SourceIds;
  species: string;
  /** The forme's own, which can be later than its species'. */
  introducedIn: Forme['introducedIn'];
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

/** Index rows hold the ID, the name, `sourceIds` and the fields the type's filter accepts (spec 14.4). `formes` lists the filter fields of `FormeIndexEntry`. */
export const INDEX_FIELDS: Readonly<Record<string, readonly string[]>> = {
  species: ['num', 'introducedIn', 'formes', 'tags', 'habitat'],
  formes: ['species', 'introducedIn', 'kind', 'battleOnly', 'types', 'abilities', 'availability', 'region'],
  moves: ['introducedIn', 'type', 'category', 'power', 'accuracy', 'pp', 'flags', 'gimmick'],
  items: ['category', 'pocket', 'attributes', 'availability', 'introducedIn'],
  abilities: ['introducedIn', 'flags'],
  pokedexes: ['region', 'versionGroups'],
  locations: ['region'],
};

/** The index fields that are also history fields, per kind: the only fields a per-group index row can hold (spec 10.2). */
export const GROUP_INDEX_FIELDS = {
  formes: ['types', 'abilities'],
  moves: ['name', 'type', 'category', 'power', 'accuracy', 'pp', 'flags'],
  abilities: ['name', 'flags'],
  items: ['name', 'pocket'],
} as const;

export type GroupIndexKind = keyof typeof GROUP_INDEX_FIELDS;

/** `indexes/version-groups/{vg}.json`: per kind, the index fields of each ID that differ from the snapshot row. */
export type VersionGroupIndex = Partial<Record<GroupIndexKind, Record<string, Record<string, unknown>>>>;

/** `indexes/item-holders.json`: item ID to `[formeId, gameId, rarity]` tuples. */
export type ItemHolders = Record<string, [string, string, number][]>;

const SLOTS = ['0', '1', 'H', 'S'] as const;
const alphabetical = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** A hidden slot that did not exist names no ability, so the list leaves it out; `index:version-group` fails on any other slot marker. A marker on the whole field stays a marker. */
const abilityIds = (abilities: Forme['abilities'] | Missing): string[] | Missing =>
  isMissing(abilities) ? abilities : [...new Set(SLOTS.flatMap(s => (typeof abilities[s] === 'string' ? [abilities[s]] : [])))];

/** The formes index in ID order. Species tags are not copied onto it (spec 6.6). */
export function buildFormesIndex(formes: Readonly<Record<string, Forme>>): FormeIndexEntry[] {
  return Object.keys(formes).sort(alphabetical).map(id => {
    const f = formes[id]!;
    return {
      id: f.id,
      name: f.name,
      sourceIds: f.sourceIds,
      species: f.species,
      introducedIn: f.introducedIn,
      kind: f.kind,
      battleOnly: f.revertsTo !== undefined,
      types: [...f.types],
      abilities: abilityIds(f.abilities) as string[],
      availability: f.availability,
      ...(f.region !== undefined ? { region: f.region } : {}),
      ...(f.appearances?.length ? { appearances: f.appearances.map(a => ({ id: a.id, sourceIds: a.sourceIds })) } : {}),
    };
  });
}

type Indexed = Record<string, unknown> & { history?: History };

const rowValue = (kind: GroupIndexKind, field: string, record: Record<string, unknown>): unknown =>
  kind === 'formes' && field === 'abilities' ? abilityIds(record.abilities as Forme['abilities']) : record[field];

/** One sparse index per version group, every group included. Built from the final records, never a source of truth (spec 10.2). */
export function buildVersionGroupIndexes(
  records: Readonly<Record<GroupIndexKind, Readonly<Record<string, Indexed>>>>,
  versionGroups: readonly string[],
): Record<string, VersionGroupIndex> {
  return Object.fromEntries([...versionGroups].sort(alphabetical).map(vg => {
    const index: VersionGroupIndex = {};
    for (const kind of Object.keys(GROUP_INDEX_FIELDS) as GroupIndexKind[]) {
      for (const id of Object.keys(records[kind]).sort(alphabetical)) {
        const record = records[kind][id]!;
        if (record.history === undefined || !Object.hasOwn(record.history, vg)) continue;
        const view: Record<string, unknown> = applyOverlay(record, vg);
        const differs = GROUP_INDEX_FIELDS[kind].flatMap(field => {
          const value = rowValue(kind, field, view);
          return isDeepStrictEqual(value, rowValue(kind, field, record)) ? [] : [[field, value] as const];
        });
        if (differs.length > 0) (index[kind] ??= {})[id] = Object.fromEntries(differs);
      }
    }
    return [vg, index];
  }));
}

/** Every `heldItems` row of every forme, keyed by item. Items and formes come in ID order, one forme's rows in record order. */
export function buildItemHolders(formes: Readonly<Record<string, { heldItems?: readonly { item: string; game: string; rarity: number }[] }>>): ItemHolders {
  const out: ItemHolders = {};
  for (const id of Object.keys(formes).sort(alphabetical)) {
    for (const { item, game, rarity } of formes[id]!.heldItems ?? []) (out[item] ??= []).push([id, game, rarity]);
  }
  return Object.fromEntries(Object.keys(out).sort(alphabetical).map(item => [item, out[item]!]));
}
