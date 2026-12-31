import { buildItemHolders, buildVersionGroupIndexes, INDEX_FIELDS } from '../build/indexes';
import { checkItemHolders, checkVersionGroupIndexes } from '../checks/indexes';
import { collectIds } from '../release/diff';
import type { CapBuild } from '../build/cap';
import type { Competitive } from '../build/competitive';
import { splitDraftFile } from '../build/randomBattles';
import { checkApart } from '../checks/apart';
import type { SpecialEntry } from '../schema/apart';
import { flattenRenames, type RenameEntry } from './renames';
import { buildAliases } from './aliases';
import type { SourceTrust } from '../../src/records.ts';
import { ID_PATTERN } from '../ids/toId.ts';
import type { Finding } from './report';
import { describeFiles, type OutputFile } from './writer';

type Rec = Record<string, any>;
type Records = Record<string, Rec>;

/** Spec 13.6: the build fails above either `MAX` limit. */
export const MAX_FILE_BYTES = 1_000_000;
export const MAX_TREE_BYTES = 130_000_000;
export const WARN_TREE_BYTES = 120_000_000;
export const WARN_FILE_COUNT = 25_000;

/** Files that may exceed `MAX_FILE_BYTES`. Only `manifest.json`, which lists every other file (spec 13.5). */
export const OVER_BUDGET_ALLOWED: ReadonlySet<string> = new Set(['manifest.json']);

export interface LayoutMeta {
  schemaVersion: number;
  dataVersion: string;
  generatedAt: string;
  /** `sprites` is the PokeAPI/sprites commit the sprite stems were checked against (spec 9.4). */
  sources: { pkmn: Record<string, string>; pokeapi: string; sprites?: string };
  /** The trust of every source, copied from the source manifest. */
  trust: Record<string, SourceTrust>;
}

export interface LayoutInput {
  /** Parsed outputs by bag name. */
  get: (name: string) => unknown;
  meta: LayoutMeta;
  /** Root `NOTICE` and `LICENSE-DATA` text, copied into the tree. */
  notices: { notice: string; licenseData: string };
  /** Curated rename entries, flattened into `renames.json` and checked against the IDs of this layout. */
  renames?: readonly RenameEntry[];
}

export interface LayoutResult {
  files: OutputFile[];
  findings: Finding[];
  /** Entity count per type, as written to `meta.json`. */
  counts: Record<string, number>;
  stats: { files: number; bytes: number; largest: { path: string; bytes: number } };
  /** Version group ID to the size of its `indexes/version-groups/{vg}.json`, for the build report (spec 12.3 check 3). */
  groupIndexBytes: Record<string, number>;
}

const byKey = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const sortedKeys = (r: object): string[] => Object.keys(r).sort(byKey);
const compact = (v: unknown): string => JSON.stringify(v);
const pick = (src: Rec, keys: readonly string[]): Rec => Object.fromEntries(keys.filter(k => src[k] !== undefined).map(k => [k, src[k]]));

const head = (r: Rec): Rec => ({ id: r.id, name: r.name, sourceIds: r.sourceIds });

/**
 * Turns the validated outputs into the `data/` tree of spec 13.2. Pure: the same input gives the same files.
 * Findings are budget and consistency errors the build must fail on.
 */
export function buildLayout(input: LayoutInput): LayoutResult {
  const findings: Finding[] = [];
  const err = (check: string, message: string) => findings.push({ severity: 'error', check, message });
  const files = new Map<string, string>();
  const put = (path: string, value: unknown) => {
    if (files.has(path)) err('layout-path', `${path} is written twice`);
    files.set(path, compact(value));
  };
  const get = <T>(name: string): T => (input.get(name) ?? {}) as T;
  const counts: Record<string, number> = {};

  const dirIds = new Map<string, string[]>();
  const writeEntities = (dir: string, records: Records, rows: Rec[], count = dir) => {
    counts[count] = rows.length;
    const ids = sortedKeys(records);
    for (const id of ids) {
      if (!ID_PATTERN.test(id)) err('layout-id', `${dir}: "${id}" is not a valid file name ID`);
      else if (id === 'index') err('layout-reserved', `${dir}: the ID "index" is a reserved stem`);
    }
    put(`${dir}/index.json`, rows);
    dirIds.set(dir, ids);
  };

  /** `cap/` mirrors the ordinary layout, so the client reads it with the same code. */
  const writeCap = (cap: Partial<CapBuild>) => {
    const records = (value: object | undefined) => (value ?? {}) as Records;
    const speciesOfCap = records(cap.species);
    const formesOfCap = records(cap.formes);
    const chains = records(cap.evolutionChains);
    for (const id of sortedKeys(speciesOfCap)) put(`cap/species/${id}.json`, { species: speciesOfCap[id], formes: (speciesOfCap[id]!.formes as string[]).map(f => formesOfCap[f]) });
    writeEntities('cap/species', speciesOfCap, sortedKeys(speciesOfCap).map(id => ({ ...head(speciesOfCap[id]!), ...pick(speciesOfCap[id]!, INDEX_FIELDS.species!) })), 'cap.species');
    put('cap/formes/index.json', sortedKeys(formesOfCap).map(id => ({ ...head(formesOfCap[id]!), ...pick(formesOfCap[id]!, INDEX_FIELDS.formes!) })));
    counts['cap.formes'] = Object.keys(formesOfCap).length;
    for (const [dir, value] of [['moves', cap.moves], ['abilities', cap.abilities], ['items', cap.items]] as const) {
      const own = records(value);
      for (const id of sortedKeys(own)) put(`cap/${dir}/${id}.json`, own[id]);
      writeEntities(`cap/${dir}`, own, sortedKeys(own).map(id => ({ ...head(own[id]!), ...pick(own[id]!, INDEX_FIELDS[dir]!) })), `cap.${dir}`);
    }
    const learnsetsOfCap = records(cap.learnsets);
    for (const id of sortedKeys(learnsetsOfCap)) put(`cap/learnsets/${id}.json`, learnsetsOfCap[id]);
    counts['cap.learnsets'] = Object.keys(learnsetsOfCap).length;
    const chainOf: Record<string, string> = {};
    for (const root of sortedKeys(chains)) {
      put(`cap/evolution-chains/${root}.json`, chains[root]);
      for (const s of chains[root]!.species as string[]) chainOf[s] = root;
    }
    put('cap/indexes/forme-species.json', Object.fromEntries(sortedKeys(formesOfCap).map(id => [id, formesOfCap[id]!.species])));
    put('cap/indexes/species-chain.json', Object.fromEntries(sortedKeys(chainOf).map(k => [k, chainOf[k]!])));
  };

  // Root single files.
  for (const [name, file] of [['types', 'types'], ['natures', 'natures'], ['games', 'games'], ['versionGroups', 'version-groups'], ['generations', 'generations'], ['learnMethods', 'learn-methods'], ['statusConditions', 'status-conditions'], ['effortLevels', 'effort-levels'], ['contests', 'contests'], ['farmHarvests', 'farm-harvests'], ['statRules', 'stat-rules'], ['battleRules', 'battle-rules']] as const) {
    const value = get<Rec>(name);
    counts[name] = Object.keys(value).length;
    put(`${file}.json`, value);
  }
  const cooking = get<Rec>('cooking');
  for (const food of sortedKeys(cooking)) put(`cooking/${food}.json`, cooking[food]);
  counts.cooking = Object.keys(cooking).length;
  const eateries = get<Rec>('eateries');
  for (const file of sortedKeys(eateries)) put(`eateries/${file}.json`, eateries[file]);
  counts.eateries = Object.keys(eateries).length;
  const sideFeatures = get<Rec>('sideFeatures');
  for (const file of sortedKeys(sideFeatures)) put(`side-features/${file}.json`, sideFeatures[file]);
  counts.sideFeatures = Object.keys(sideFeatures).length;
  for (const name of ['trainers', 'battleFacilities']) for (const [path, value] of (input.get(name) ?? []) as [string, unknown][]) put(path, value);
  put('machines.json', get('machines'));
  put('renames.json', {});
  put('aliases.json', {});
  const writeRenames = () => {
    const flat = flattenRenames(input.renames ?? [], collectIds([...files.keys()], p => JSON.parse(files.get(p)!)));
    for (const message of flat.errors) err('renames', message);
    files.set('renames.json', compact(flat.table));
    files.set('aliases.json', compact(buildAliases({ moves: get<Records>('moves'), abilities: get<Records>('abilities'), items: get<Records>('items') }, flat.table)));
  };

  // Species files: the species, all its formes (with events and appearances).
  const species = get<Records>('species');
  const formes = get<Records>('formes');
  const formesOfSpecies = new Map<string, string[]>();
  for (const id of sortedKeys(formes)) formesOfSpecies.set(formes[id]!.species, [...(formesOfSpecies.get(formes[id]!.species) ?? []), id]);
  for (const id of sortedKeys(species)) {
    const listed: string[] = species[id]!.formes;
    const owned = formesOfSpecies.get(id) ?? [];
    if (listed.length !== owned.length || listed.some(f => !owned.includes(f))) err('layout-species-formes', `species ${id} lists formes [${listed.join(', ')}] but the forme records point to [${owned.join(', ')}]`);
    put(`species/${id}.json`, { species: species[id], formes: listed.map(f => formes[f]).filter(Boolean) });
  }
  writeEntities('species', species, sortedKeys(species).map(id => ({ ...head(species[id]!), ...pick(species[id]!, INDEX_FIELDS.species!) })));
  put('formes/index.json', get('formesIndex'));
  counts.formes = Object.keys(formes).length;

  for (const [dir, name] of [['moves', 'moves'], ['items', 'items'], ['abilities', 'abilities'], ['pokedexes', 'pokedexes'], ['locations', 'locations']] as const) {
    const records = get<Records>(name);
    for (const id of sortedKeys(records)) put(`${dir}/${id}.json`, records[id]);
    writeEntities(dir, records, sortedKeys(records).map(id => ({ ...head(records[id]!), ...pick(records[id]!, INDEX_FIELDS[dir]!) })));
  }

  // Evolution chains: one file per root species.
  const chains = get<Records>('evolutions');
  for (const id of sortedKeys(chains)) put(`evolution-chains/${id}.json`, chains[id]);
  writeEntities('evolution-chains', chains, sortedKeys(chains).map(id => {
    const root = species[id];
    return { id, name: root?.name ?? id, ...(root ? { sourceIds: root.sourceIds } : {}), species: chains[id]!.species };
  }), 'evolutionChains');

  const areas = get<Records>('locationAreas');
  for (const id of sortedKeys(areas)) put(`location-areas/${id}.json`, areas[id]);
  put('location-areas/index.json', sortedKeys(areas).map(id => ({ ...head(areas[id]!), location: areas[id]!.location })));
  counts.locationAreas = Object.keys(areas).length;
  dirIds.set('location-areas', sortedKeys(areas));

  const learnsets = get<Records>('learnsets');
  for (const id of sortedKeys(learnsets)) put(`learnsets/${id}.json`, learnsets[id]);
  counts.learnsets = Object.keys(learnsets).length;
  dirIds.set('learnsets', sortedKeys(learnsets));

  const presence = get<Records>('presence');
  for (const id of sortedKeys(presence)) {
    if (!ID_PATTERN.test(id)) err('layout-id', `presence: "${id}" is not a valid file name ID`);
    put(`presence/${id}.json`, presence[id]);
  }
  counts.presence = Object.keys(presence).length;

  const sprites = get<Records>('sprites');
  for (const id of sortedKeys(sprites)) put(`sprites/${id}.json`, sprites[id]);
  counts.sprites = Object.keys(sprites).length;
  dirIds.set('sprites', sortedKeys(sprites));

  // Pokémon Conquest, apart from every other record.
  const conquestSpecies = get<Records>('conquestSpecies');
  const conquestWarriors = get<Records>('conquestWarriors');
  for (const [dir, records, fields, count] of [['conquest/species', conquestSpecies, ['id', 'galleryNumber'], 'conquestSpecies'], ['conquest/warriors', conquestWarriors, ['id', 'name', 'archetype'], 'conquestWarriors']] as const) {
    const ids = sortedKeys(records);
    for (const id of ids) put(`${dir}/${id}.json`, records[id]);
    writeEntities(dir, records, ids.map(id => pick(records[id]!, fields)), count);
  }
  const conquestMoves = get<Rec>('conquestMoves');
  put('conquest/moves.json', conquestMoves);
  counts.conquestMoves = Object.keys(conquestMoves.moves ?? {}).length;
  for (const [name, file, count] of [['conquestAbilities', 'abilities', 'conquestAbilities'], ['conquestSkills', 'skills', 'conquestSkills'], ['conquestKingdoms', 'kingdoms', 'conquestKingdoms'], ['conquestEpisodes', 'episodes', 'conquestEpisodes']] as const) {
    const value = get<Rec>(name);
    counts[count] = Object.keys(value).length;
    put(`conquest/${file}.json`, value);
  }

  // Precomputed indexes.
  put('indexes/forme-species.json', Object.fromEntries(sortedKeys(formes).map(id => [id, formes[id]!.species])));
  const speciesChain: Record<string, string> = {};
  for (const root of sortedKeys(chains)) for (const s of chains[root]!.species as string[]) speciesChain[s] = root;
  for (const id of sortedKeys(species)) if (speciesChain[id] === undefined) err('layout-chain', `species ${id} is in no evolution chain`);
  put('indexes/species-chain.json', Object.fromEntries(sortedKeys(speciesChain).map(k => [k, speciesChain[k]!])));
  put('indexes/species-pokedexes.json', get('speciesPokedexes'));

  const moveLearners = buildMoveLearners(learnsets, formes);
  for (const id of sortedKeys(moveLearners)) {
    if (!ID_PATTERN.test(id)) err('layout-id', `indexes/move-learners: "${id}" is not a valid file name ID`);
    put(`indexes/move-learners/${id}.json`, moveLearners[id]);
  }
  const formeEncounters = get<Record<string, unknown[]>>('formeEncounters');
  for (const id of sortedKeys(formeEncounters)) put(`indexes/forme-encounters/${id}.json`, formeEncounters[id]);
  const formeWildLevels = get<Record<string, unknown[]>>('formeWildLevels');
  for (const id of sortedKeys(formeWildLevels)) put(`indexes/forme-wild-levels/${id}.json`, formeWildLevels[id]);
  const formeWildZones = get<Record<string, unknown[]>>('formeWildZones');
  for (const id of sortedKeys(formeWildZones)) put(`indexes/forme-wild-zones/${id}.json`, formeWildZones[id]);
  const formeSpecialEncounters = get<Record<string, unknown[]>>('formeSpecialEncounters');
  for (const id of sortedKeys(formeSpecialEncounters)) put(`indexes/forme-special-encounters/${id}.json`, formeSpecialEncounters[id]);
  const formeRaids = get<Record<string, unknown[]>>('formeRaids');
  for (const id of sortedKeys(formeRaids)) put(`indexes/forme-raids/${id}.json`, formeRaids[id]);
  const formeEventOutbreaks = get<Record<string, unknown[]>>('formeEventOutbreaks');
  for (const id of sortedKeys(formeEventOutbreaks)) put(`indexes/forme-event-outbreaks/${id}.json`, formeEventOutbreaks[id]);
  const shops = get<Record<string, { stock: unknown }>>('shops');
  for (const id of sortedKeys(shops)) put(`shops/${id}.json`, shops[id]);
  put('shops/index.json', sortedKeys(shops).map(id => { const { stock: _, ...row } = shops[id]!; return row; }));
  const itemPickups = get<Record<string, unknown[]>>('itemPickups');
  for (const id of sortedKeys(itemPickups)) put(`indexes/item-pickups/${id}.json`, itemPickups[id]);
  const formeDrops = get<Record<string, unknown[]>>('formeDrops');
  for (const id of sortedKeys(formeDrops)) put(`indexes/forme-drops/${id}.json`, formeDrops[id]);
  put('drop-tiers.json', get('dropTiers'));
  put('underground-levels.json', get('undergroundLevels'));
  const formeWildPlaces = get<Record<string, unknown[]>>('formeWildPlaces');
  for (const id of sortedKeys(formeWildPlaces)) put(`indexes/forme-wild-places/${id}.json`, formeWildPlaces[id]);

  const moves = get<Records>('moves');
  const abilities = get<Records>('abilities');
  const versionGroups = sortedKeys(get<Records>('versionGroups'));
  const groupIndexes = buildVersionGroupIndexes({ formes, moves, abilities, items: get<Records>('items') }, versionGroups);
  for (const vg of versionGroups) put(`indexes/version-groups/${vg}.json`, groupIndexes[vg]);
  put('indexes/item-holders.json', buildItemHolders(formes));
  const read = (path: string): unknown => (files.has(path) ? JSON.parse(files.get(path)!) : undefined);
  findings.push(...checkVersionGroupIndexes({ read, formes, moves, abilities, items: get<Records>('items'), versionGroups }), ...checkItemHolders({ read, formes }));
  const groupIndexBytes = Object.fromEntries(versionGroups.map(vg => [vg, Buffer.byteLength(files.get(`indexes/version-groups/${vg}.json`)!)]));

  // Every index.json agrees with the files beside it (spec 13.5).
  for (const [dir, ids] of dirIds) {
    if (dir === 'learnsets' || dir === 'sprites' || dir === 'location-areas') continue;
    const index = JSON.parse(files.get(`${dir}/index.json`) ?? '[]') as { id: string }[];
    const listed = index.map(r => r.id);
    if (listed.length !== ids.length || listed.some((id, i) => id !== ids[i])) err('layout-index', `${dir}/index.json does not list exactly the files in ${dir}/`);
  }

  const cap = get<Partial<CapBuild>>('cap');
  const special = get<Record<string, SpecialEntry>>('special');
  findings.push(...checkApart({ cap, special, species, formes, moves, abilities, items: get<Records>('items'), conquestAbilities: get<Records>('conquestAbilities'), files }));
  writeCap(cap);
  const competitive = get<Partial<Competitive>>('competitive');
  for (const [ruleset, file] of Object.entries(competitive.tiers ?? {})) put(`competitive/tiers/${ruleset}.json`, file);
  if (competitive.formats) {
    put('competitive/formats.json', competitive.formats);
    put('competitive/ability-ratings.json', competitive.abilityRatings);
    put('cap/tiers.json', competitive.capTiers);
    counts.competitiveFormats = Object.keys(competitive.formats.formats).length;
  }
  for (const [folder, sets] of [['competitive/random-battles', competitive.randomBattles], ['cap/random-battles', competitive.capRandomBattles]] as const) {
    for (const [name, file] of Object.entries(sets ?? {})) {
      if (file.kind === 'draft-factory') for (const [path, value] of splitDraftFile(`${folder}/${name}`, file)) put(path, value);
      else put(`${folder}/${name}.json`, file);
    }
  }
  for (const id of sortedKeys(special)) put(`special/${id}.json`, special[id]);
  writeEntities('special', special, sortedKeys(special).map(id => ({ ...head(special[id] as Rec), ...pick(special[id] as Rec, ['num', 'kind', 'types', 'versionGroups', 'formeOf']) })));

  put('meta.json', { schemaVersion: input.meta.schemaVersion, dataVersion: input.meta.dataVersion, generatedAt: input.meta.generatedAt, sources: input.meta.sources, trust: input.meta.trust, counts: Object.fromEntries(sortedKeys(counts).map(k => [k, counts[k]!])) });
  files.set('NOTICE', input.notices.notice);
  files.set('LICENSE-DATA', input.notices.licenseData);
  writeRenames();

  const out: OutputFile[] = [...files].map(([path, content]) => ({ path, content }));
  const manifest = describeFiles(out);
  out.push({ path: 'manifest.json', content: compact({ files: manifest }) });
  out.sort((a, b) => byKey(a.path, b.path));

  const stats = checkBudgets(out, findings);
  return { files: out, findings, counts, stats, groupIndexBytes };
}

/** Spec 13.6. Errors name the offending path. `manifest.json` is exempt from the file cap. */
export function checkBudgets(files: readonly OutputFile[], findings: Finding[]): LayoutResult['stats'] {
  let bytes = 0;
  let largest = { path: '', bytes: 0 };
  for (const f of files) {
    const size = Buffer.byteLength(f.content);
    bytes += size;
    if (size > largest.bytes) largest = { path: f.path, bytes: size };
    if (size > MAX_FILE_BYTES && !OVER_BUDGET_ALLOWED.has(f.path)) findings.push({ severity: 'error', check: 'budget-file', message: `${f.path} is ${size} bytes, over the ${MAX_FILE_BYTES} byte file limit` });
  }
  if (bytes > MAX_TREE_BYTES) findings.push({ severity: 'error', check: 'budget-tree', message: `the tree is ${bytes} bytes, over the ${MAX_TREE_BYTES} byte limit` });
  else if (bytes > WARN_TREE_BYTES) findings.push({ severity: 'warn', check: 'budget-tree', message: `the tree is ${bytes} bytes, above the ${WARN_TREE_BYTES} byte warning` });
  if (files.length > WARN_FILE_COUNT) findings.push({ severity: 'warn', check: 'budget-count', message: `the tree has ${files.length} files, above the ${WARN_FILE_COUNT} file warning` });
  return { files: files.length, bytes, largest };
}

const entryMove = (entry: string | readonly unknown[]): string => (typeof entry === 'string' ? entry : (entry[0] as string));

/** `indexes/move-learners/{moveId}.json` (spec 13.4). Borrowed copies sit in the learnset files, so borrowing formes appear under their own ID. */
export function buildMoveLearners(learnsets: Records, formes: Records): Record<string, { versionGroups: Record<string, Record<string, string[]>>; events: [string, number][] }> {
  const out: Record<string, { versionGroups: Record<string, Record<string, string[]>>; events: [string, number][] }> = {};
  const slot = (move: string) => (out[move] ??= { versionGroups: {}, events: [] });
  for (const formeId of sortedKeys(learnsets)) {
    for (const [vg, methods] of Object.entries(learnsets[formeId]!.versionGroups as Record<string, Record<string, (string | unknown[])[]>>)) {
      for (const [method, entries] of Object.entries(methods)) {
        for (const entry of entries) {
          const list = ((slot(entryMove(entry)).versionGroups[vg] ??= {})[method] ??= []);
          if (list[list.length - 1] !== formeId) list.push(formeId);
        }
      }
    }
  }
  for (const formeId of sortedKeys(formes)) {
    ((formes[formeId]!.events ?? []) as { moves: string[] }[]).forEach((event, index) => {
      for (const move of new Set(event.moves)) slot(move).events.push([formeId, index]);
    });
  }
  for (const id of Object.keys(out)) {
    const entry = out[id]!;
    entry.versionGroups = Object.fromEntries(sortedKeys(entry.versionGroups).map(vg => [vg, Object.fromEntries(sortedKeys(entry.versionGroups[vg]!).map(m => [m, entry.versionGroups[vg]![m]!]))]));
  }
  return out;
}
