import { z } from 'zod';
import { checkCrosswalk, resolveRow, type Crosswalk } from '../ids/crosswalk.ts';
import { ID_PATTERN } from '../ids/toId.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { marker } from '../history/markers.ts';
import type { ExceptionSet } from '../pipeline/exceptions.ts';
import type { RawPokedex } from '../pipeline/rawTypes.ts';
import { PokedexSchema, type Pokedex } from '../schema/world.ts';

/** The shipped Pokédex file cap (spec 11.7). */
export const FILE_CAP_BYTES = 1_000_000;
const NATIONAL = 'national';
/** The games Bulbapedia's National Pokédex page (revision 4694766) names, which PokeAPI does not list. Generations 1 and 2 had the mode before the name existed. */
const hasNationalDex = (g: { name: string; generation: number }) => g.generation <= 6 || g.name === 'brilliant-diamond-shining-pearl';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
/** `tables/pokedex-coverage.json`: the curated `no-dex` and `not-in-sources` groups, in the encounter-gap format (spec 11.6). */
export const CoverageTableSchema = z.object({
  entries: z.array(z.object({
    key: z.string().min(1),
    status: z.enum(['no-dex', 'not-in-sources']),
    reason: z.string().min(1),
    citation: z.string().min(1),
    added: z.string().regex(DATE),
  }).strict()),
}).strict();
export type CoverageEntry = z.infer<typeof CoverageTableSchema>['entries'][number];

export type PokedexCoverage = 'present' | 'no-dex' | 'not-in-sources';

/** One version group's dex state: the status and the shipped dexes that list it. */
export interface VersionGroupDexes {
  status: PokedexCoverage;
  pokedexes: string[];
}

export interface PokedexIndexEntry {
  id: string;
  name: string;
  sourceIds: Pokedex['sourceIds'];
  region?: string;
  versionGroups: string[];
}

export interface PokedexInputs {
  /** PokeAPI `pokedex` rows (the `rawPokedexes` seed). */
  rows: readonly RawPokedex[];
  /** Every PokeAPI version group with its generation and regions, from the `rawGames` seed. */
  versionGroups: readonly { name: string; generation: number; regions: readonly string[] }[];
  /** Species ID → National Dex number, from the species step. */
  species: Readonly<Record<string, { num: number }>>;
  crosswalk: Crosswalk;
  /** The `absent-fields` check: key `pokedex:<id>:introducedIn`. */
  absent: Pick<ExceptionSet, 'allows'>;
  /** The `pokedex-numbering` check: key `<pokedexId>`. A listed dex is numbered by National Dex number. */
  numbering: Pick<ExceptionSet, 'allows'>;
  coverage: readonly CoverageEntry[];
  /** Byte cap per shipped file. Defaults to the 1 MB cap of spec 11.7. Tests only. */
  fileCap?: number;
}

export interface PokedexResult {
  pokedexes: Record<string, Pokedex>;
  /** `pokedexes/index.json` (spec 11.5), in ID order. */
  index: PokedexIndexEntry[];
  /** `indexes/species-pokedexes.json`: species ID → `[pokedexId, number]` pairs. */
  speciesPokedexes: Record<string, [string, number][]>;
  /** Every version group → its `pokedexCoverage` and the dexes that list it. */
  versionGroups: Record<string, VersionGroupDexes>;
  /** Report-only findings (stale coverage entries). */
  notes: string[];
}

const byKey = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const bytes = (value: unknown) => Buffer.byteLength(JSON.stringify(value));

function checkNumbering(id: string, entries: readonly { species: string; number: number }[], species: PokedexInputs['species'], byNational: boolean, errors: string[]) {
  const numbers = new Set<number>();
  const seen = new Set<string>();
  for (const e of entries) {
    if (numbers.has(e.number)) errors.push(`pokedex ${id}: number ${e.number} is used twice`);
    if (seen.has(e.species)) errors.push(`pokedex ${id}: species ${e.species} is listed twice`);
    numbers.add(e.number);
    seen.add(e.species);
    if (byNational && species[e.species] && species[e.species]!.num !== e.number) {
      errors.push(`pokedex ${id}: ${e.species} is numbered ${e.number}, but its National Dex number is ${species[e.species]!.num}`);
    }
  }
  if (byNational) return;
  for (let i = 1; i < entries.length; i++) {
    if (entries[i]!.number !== entries[i - 1]!.number + 1 && entries[i]!.number !== entries[i - 1]!.number) {
      errors.push(`pokedex ${id}: numbering gap between ${entries[i - 1]!.number} and ${entries[i]!.number}`);
      break;
    }
  }
}

/**
 * Builds the Pokédex records, the species reverse index and each version group's `pokedexCoverage` (spec 11).
 * Throws one error that lists every failed check, so a broken source reports everything at once.
 */
export function buildPokedexes(input: PokedexInputs): PokedexResult {
  const errors: string[] = [];
  const notes: string[] = [];
  const { crosswalk: cw, species } = input;
  const cap = input.fileCap ?? FILE_CAP_BYTES;
  const speciesIds = new Set(Object.keys(species));
  const groups = new Map(input.versionGroups.map(g => [g.name, g]));
  const regions = new Set(input.versionGroups.flatMap(g => g.regions));

  const rowRefs = input.rows.map(r => ({ name: r.name }));
  const dropped = new Set(input.rows.filter(r => resolveRow(cw, 'pokedex', { name: r.name }, new Set()).kind === 'drop').map(r => r.name));
  errors.push(...checkCrosswalk(cw, {
    rows: { pokedex: rowRefs },
    known: { pokedex: new Set(input.rows.map(r => r.name).filter(n => ID_PATTERN.test(n) && !dropped.has(n))) },
  }));

  const pokedexes: Record<string, Pokedex> = {};
  for (const row of input.rows) {
    if (dropped.has(row.name)) continue;
    const resolved = resolveRow(cw, 'pokedex', { name: row.name }, new Set([row.name]));
    if (resolved.kind !== 'id' || resolved.id !== row.name) {
      errors.push(`pokedex ${row.name}: a Pokédex keeps its PokeAPI name, so it ships under that ID or is dropped`);
      continue;
    }
    const id = row.name;
    const name = row.pokedexnames[0]?.name;
    if (!name) { errors.push(`pokedex ${id}: no English name`); continue; }
    const region = row.region?.name;
    if (region !== undefined && !regions.has(region)) errors.push(`pokedex ${id}: region ${region} is not a PokeAPI region`);

    const versionGroups = (id === NATIONAL
      // A group the coverage table marks has no Pokédex at all.
      ? input.versionGroups.filter(g => hasNationalDex(g) && !input.coverage.some(c => c.key === g.name && c.status === 'no-dex')).map(g => g.name)
      : row.pokedexversiongroups.map(v => v.versiongroup.name)).sort(byKey);
    const generations: number[] = [];
    for (const g of versionGroups) {
      const known = groups.get(g);
      if (!known) errors.push(`pokedex ${id}: version group ${g} is not a PokeAPI version group`);
      else generations.push(known.generation);
    }
    const introducedIn = generations.length ? Math.min(...generations) : undefined;
    if (introducedIn === undefined && !input.absent.allows(`pokedex:${id}:introducedIn`)) {
      errors.push(`pokedex ${id}: no version group gives an introducedIn and the absent-fields file has no pokedex:${id}:introducedIn entry`);
    }

    const entries: Pokedex['entries'] = [];
    for (const e of row.pokemondexnumbers) {
      const r = resolveRow(cw, 'pokemon-species', { name: e.pokemonspecy.name }, speciesIds);
      if (r.kind !== 'id' || !speciesIds.has(r.id)) errors.push(`pokedex ${id}: species ${e.pokemonspecy.name} does not resolve to a species ID`);
      else entries.push({ species: r.id, number: e.pokedex_number });
    }
    entries.sort((a, b) => a.number - b.number || byKey(a.species, b.species));
    checkNumbering(id, entries, species, id === NATIONAL || input.numbering.allows(id), errors);

    pokedexes[id] = {
      id,
      name,
      sourceIds: sourceIds(undefined, row.name),
      introducedIn: introducedIn ?? marker('no-source'),
      ...(region !== undefined ? { region } : {}),
      versionGroups,
      isMainSeries: row.is_main_series,
      entries,
    };
  }

  const national = pokedexes[NATIONAL];
  if (!national) errors.push('pokedex national is missing from the output');
  else {
    const listed = new Set(national.entries.map(e => e.species));
    for (const id of speciesIds) if (!listed.has(id)) errors.push(`pokedex national: species ${id} (num ${species[id]!.num}) is missing`);
  }
  for (const row of input.rows) if (!dropped.has(row.name) && !pokedexes[row.name]) errors.push(`pokedex ${row.name}: a PokeAPI row is missing from the output`);

  const ids = Object.keys(pokedexes).sort(byKey);
  const sorted: Record<string, Pokedex> = {};
  for (const id of ids) {
    const parsed = PokedexSchema.safeParse(pokedexes[id]);
    if (!parsed.success) errors.push(`pokedex ${id}: ${parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
    else sorted[id] = parsed.data;
    if (bytes(pokedexes[id]) > cap) errors.push(`pokedex ${id}: the file is over the ${cap} byte cap`);
  }

  const speciesPokedexes: Record<string, [string, number][]> = {};
  for (const id of ids) for (const e of sorted[id]?.entries ?? []) (speciesPokedexes[e.species] ??= []).push([id, e.number]);
  const reverse: Record<string, [string, number][]> = {};
  for (const key of Object.keys(speciesPokedexes).sort(byKey)) reverse[key] = speciesPokedexes[key]!;
  if (bytes(reverse) > cap) errors.push(`indexes/species-pokedexes: the file is over the ${cap} byte cap`);

  const listing = new Map<string, string[]>();
  for (const id of ids) for (const g of sorted[id]?.versionGroups ?? []) listing.set(g, [...(listing.get(g) ?? []), id]);
  const table = new Map<string, CoverageEntry>();
  for (const entry of input.coverage) {
    if (table.has(entry.key)) errors.push(`pokedex-coverage: ${entry.key} is listed twice`);
    table.set(entry.key, entry);
    if (!groups.has(entry.key)) errors.push(`pokedex-coverage: ${entry.key} is not a PokeAPI version group`);
  }
  const versionGroups: Record<string, VersionGroupDexes> = {};
  for (const g of [...groups.keys()].sort(byKey)) {
    const dexes = listing.get(g) ?? [];
    const entry = table.get(g);
    if (dexes.length) {
      versionGroups[g] = { status: 'present', pokedexes: dexes };
      if (entry) notes.push(`pokedex-coverage: stale entry ${g} (${entry.status}), it has a dex now (${dexes.join(', ')})`);
    } else if (entry) versionGroups[g] = { status: entry.status, pokedexes: [] };
    else errors.push(`version group ${g}: no shipped dex lists it and pokedex-coverage has no entry for it`);
  }

  if (errors.length) throw new Error(`pokedex build failed with ${errors.length} problem(s):\n  ${errors.slice(0, 40).join('\n  ')}${errors.length > 40 ? `\n  … ${errors.length - 40} more` : ''}`);

  const index = ids.map((id): PokedexIndexEntry => {
    const p = sorted[id]!;
    return { id, name: p.name, sourceIds: p.sourceIds, ...(p.region !== undefined ? { region: p.region } : {}), versionGroups: p.versionGroups };
  });
  return { pokedexes: sorted, index, speciesPokedexes: reverse, versionGroups, notes };
}
