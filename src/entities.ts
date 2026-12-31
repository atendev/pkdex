import { badArgument, PkdexError } from './errors.js';
import { buildBattleFacilityLookup } from './battleFacilities.js';
import { buildTrainerLookup } from './trainers.js';
import { buildPickups, buildShopLookup } from './places.js';
import type { Core } from './core.js';
import type { AppearanceRef, CallOptions, ClosedSet, Dex, FormeRow, FormesNamespace, ItemsNamespace, Lookup, PokedexesNamespace, SourceQuery, SourcedSet } from './dex.js';
import { matchesFilter, validateFilter } from './filters.js';
import { deepFreeze } from './loader.js';
import type { Appearance, Forme, Species, SpeciesFile, UndergroundLevel } from './records.js';

type Row = Record<string, unknown> & { id: string; sourceIds: { showdown?: string; pokeapi?: string } };

interface EntitySpec {
  /** The client namespace. */
  ns: string;
  dir: string;
  /** Index fields a filter accepts. */
  fields: readonly string[];
  /** Filter fields holding IDs of another type, each with that type's `renames.json` key, so an old ID resolves to the current one. */
  refs?: Readonly<Record<string, string>>;
}

export const SPECS = {
  species: { ns: 'species', dir: 'species', fields: ['num', 'introducedIn', 'formes', 'tags', 'habitat'], refs: { formes: 'formes' } },
  formes: { ns: 'formes', dir: 'formes', fields: ['species', 'introducedIn', 'kind', 'battleOnly', 'types', 'abilities', 'availability', 'region'], refs: { species: 'species', types: 'types', abilities: 'abilities' } },
  moves: { ns: 'moves', dir: 'moves', fields: ['introducedIn', 'type','category', 'power', 'accuracy', 'pp', 'flags', 'gimmick'], refs: { type: 'types' } },
  items: { ns: 'items', dir: 'items', fields: ['category', 'pocket', 'attributes', 'availability', 'introducedIn'] },
  abilities: { ns: 'abilities', dir: 'abilities', fields: ['introducedIn', 'flags'] },
  pokedexes: { ns: 'pokedexes', dir: 'pokedexes', fields: ['region', 'versionGroups'], refs: { versionGroups: 'version-groups' } },
  locations: { ns: 'locations', dir: 'locations', fields: ['region'] },
  locationAreas: { ns: 'locationAreas', dir: 'location-areas', fields: ['location'], refs: { location: 'locations' } },
  special: { ns: 'special', dir: 'special', fields: ['num', 'kind', 'types', 'versionGroups', 'formeOf'], refs: { types: 'types', versionGroups: 'version-groups', formeOf: 'special' } },
} as const satisfies Record<string, EntitySpec>;

const FIELD_SETS = new Map<string, ReadonlySet<string>>(Object.entries(SPECS).map(([k, v]) => [k, new Set(v.fields)]));

/** Maps old IDs inside one field's filter spec to current IDs. Other values pass through. */
function rewriteSpec(spec: unknown, table: Readonly<Record<string, string>>): unknown {
  const one = (v: unknown) => (typeof v === 'string' && Object.hasOwn(table, v) ? table[v] : v);
  if (Array.isArray(spec)) return spec.map(one);
  if (typeof spec === 'object' && spec !== null) {
    const s = spec as Record<string, unknown>;
    if ('not' in s) return { not: rewriteSpec(s.not, table) };
    if ('all' in s) return { all: rewriteSpec(s.all, table) };
    return spec;
  }
  return one(spec);
}

export async function rewriteFilter(core: Core, spec: EntitySpec, filter: Record<string, unknown> | undefined, signal?: AbortSignal): Promise<Record<string, unknown> | undefined> {
  if (filter === undefined || spec.refs === undefined) return filter;
  const touched = Object.keys(spec.refs).filter(f => filter[f] !== undefined);
  if (touched.length === 0) return filter;
  const renames = await core.renames(signal);
  const out = { ...filter };
  for (const f of touched) out[f] = rewriteSpec(filter[f], renames[spec.refs[f]!] ?? {});
  return out;
}

function sourceKey(query: SourceQuery): [key: 'showdown' | 'pokeapi', value: string] {
  const keys = typeof query === 'object' && query !== null ? Object.keys(query) : [];
  if (keys.length !== 1 || (keys[0] !== 'showdown' && keys[0] !== 'pokeapi')) throw badArgument('bySource takes exactly one key: showdown or pokeapi');
  const value = (query as Record<string, unknown>)[keys[0]];
  if (typeof value !== 'string' || value.length === 0) throw badArgument(`bySource ${keys[0]} must be a non-empty string`);
  return [keys[0], value];
}

type Fetch<Rec> = (id: string, signal?: AbortSignal) => Promise<Rec | undefined>;

export function lookup<Rec, R extends Row, Id extends string>(core: Core, spec: EntitySpec, fetch: Fetch<Rec>): Lookup<Rec, R, Id> {
  const fields = FIELD_SETS.get(spec.ns)!;
  return {
    async get(id, options) {
      const current = await core.resolveId(spec.ns, spec.dir, id, options?.signal);
      return current === undefined ? undefined : (await fetch(current, options?.signal)) as never;
    },
    async list(filter, options) {
      validateFilter(filter, fields);
      const effective = await rewriteFilter(core, spec, filter as Record<string, unknown> | undefined, options?.signal);
      const { rows } = await core.index<R>(spec.dir, options?.signal);
      return (effective === undefined ? rows.slice() : rows.filter(r => matchesFilter(r, effective))) as never;
    },
    async bySource(query, options) {
      const [key, value] = sourceKey(query);
      const { rows } = await core.index<R>(spec.dir, options?.signal);
      return rows.filter(r => r.sourceIds?.[key] === value).map(r => r.id) as unknown as readonly Id[];
    },
  };
}

const COOKING_FOODS: readonly string[] = ['sandwiches', 'curries', 'donuts', 'poffins', 'pokeblocks', 'poke-puffs', 'aprijuice', 'poke-beans'];
const AMIE_FILES: readonly string[] = ['pokemon-amie', 'petting', 'affection-messages'];
const REFRESH_FILES: readonly string[] = ['pokemon-refresh', 'petting', 'affection-messages'];
const EATERY_FILES: readonly string[] = ['paldea-meals', 'lumiose-cafes', 'lumiose-restaurants', 'juice-shoppe', 'alola-food'];

function closedFile(core: Core, file: string, signal?: AbortSignal): Promise<Record<string, Row>> {
  return core.shared(signal, `closed:${file}`, async () => {
    const value = await core.loader.need<Record<string, Row>>(file);
    if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new PkdexError('bad-data', `${file} is not an object`, { path: file });
    return value;
  });
}

/** The version groups with Pokémon Refresh. */
export const GEN7_GROUPS: readonly string[] = ['sun-moon', 'ultra-sun-ultra-moon'];

/** The version groups with Pokémon-Amie. */
export const AMIE_GROUPS: readonly string[] = ['x-y', 'omega-ruby-alpha-sapphire'];

/** Pokémon-Amie and Refresh share the petting and message files: a list keeps the rows that name one of `groups` or no game. */
export function gameRows(file: object, groups: readonly string[]): object {
  return Object.fromEntries(Object.entries(file).map(([key, value]) => [key, key !== 'versionGroups' && Array.isArray(value)
    ? value.filter((row: { versionGroups?: string[] }) => row.versionGroups?.some(g => groups.includes(g)) ?? true)
    : value]));
}

function closedSet<Rec, Id extends string | number>(core: Core, ns: string, file: string, sourced: boolean): ClosedSet<Rec, Id> & { bySource?: SourcedSet<Rec, string & Id>['bySource'] } {
  const table = file.replace(/\.json$/, '');
  const set: ClosedSet<Rec, Id> & { bySource?: SourcedSet<Rec, string & Id>['bySource'] } = {
    async get(id, options) {
      if (typeof id !== 'string' && typeof id !== 'number') throw badArgument(`${ns}: an ID must be a string or number`);
      const key = String(id);
      const records = await closedFile(core, file, options?.signal);
      if (Object.hasOwn(records, key)) return records[key] as never;
      if (typeof id === 'string') {
        const renames = await core.renames(options?.signal);
        const to = Object.hasOwn(renames[table] ?? {}, id) ? renames[table]![id]! : undefined;
        if (to !== undefined && Object.hasOwn(records, to)) return records[to] as never;
      }
      return undefined;
    },
    async list(options) {
      return Object.values(await closedFile(core, file, options?.signal)) as never;
    },
  };
  if (sourced) {
    set.bySource = async (query, options) => {
      const [key, value] = sourceKey(query);
      return Object.values(await closedFile(core, file, options?.signal)).filter(r => r.sourceIds?.[key] === value).map(r => r.id) as never;
    };
  }
  return set;
}

/** The species file of a forme, found through `indexes/forme-species.json`. */
export async function speciesOfForme(core: Core, formeId: string, signal?: AbortSignal): Promise<string | undefined> {
  const current = await core.resolveId('formes', 'formes', formeId, signal);
  if (current === undefined) return undefined;
  const map = await core.shared(signal, 'forme-species', () => core.loader.need<Record<string, string>>('indexes/forme-species.json'));
  const species = map[current];
  if (species === undefined) throw new PkdexError('bad-data', `indexes/forme-species.json has no entry for ${current}`, { path: 'indexes/forme-species.json' });
  return species;
}

export const speciesFile = (core: Core, id: string, signal?: AbortSignal) => core.loader.need<SpeciesFile>(`species/${id}.json`, signal);

/** The forme record and its current ID, read from its species file. Resolves renames. */
export async function findForme(core: Core, formeId: string, signal?: AbortSignal): Promise<{ current: string; forme: Forme } | undefined> {
  const current = await core.resolveId('formes', 'formes', formeId, signal);
  if (current === undefined) return undefined;
  const file = await speciesFile(core, (await speciesOfForme(core, current, signal))!, signal);
  const forme = file.formes.find((f: Forme) => f.id === current);
  if (!forme) throw new PkdexError('bad-data', `species/${file.species.id}.json has no forme ${current}`, { path: `species/${file.species.id}.json` });
  return { current, forme };
}

/** The one Pokédex no version group lists. */
export const NATIONAL = 'national';

/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export function buildHeldBy(core: Core, scope?: readonly string[]): ItemsNamespace['heldBy'] {
  return async (itemId, options) => {
    const current = await core.resolveId('items', 'items', itemId, options?.signal);
    if (current === undefined) return undefined;
    const table = await core.loader.need<Record<string, [string, string, number][]>>('indexes/item-holders.json', options?.signal);
    const rows = Object.hasOwn(table, current) ? table[current]! : [];
    return deepFreeze(rows.flatMap(([forme, game, rarity]) => (scope === undefined || scope.includes(game) ? [{ forme, game, rarity }] : []))) as never;
  };
}

export function buildEntities(core: Core): Pick<Dex, 'species' | 'moves' | 'items' | 'abilities' | 'locations' | 'locationAreas' | 'types' | 'natures' | 'games' | 'versionGroups' | 'generations' | 'learnMethods' | 'statusConditions' | 'effortLevels' | 'farmHarvests' | 'contests' | 'cooking' | 'eateries' | 'pelago' | 'refresh' | 'amie' | 'statRules' | 'battleRules' | 'trainers' | 'shops' | 'battleFacilities'> & { formes: FormesNamespace; pokedexes: PokedexesNamespace } {
  const byFile = (spec: EntitySpec): Fetch<unknown> => (id, signal) => core.loader.need(`${spec.dir}/${id}.json`, signal);

  const species = lookup<Species, Row, string>(core, SPECS.species, async (id, signal) => (await speciesFile(core, id, signal)).species);

  const findFormeIn = (formeId: string, signal?: AbortSignal) => findForme(core, formeId, signal);

  const formesBase = lookup<Forme, Row, string>(core, SPECS.formes, async (id, signal) => (await findFormeIn(id, signal))?.forme) as unknown as Lookup<Forme, FormeRow, string>;
  const formes: FormesNamespace = {
    ...formesBase,
    async bySource(query, options) {
      const [key, value] = sourceKey(query);
      const { rows } = await core.index<FormeRow>('formes', options?.signal);
      const out: (string | AppearanceRef)[] = [];
      for (const row of rows) {
        if (row.sourceIds?.[key] === value) out.push(row.id);
        for (const a of row.appearances ?? []) if (a.sourceIds?.[key] === value) out.push({ forme: row.id, appearance: a.id });
      }
      return out;
    },
    species: async (formeId, options) => speciesOfForme(core, formeId, options?.signal),
    async appearance(formeId, appearanceId, options) {
      const found = await findFormeIn(formeId, options?.signal);
      if (typeof appearanceId !== 'string') throw badArgument('formes.appearance takes an appearance ID string');
      return found?.forme.appearances?.find((a: Appearance) => a.id === appearanceId) as never;
    },
  };

  const pokedexesBase = lookup(core, SPECS.pokedexes, byFile(SPECS.pokedexes));
  const pokedexes: PokedexesNamespace = {
    ...(pokedexesBase as unknown as PokedexesNamespace),
    async forSpecies(speciesId, options) {
      const current = await core.resolveId('species', 'species', speciesId, options?.signal);
      if (current === undefined) return undefined;
      const table = await core.shared(options?.signal, 'species-pokedexes', () => core.loader.need<Record<string, [string, number][]>>('indexes/species-pokedexes.json'));
      const rows = (table[current] ?? []).map(([pokedex, number]) => ({ pokedex, number }));
      return rows.sort((a, b) => Number(b.pokedex === NATIONAL) - Number(a.pokedex === NATIONAL)) as never;
    },
  };

  return {
    species: species as never,
    formes,
    moves: lookup(core, SPECS.moves, byFile(SPECS.moves)) as never,
    items: { ...lookup(core, SPECS.items, byFile(SPECS.items)), heldBy: buildHeldBy(core), pickups: buildPickups(core) } as never,
    abilities: lookup(core, SPECS.abilities, byFile(SPECS.abilities)) as never,
    pokedexes,
    locations: {
      ...lookup(core, SPECS.locations, byFile(SPECS.locations)),
      undergroundLevels: async (options?: CallOptions) => core.shared(options?.signal, 'underground-levels', async () => deepFreeze(await core.loader.need<UndergroundLevel[]>('underground-levels.json'))),
    } as never,
    locationAreas: lookup(core, SPECS.locationAreas, byFile(SPECS.locationAreas)) as never,
    types: closedSet(core, 'types', 'types.json', true) as never,
    natures: closedSet(core, 'natures', 'natures.json', true) as never,
    games: closedSet(core, 'games', 'games.json', true) as never,
    versionGroups: closedSet(core, 'versionGroups', 'version-groups.json', true) as never,
    generations: closedSet(core, 'generations', 'generations.json', false) as never,
    learnMethods: closedSet(core, 'learnMethods', 'learn-methods.json', false) as never,
    statusConditions: closedSet(core, 'statusConditions', 'status-conditions.json', false) as never,
    effortLevels: closedSet(core, 'effortLevels', 'effort-levels.json', false) as never,
    farmHarvests: closedSet(core, 'farmHarvests', 'farm-harvests.json', false) as never,
    contests: { get: async options => closedFile(core, 'contests.json', options?.signal) as never },
    cooking: {
      get: async (food, options) => {
        if (typeof food !== 'string') throw badArgument('cooking: a food must be a string');
        if (!COOKING_FOODS.includes(food)) return undefined;
        return await closedFile(core, `cooking/${food}.json`, options?.signal) as never;
      },
    },
    pelago: {
      get: async options => await closedFile(core, 'side-features/poke-pelago.json', options?.signal) as never,
    },
    amie: {
      get: async (file, options) => {
        if (typeof file !== 'string') throw badArgument('amie: a file must be a string');
        if (!AMIE_FILES.includes(file)) return undefined;
        return gameRows(await closedFile(core, `side-features/${file}.json`, options?.signal), AMIE_GROUPS) as never;
      },
    },
    refresh: {
      get: async (file, options) => {
        if (typeof file !== 'string') throw badArgument('refresh: a file must be a string');
        if (!REFRESH_FILES.includes(file)) return undefined;
        return gameRows(await closedFile(core, `side-features/${file}.json`, options?.signal), GEN7_GROUPS) as never;
      },
    },
    eateries: {
      get: async (file, options) => {
        if (typeof file !== 'string') throw badArgument('eateries: a file must be a string');
        if (!EATERY_FILES.includes(file)) return undefined;
        return await closedFile(core, `eateries/${file}.json`, options?.signal) as never;
      },
    },
    statRules: { get: async options => closedFile(core, 'stat-rules.json', options?.signal) as never },
    battleRules: { get: async options => closedFile(core, 'battle-rules.json', options?.signal) as never },
    trainers: buildTrainerLookup(core),
    shops: buildShopLookup(core),
    battleFacilities: buildBattleFacilityLookup(core),
  };
}

export type { CallOptions };
