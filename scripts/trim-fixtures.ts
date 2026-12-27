/**
 * Cuts the committed full-pipeline fixtures (`tests/fixtures/pipeline/`) from a filled source cache.
 * Usage: `bun run scripts/trim-fixtures.ts [cacheDir]`, default `.cache/sources`. Never fetches.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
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

await mkdir(OUT, { recursive: true });
const save = async (name: string, value: unknown) => {
  const bytes = gzipSync(JSON.stringify(value), { level: 9 });
  await writeFile(join(OUT, `${name}.json.gz`), bytes);
  console.log(`${name}: ${(bytes.length / 1024).toFixed(0)}K`);
};
for (const id of Object.keys(paged).sort(compareCodeUnits)) await save(id, paged[id]);
await save('meta', fetched.meta!.value);
for (const key of ADAPTER_KEYS) await save(ADAPTERS[key].fixture, key === 'sprites' ? spriteTree : fetched[key]!.value);
