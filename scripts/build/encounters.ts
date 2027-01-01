import type { TrainerCoverageTable } from './trainers';
import { z } from 'zod';
import { resolveRow, type Crosswalk } from '../ids/crosswalk.ts';
import { sourceIds } from '../ids/sourceIds.ts';
import { ID_PATTERN, toId } from '../ids/toId.ts';
import { squash } from '../history/serebiiSource';
import type { Finding } from '../pipeline/report';
import type { RawGameVersion, RawLocation } from '../pipeline/rawTypes';
import type { Encounter, FormeEncounter, Game, Location, LocationArea } from '../schema/index.ts';
import { WILD_LEVEL_FILES } from '../schema/world.ts';
import { PELAGO_STAGES, type PelagoEncounter } from './sideFeatures.ts';

const Note = z.object({ note: z.string().min(1), cite: z.string().min(1) }).strict();
const Added = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Set on a `present` or `partial` game that also has wild level rows: whether the wild file is the game's own or shared. A `species-and-levels*` status says the same by itself. */
const WildLevelFile = z.enum(WILD_LEVEL_FILES);
/** Set on a game that has place rows (`indexes/forme-wild-places`). The status keeps describing the encounter rows alone, so a game with place rows needs a note that says what the rows are. */
const WildPlaces = z.literal(true);
/** Set on a game whose zone rows are not told by a wild level status, as the Pokéwalker's are. */
const WildZones = z.literal(true);

/** The curated encounter coverage record (`tables/encounter-coverage.json`, spec 10.3). */
export const CoverageTableSchema = z.object({
  datasetNotes: z.array(Note),
  versions: z.array(z.discriminatedUnion('status', [
    z.object({ version: z.string().min(1), status: z.literal('none'), wildPlaces: WildPlaces.optional(), wildZones: WildZones.optional(), notes: z.array(Note).optional(), added: Added }).strict(),
    z.object({ version: z.string().min(1), status: z.literal('present'), wildLevels: WildLevelFile.optional(), wildPlaces: WildPlaces.optional(), wildZones: WildZones.optional(), notes: z.array(Note).optional(), added: Added }).strict(),
    z.object({ version: z.string().min(1), status: z.literal('partial'), wildLevels: WildLevelFile.optional(), wildPlaces: WildPlaces.optional(), wildZones: WildZones.optional(), notes: z.array(Note).min(1), added: Added }).strict(),
    z.object({ version: z.string().min(1), status: z.literal('species-and-levels'), wildPlaces: WildPlaces.optional(), wildZones: WildZones.optional(), notes: z.array(Note).min(1), added: Added }).strict(),
    z.object({ version: z.string().min(1), status: z.literal('species-and-levels-shared'), wildPlaces: WildPlaces.optional(), wildZones: WildZones.optional(), notes: z.array(Note).min(1), added: Added }).strict(),
  ])),
}).strict();
export type CoverageTable = z.infer<typeof CoverageTableSchema>;

/** Places the games have and PokeAPI lacks (ticket 012, and ticket 041 of the build map): records of pkdex's own, with no areas. */
export const OWN_LOCATIONS: readonly (readonly [id: string, name: string, region: 'paldea' | 'hisui'])[] = [
  ['great-crater-of-paldea', 'Great Crater of Paldea', 'paldea'], ['zero-gate', 'Zero Gate', 'paldea'], ['research-station-1', 'Research Station No. 1', 'paldea'], ['research-station-2', 'Research Station No. 2', 'paldea'],
  ['research-station-3', 'Research Station No. 3', 'paldea'], ['research-station-4', 'Research Station No. 4', 'paldea'], ['blueberry-academy', 'Blueberry Academy', 'paldea'], ['colonnade-hollow', 'Colonnade Hollow', 'paldea'],
  ['crevasse-passage', 'Crevasse Passage', 'hisui'], ['secret-hollow', 'Secret Hollow', 'hisui'],
];

export interface EncounterBuildInput {
  rawLocations: readonly RawLocation[];
  rawGames: readonly RawGameVersion[];
  /** Every forme ID, from the species-formes step. */
  formeIds: ReadonlySet<string>;
  crosswalk: Crosswalk;
  coverage: CoverageTable;
  /** Game ID → held item coverage, from the held-items step. */
  heldItemCoverage: Readonly<Record<string, Game['heldItemCoverage']>>;
  trainerCoverage?: TrainerCoverageTable;
  /** Game ID → rows of its wild level index (`indexes/forme-wild-levels`), from the wild step. A game with none is left out. */
  wildLevelCounts?: Readonly<Record<string, number>>;
  /** Game ID → rows of its place index (`indexes/forme-wild-places`), from the wild places step. A game with none is left out. */
  wildPlaceCounts?: Readonly<Record<string, number>>;
  /** Game ID → rows of its zone index (`indexes/forme-wild-zones`). */
  wildZoneCounts?: Readonly<Record<string, number>>;
  /** Area ID → Isle Abeens' visitors with their exact rates. Such a row replaces PokeAPI's rounded one, and the area PokeAPI lacks is made. */
  pelago?: Readonly<Record<string, readonly PelagoEncounter[]>>;
  /** PokeAPI area name → encounter rows from another source (ticket 127: Bulbapedia's Brilliant Diamond and Shining Pearl tables), merged with the area's PokeAPI rows. */
  extraEncounters?: Readonly<Record<string, readonly { version: string; forme: string; appearance?: string; method: string; conditions: readonly string[]; minLevel: number; maxLevel: number; rate: number }[]>>;
}

export interface EncounterBuildResult {
  /** In `games.json` order: version group order, then PokeAPI version id. */
  games: Record<string, Game>;
  locations: Record<string, Location>;
  locationAreas: Record<string, LocationArea>;
  /** Forme ID → every encounter of that forme, with its area and location (`indexes/forme-encounters/{formeId}.json`, spec 13.2). */
  formeEncounters: Record<string, FormeEncounter[]>;
  /** Method and condition slugs seen in the data, verbatim from PokeAPI except honey-tree-munchlax. */
  vocabulary: { methods: string[]; conditions: string[] };
  /** Encounter rows per version, zero included. */
  versionCounts: Record<string, number>;
  /** Spec 10.4 errors and warnings, and the report notes. */
  findings: Finding[];
}

const byString = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const sorted = <T>(values: Iterable<T>, key: (v: T) => string): T[] => [...values].sort((a, b) => byString(key(a), key(b)));

/** PokeAPI slug → pkdex ID. The only change is collapsing the doubled hyphens a few names carry. */
const slug = (name: string) => toId(name);

/** A location with no English name takes its PokeAPI name, capitalised word by word. The build reports each one. */
const humanize = (name: string) => name.split('-').filter(Boolean).map(w => w[0]!.toUpperCase() + w.slice(1)).join(' ');

export function buildEncounters(input: EncounterBuildInput): EncounterBuildResult {
  const findings: Finding[] = [];
  const error = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const { crosswalk: cw } = input;

  // Games: every PokeAPI version, mirror versions included.
  const rawGames = [...input.rawGames].sort((a, b) => a.versiongroup.order - b.versiongroup.order || a.id - b.id);
  const rows = new Map<string, number>();
  for (const loc of input.rawLocations) for (const area of loc.locationareas) for (const e of area.encounters) rows.set(e.version.name, (rows.get(e.version.name) ?? 0) + 1);
  for (const extra of Object.values(input.extraEncounters ?? {})) for (const e of extra) rows.set(e.version, (rows.get(e.version) ?? 0) + 1);

  const table = new Map<string, CoverageTable['versions'][number]>();
  for (const entry of input.coverage.versions) {
    if (table.has(entry.version)) error('encounter-coverage', `coverage table lists ${entry.version} twice`);
    table.set(entry.version, entry);
  }
  const gameNames = new Set(rawGames.map(g => g.name));
  for (const version of table.keys()) if (!gameNames.has(version)) error('encounter-coverage', `coverage table lists ${version}, which is not a PokeAPI version`);

  const games: Record<string, Game> = {};
  for (const g of rawGames) {
    const count = rows.get(g.name) ?? 0;
    const entry = table.get(g.name);
    const english = g.versionnames[0]?.name;
    if (!english) { error('encounter-game', `version ${g.name} has no English name`); continue; }
    const heldItemCoverage = input.heldItemCoverage[g.name];
    if (!heldItemCoverage) { error('held-item-coverage-rows', `version ${g.name} has no held item coverage`); continue; }
    let status: Game['encounterCoverage']['status'];
    let wildLevels: Game['encounterCoverage']['wildLevels'];
    let notes: { note: string; cite: string }[] = [];
    const wild = input.wildLevelCounts?.[g.name] ?? 0;
    const places = input.wildPlaceCounts?.[g.name] ?? 0;
    const placesCurated = entry?.wildPlaces === true;
    if (places > 0 && !placesCurated) error('encounter-coverage', `version ${g.name} has ${places} place rows but its coverage entry does not set wildPlaces`);
    if (placesCurated && places === 0) error('encounter-coverage', `version ${g.name} sets wildPlaces but has no place rows`);
    if (placesCurated && (entry?.notes?.length ?? 0) === 0) error('encounter-coverage', `version ${g.name} sets wildPlaces but has no note saying what the place rows are`);
    const zonesCurated = entry?.wildZones === true;
    if (zonesCurated && (input.wildZoneCounts?.[g.name] ?? 0) === 0) error('encounter-coverage', `version ${g.name} sets wildZones but has no zone rows`);
    const wildState = entry?.status === 'species-and-levels' || entry?.status === 'species-and-levels-shared' ? entry.status : undefined;
    const withRows = entry?.status === 'present' || entry?.status === 'partial' ? entry : undefined;
    const alongside = withRows?.wildLevels;
    if (wild > 0 && wildState === undefined && alongside === undefined) error('encounter-coverage', `version ${g.name} has ${wild} wild level rows but is curated ${entry?.status ?? 'nothing'}, not a species-and-levels state and not present or partial with wildLevels`);
    if (wildState !== undefined && wild === 0) error('encounter-coverage', `version ${g.name} is curated ${wildState} but has no wild level rows`);
    if (alongside !== undefined && wild === 0) error('encounter-coverage', `version ${g.name} is curated ${entry!.status} with wildLevels ${alongside} but has no wild level rows`);
    if (alongside !== undefined && count === 0) error('encounter-coverage', `version ${g.name} is curated ${entry!.status} with wildLevels ${alongside} but has zero encounter rows. A game with only wild level rows is curated species-and-levels`);
    if (alongside !== undefined && (withRows?.notes?.length ?? 0) === 0) error('encounter-coverage', `version ${g.name} is curated with wildLevels ${alongside} but has no note citing the wild file`);
    if (wildState !== undefined && count > 0) error('encounter-coverage', `version ${g.name} is curated ${wildState} but has ${count} encounter rows. A game with encounter rows and wild level rows is present or partial with wildLevels`);
    if (count === 0) {
      if (entry && entry.status !== 'none' && wildState === undefined) error('encounter-coverage', `version ${g.name} is curated ${entry.status} but has zero encounter rows`);
      if (!entry) error('encounter-coverage', `version ${g.name} has zero encounter rows but is not in the coverage table`);
      status = wildState !== undefined && wild > 0 ? wildState : 'none';
      notes = [...(entry?.notes ?? [])];
    } else {
      if (!entry) error('encounter-coverage', `version ${g.name} gained ${count} encounter rows but is not in the coverage table`);
      else if (entry.status === 'none') error('encounter-coverage', `version ${g.name} is curated none but gained ${count} encounter rows`);
      status = entry?.status === 'partial' ? 'partial' : 'present';
      wildLevels = wild > 0 ? alongside : undefined;
      notes = [...(entry?.notes ?? []), ...input.coverage.datasetNotes];
    }
    games[g.name] = {
      id: g.name,
      name: english,
      sourceIds: sourceIds(undefined, g.name),
      versionGroup: g.versiongroup.name,
      encounterCoverage: { status, ...(wildLevels !== undefined ? { wildLevels } : {}), ...(placesCurated && places > 0 ? { wildPlaces: true as const } : {}), ...(zonesCurated ? { wildZones: true as const } : {}), ...(notes.length > 0 ? { notes } : {}) },
      heldItemCoverage,
      trainerCoverage: { status: input.trainerCoverage?.present.includes(g.name) ? 'present' : input.trainerCoverage?.partial.includes(g.name) ? 'partial' : 'none' },
    };
  }

  // Locations and areas.
  const locations: Record<string, Location> = {};
  const locationAreas: Record<string, LocationArea> = {};
  const formeEncounters: Record<string, FormeEncounter[]> = {};
  const methods = new Set<string>();
  const conditionSlugs = new Set<string>();
  const versionCounts: Record<string, number> = Object.fromEntries(rawGames.map(g => [g.name, 0]));
  const unnamed: string[] = [];
  const extraUsed = new Set<string>();
  const unmapped = new Map<string, number>();
  const unknownVersions = new Map<string, number>();
  const overHundred = new Map<string, string[]>();
  let dropped = 0;

  const pokemonResolution = new Map<string, ReturnType<typeof resolveRow>>();
  const resolvePokemon = (name: string) => {
    let r = pokemonResolution.get(name);
    if (!r) { r = resolveRow(cw, 'pokemon', { name }, input.formeIds); pokemonResolution.set(name, r); }
    return r;
  };

  for (const loc of sorted(input.rawLocations, l => slug(l.name))) {
    const locationId = slug(loc.name);
    if (locations[locationId]) { error('encounter-ids', `locations ${locations[locationId]!.sourceIds.pokeapi} and ${loc.name} share the ID ${locationId}`); continue; }
    const english = loc.locationnames[0]?.name;
    if (!english) unnamed.push(loc.name);
    const locationName = english ?? humanize(loc.name);
    const areaIds: string[] = [];

    const own = locationId === 'poke-pelago' && input.pelago ? PELAGO_STAGES[0].area : undefined;
    if (own && loc.locationareas.some(a => slug(a.name) === own)) error('encounter-rows', `PokeAPI now has the area ${own}: drop pkdex's own`);
    const sourceAreas = [...loc.locationareas].sort((a, b) => a.id - b.id);
    for (const area of own ? [{ name: own, locationareanames: sourceAreas[0]?.locationareanames ?? [], encounters: [], own: true }, ...sourceAreas] : sourceAreas) {
      const areaId = slug(area.name);
      if (locationAreas[areaId]) { error('encounter-ids', `areas ${locationAreas[areaId]!.sourceIds.pokeapi} and ${area.name} share the ID ${areaId}`); continue; }
      areaIds.push(areaId);

      // One encounter per (version, forme, appearance, method, condition set, level range). The rate is the sum of the slot rarities.
      const merged = new Map<string, Encounter>();
      for (const raw of area.encounters) {
        const version = raw.version.name;
        if (!gameNames.has(version)) { unknownVersions.set(version, (unknownVersions.get(version) ?? 0) + 1); continue; }
        const resolved = resolvePokemon(raw.pokemon.name);
        if (resolved.kind === 'drop') { dropped++; continue; }
        if (resolved.kind !== 'id' && resolved.kind !== 'appearance') { unmapped.set(raw.pokemon.name, (unmapped.get(raw.pokemon.name) ?? 0) + 1); continue; }
        const forme = resolved.kind === 'id' ? resolved.id : resolved.forme;
        if (!input.formeIds.has(forme)) { unmapped.set(raw.pokemon.name, (unmapped.get(raw.pokemon.name) ?? 0) + 1); continue; }
        const appearance = resolved.kind === 'appearance' ? resolved.appearance : undefined;
        const method = raw.encounterslot.encountermethod.name;
        const conditions = [...new Set(raw.encounterconditionvaluemaps.map(m => m.encounterconditionvalue.name))].sort(byString);
        const rarity = raw.encounterslot.rarity;
        if (!Number.isInteger(rarity) || rarity < 0) { error('encounter-rows', `area ${area.name}: ${raw.pokemon.name} in ${version} has rarity ${rarity}`); continue; }
        methods.add(method);
        for (const c of conditions) conditionSlugs.add(c);
        const key = JSON.stringify([version, forme, appearance ?? null, method, conditions, raw.min_level, raw.max_level]);
        const found = merged.get(key);
        if (found) found.rate += rarity;
        else merged.set(key, {
          version, forme, ...(appearance ? { appearance } : {}), method, conditions, minLevel: raw.min_level, maxLevel: raw.max_level, rate: rarity,
        });
      }

      for (const e of input.extraEncounters?.[area.name] ?? []) {
        extraUsed.add(area.name);
        if (!gameNames.has(e.version) || !input.formeIds.has(e.forme)) { error('encounter-rows', `area ${area.name}: the extra row of ${e.forme} in ${e.version} names no game or forme`); continue; }
        methods.add(e.method);
        for (const c of e.conditions) conditionSlugs.add(c);
        const key = JSON.stringify([e.version, e.forme, e.appearance ?? null, e.method, e.conditions, e.minLevel, e.maxLevel]);
        const found = merged.get(key);
        if (found) found.rate += e.rate;
        else merged.set(key, { version: e.version, forme: e.forme, ...(e.appearance ? { appearance: e.appearance } : {}), method: e.method, conditions: [...e.conditions], minLevel: e.minLevel, maxLevel: e.maxLevel, rate: e.rate });
      }

      const visitors = input.pelago?.[areaId];
      if (visitors) {
        const replaced = [...merged.values()];
        merged.clear();
        for (const e of visitors) {
          if (!gameNames.has(e.version) || !input.formeIds.has(e.forme)) error('encounter-rows', `area ${areaId}: the row of ${e.forme} in ${e.version} names no game or forme`);
          merged.set(JSON.stringify([e.version, e.forme, null, e.method, e.conditions, e.minLevel, e.maxLevel]), { ...e, conditions: [] });
          methods.add(e.method);
        }
        // PokeAPI rounds the table's rates to whole percents. A row the table lacks, or one further off, means the two have parted.
        for (const old of replaced) {
          const exact = merged.get(JSON.stringify([old.version, old.forme, null, old.method, old.conditions, old.minLevel, old.maxLevel]));
          if (!exact || Math.abs(exact.rate - old.rate) > 0.5) error('encounter-rows', `area ${areaId}: PokeAPI's row of ${old.forme} in ${old.version} is not in the Pelago table`);
        }
        if (replaced.length > 0) findings.push({ severity: 'report', check: 'encounter-pelago-rate', message: `${areaId}: ${replaced.length} PokeAPI rows ship the Pelago table's exact rates` });
      }

      const order = new Map(rawGames.map((g, i) => [g.name, i]));
      const encounters = [...merged.values()].sort((a, b) =>
        order.get(a.version)! - order.get(b.version)! || byString(a.forme, b.forme) || byString(a.appearance ?? '', b.appearance ?? '')
        || byString(a.method, b.method) || byString(a.conditions.join(','), b.conditions.join(',')) || a.minLevel - b.minLevel || a.maxLevel - b.maxLevel);

      const groups = new Map<string, number>();
      for (const e of encounters) {
        versionCounts[e.version] = (versionCounts[e.version] ?? 0) + 1;
        const g = JSON.stringify([e.version, e.method, e.conditions]);
        groups.set(g, (groups.get(g) ?? 0) + e.rate);
        (formeEncounters[e.forme] ??= []).push({ area: areaId, location: locationId, ...e });
      }
      for (const [g, total] of groups) {
        if (total <= 100) continue;
        const version: string = JSON.parse(g)[0];
        overHundred.set(version, [...(overHundred.get(version) ?? []), `${areaId} (${total})`]);
      }

      locationAreas[areaId] = {
        id: areaId,
        name: area.locationareanames[0]?.name ?? locationName,
        sourceIds: 'own' in area ? {} : sourceIds(undefined, area.name),
        location: locationId,
        encounters,
      };
    }

    locations[locationId] = {
      id: locationId,
      name: locationName,
      sourceIds: sourceIds(undefined, loc.name),
      ...(loc.region ? { region: loc.region.name } : {}),
      areas: areaIds,
    };
  }

  // PokeAPI may give the place an ID with the region in it or one made from its name, such as `research-station-no-1`.
  const taken = new Set(Object.values(locations).flatMap(l => [squash(l.id), squash(l.name)]).flatMap(key => [key, key.replace(/^(paldea|hisui)|(paldea|hisui)$/, '')]));
  for (const [id, name, region] of OWN_LOCATIONS) {
    if ([id, name].map(squash).some(own => taken.has(own))) error('encounter-ids', `PokeAPI now has the location ${id}: drop pkdex's own record`);
    locations[id] = { id, name, sourceIds: {}, region, areas: [] };
  }

  for (const area of Object.keys(input.extraEncounters ?? {})) if (!extraUsed.has(area)) error('encounter-rows', `extra encounter rows name the area ${area}, which is no PokeAPI area`);
  for (const [name, n] of sorted(unmapped, ([k]) => k)) error('encounter-forme', `PokeAPI pokemon ${name} has no pkdex forme (${n} encounter rows). Add a crosswalk entry`);
  for (const [name, n] of sorted(unknownVersions, ([k]) => k)) error('encounter-game', `${n} encounter rows name version ${name}, which has no Game entry`);
  for (const [version, areas] of sorted(overHundred, ([k]) => k)) {
    findings.push({
      severity: 'warn',
      check: 'encounter-rate-sum',
      message: `${version}: ${areas.length} (area, method, condition set) groups sum past 100, for example ${areas.slice(0, 5).join(', ')}`,
    });
  }
  for (const name of unnamed) findings.push({ severity: 'report', check: 'encounter-location-name', message: `location ${name} has no English name and takes its PokeAPI name` });
  if (dropped > 0) findings.push({ severity: 'report', check: 'encounter-dropped', message: `${dropped} encounter rows name a pokemon the crosswalk drops` });

  for (const id of [...Object.keys(locations), ...Object.keys(locationAreas), ...Object.keys(games)]) {
    if (!ID_PATTERN.test(id)) error('encounter-ids', `${id} is not a valid ID`);
  }

  return {
    games,
    locations: Object.fromEntries(sorted(Object.entries(locations), ([k]) => k)),
    locationAreas,
    formeEncounters: Object.fromEntries(sorted(Object.entries(formeEncounters), ([k]) => k)),
    vocabulary: { methods: [...methods].sort(byString), conditions: [...conditionSlugs].sort(byString) },
    versionCounts,
    findings,
  };
}

/** Versions the coverage table curates as `partial`. A change in their row count is flagged for review (spec 10.4). */
export const partialVersions = (coverage: CoverageTable): string[] => coverage.versions.filter(v => v.status === 'partial').map(v => v.version).sort(byString);

