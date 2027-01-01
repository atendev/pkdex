/**
 * Cuts the committed full-pipeline fixtures (`tests/fixtures/pipeline/`) from a filled source cache.
 * Usage: `bun run scripts/trim-fixtures.ts [cacheDir]`, default `.cache/sources`. Never fetches.
 */
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { BulbapediaData } from './history/bulbapediaSource';
import { descriptionPageId, type DescriptionExtract } from './history/bulbapediaText';
import { SourceCache } from './pipeline/cache';
import { createGraphqlClient } from './pipeline/graphql';
import { compareCodeUnits } from './pipeline/hash';
import { ADAPTERS, ADAPTER_KEYS } from './pipeline/adapters';
import type { FetchedSources } from './pipeline/sources';
import type { SpriteTree } from './pipeline/spriteSource';
import { SEEDS } from './pipeline/steps';

const OUT = resolve('tests/fixtures/pipeline');
const MOVE_SAMPLE = 40;
const RAW_HOST = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/';

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Row = Record<string, any>;

const cache = new SourceCache({ dir: resolve(process.argv[2] ?? '.cache/sources'), mode: 'offline' });
const deps = { client: createGraphqlClient(), cache };
const fetched: FetchedSources = { paged: {} };
const seeds: Record<string, any> = {};
for (const [name, seed] of Object.entries(SEEDS)) seeds[name] = await seed.fetch(deps, fetched);

/** Every n-th move by name. The filter ignores the pokemon, so formes with equal learnsets stay equal. */
function trimLearnsets(rows: Row[]): Row[] {
  const moves = [...new Set(rows.map(r => r.move.name as string))].sort(compareCodeUnits);
  const kept = new Set(moves.filter((_, i) => i % MOVE_SAMPLE === 0));
  return rows.filter(r => kept.has(r.move.name));
}

/** Source names of the golden species, whose Pokédex entries stay whole. */
const GOLDEN_SPECIES = new Set(Object.values(JSON.parse(await readFile(resolve('tests/golden/species.json'), 'utf-8')) as Record<string, Row>).map(r => r.sourceIds.pokeapi as string));

/** The first entry of every species, and all of them for golden species. */
function trimFlavorText(rows: Row[]): Row[] {
  const seen = new Set<string>();
  return rows.filter(r => GOLDEN_SPECIES.has(r.pokemonspecy.name) || (!seen.has(r.pokemonspecy.name) && !!seen.add(r.pokemonspecy.name)));
}

const goldenIds = async (file: string) => Object.values(JSON.parse(await readFile(resolve(`tests/golden/${file}.json`), 'utf-8')) as Record<string, Row>);

/** The same cut for the descriptions of one kind: every row of a golden record, and the first of any other. */
async function trimEntityText(rows: Row[], kind: 'move' | 'ability' | 'item', golden: string): Promise<Row[]> {
  const whole = new Set((await goldenIds(golden)).map(r => r.sourceIds?.pokeapi as string));
  const seen = new Set<string>();
  return rows.filter(r => whole.has(r[kind].name) || (!seen.has(r[kind].name) && !!seen.add(r[kind].name)));
}

async function trimDescriptionPages(extracts: Record<string, unknown>): Promise<Record<string, unknown>> {
  const out = { ...extracts };
  for (const [kind, golden] of [['move', 'moves'], ['ability', 'abilities'], ['item', 'items']] as const) {
    const whole = new Set((await goldenIds(golden)).map(r => r.id as string));
    out[descriptionPageId(kind)] = (extracts[descriptionPageId(kind)] as DescriptionExtract[]).map(e => (whole.has(e.id) ? e : { ...e, rows: e.rows.slice(0, 1) }));
  }
  return out;
}

/** The trainer pages the tests read, of the 150 in one extract. */
const TRAINER_PAGES = new Set(['Kanto Route 3', 'Roxanne', 'Trainer Tower', 'Unova Route 9']);

/**
 * The page groups too big to commit whole, cut to what the golden records and the tests read.
 * Add a page here when one of them needs it.
 */
const PAGE_CUTS: Readonly<Record<string, (id: string, extract: unknown) => unknown>> = {
  'catch-': (id, extract) => (id === 'catch-team-aqua-hideout' ? extract : { rows: [] }),
  'places-': (id, extract) => (id === 'places-1' || id === 'places-2' ? extract : []),
  'trainers-': (_, extract) => (extract as { title: string }[]).filter(page => TRAINER_PAGES.has(page.title)),
};

function cutPages(extracts: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(extracts).map(([id, extract]) => {
    const cut = Object.entries(PAGE_CUTS).find(([prefix]) => id.startsWith(prefix));
    return [id, cut ? cut[1](id, extract) : extract];
  }));
}

const goldenEncounters = JSON.parse(await readFile(resolve('tests/golden/encounters.json'), 'utf-8')) as Record<string, Row>;
/** Source names of the golden location areas, whose encounters stay whole. */
const GOLDEN_AREAS = new Set(Object.values(goldenEncounters).filter(r => r.encounters).map(r => r.sourceIds.pokeapi as string));

/** Every location and area, with the first encounter of each version in each location, and all of them in golden areas. */
function trimLocations(rows: Row[]): Row[] {
  return rows.map(location => {
    const seen = new Set<string>();
    return {
      ...location,
      locationareas: location.locationareas.map((area: Row) => ({
        ...area,
        encounters: GOLDEN_AREAS.has(area.name)
          ? area.encounters
          : area.encounters.filter((e: Row) => !seen.has(e.version.name) && !!seen.add(e.version.name)),
      })),
    };
  });
}

const leaves = (value: Json, path: string[] = []): [string[], string][] => {
  if (typeof value === 'string') return [[path, value]];
  if (value === null || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([k, v]) => leaves(v, [...path, k]));
};

const KEPT_KEYS = new Set(['front_default', 'front_shiny', 'other.official-artwork.front_default']);

/** The kept keys of one sprite object, or its first non-null key when it has none of them. */
function trimSprites(sprites: Json): Json {
  const all = leaves(sprites);
  const chosen = all.filter(([path]) => KEPT_KEYS.has(path.join('.')));
  const out: Row = {};
  for (const [path, url] of chosen.length > 0 ? chosen : all.slice(0, 1)) {
    let node = out;
    for (const key of path.slice(0, -1)) node = node[key] ??= {};
    node[path.at(-1)!] = url;
  }
  return out;
}

const trimSpriteRows = (rows: Row[], field: string): Row[] =>
  rows.map(r => ({ ...r, [field]: r[field].map((s: Row) => ({ ...s, sprites: trimSprites(s.sprites) })) }));

const rowsOf = (id: string): Row[] => (fetched.paged as Record<string, { rows: Row[] }>)[id]!.rows;
const paged: Record<string, Row[]> = Object.fromEntries(Object.keys(fetched.paged).map(id => [id, rowsOf(id)]));
paged.flavorText = trimFlavorText(paged.flavorText!);
paged.moveFlavorText = await trimEntityText(paged.moveFlavorText!, 'move', 'moves');
paged.abilityFlavorText = await trimEntityText(paged.abilityFlavorText!, 'ability', 'abilities');
paged.itemFlavorText = await trimEntityText(paged.itemFlavorText!, 'item', 'items');
paged.learnsets = trimLearnsets(paged.learnsets!);
paged.locations = trimLocations(paged.locations!);
paged.sprites = trimSpriteRows(paged.sprites!, 'pokemonsprites');
paged.formSprites = trimSpriteRows(paged.formSprites!, 'pokemonformsprites');

const referenced = new Set(
  leaves([paged.sprites, paged.formSprites, paged.itemSprites] as Json)
    .filter(([, v]) => v.startsWith(RAW_HOST))
    .map(([, v]) => v.slice(RAW_HOST.length)),
);
const tree = seeds.rawSpriteTree as SpriteTree;
const spriteTree: SpriteTree = { commit: tree.commit, files: tree.files.filter(f => referenced.has(f)) };

/** The tests pin the date each source was read, so a re-cut keeps the committed one. */
async function keepRetrieved(path: string, value: unknown): Promise<unknown> {
  if (typeof (value as Row).retrieved !== 'string' || !existsSync(path)) return value;
  const committed = JSON.parse(gunzipSync(await readFile(path)).toString('utf-8')) as Row;
  return { ...(value as Row), retrieved: committed.retrieved };
}

await mkdir(OUT, { recursive: true });
const save = async (name: string, value: unknown) => {
  const path = join(OUT, `${name}.json.gz`);
  const bytes = gzipSync(JSON.stringify(await keepRetrieved(path, value)), { level: 9 });
  await writeFile(path, bytes);
  console.log(`${name}: ${(bytes.length / 1024).toFixed(0)}K`);
};
for (const id of Object.keys(paged).sort(compareCodeUnits)) await save(id, paged[id]);
await save('meta', fetched.meta!.value);
const bulbapedia = fetched.bulbapedia!.value as BulbapediaData;
bulbapedia.extracts = cutPages(await trimDescriptionPages(bulbapedia.extracts));
// Competitive data stays at the Showdown commit `@pkmn/sim` was built from, which its test compares it with.
for (const key of ADAPTER_KEYS.filter(k => k !== 'showdownCompetitive')) await save(ADAPTERS[key].fixture, key === 'sprites' ? spriteTree : fetched[key]!.value);
