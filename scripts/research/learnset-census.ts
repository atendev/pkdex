// Ticket 005 census: fetches every PokeAPI pokemonmove row into .temp/learnsets/
// and prints coverage and size numbers. Never writes data/.
// Run: bun run scripts/research/learnset-census.ts
import { existsSync } from 'fs';
import { mkdir, readFile, writeFile } from 'fs/promises';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { gzipSync } from 'zlib';
import { gql, gqlPaged, LEARNSET_SUPPLEMENT_SELECTION, type RawLearnsetSupplement } from '@utils/pokeapi';
import { mergeLearnsetSupplement } from '@build/supplement';
import type { Learnset } from '@types';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '../..');
const OUT = join(ROOT, '.temp/learnsets');

type Row = RawLearnsetSupplement & { order: number | null; enhancement_level: number | null; pokemon_id: number };

interface Lookups {
  pokemon: { id: number; name: string; is_default: boolean; pokemon_species_id: number }[];
  species: { aggregate: { count: number } };
  versiongroup: { id: number; name: string; order: number; generation_id: number }[];
  movelearnmethod: { name: string }[];
}

const LOOKUP_QUERY = `
  query Lookups {
    pokemon(order_by: { id: asc }) { id name is_default pokemon_species_id }
    species: pokemonspecies_aggregate { aggregate { count } }
    versiongroup(order_by: { id: asc }) { id name order generation_id }
    movelearnmethod(order_by: { id: asc }) { name }
  }
`;

async function cached<T>(file: string, fetcher: () => Promise<T>): Promise<T> {
  const path = join(OUT, file);
  if (existsSync(path)) return JSON.parse(await readFile(path, 'utf-8')) as T;
  const data = await fetcher();
  await writeFile(path, JSON.stringify(data));
  return data;
}

const tally = <K extends string | number>(items: K[]) => {
  const m = new Map<K, number>();
  for (const k of items) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
};

const sizes = (text: string) => ({ bytes: Buffer.byteLength(text), gzip: gzipSync(text).length });

await mkdir(OUT, { recursive: true });

const rows = await cached<Row[]>('pokemonmove.json', () =>
  gqlPaged<Row>('pokemonmove', `${LEARNSET_SUPPLEMENT_SELECTION} order enhancement_level pokemon_id`)
);
const lookups = await cached<Lookups>('lookups.json', () => gql<Lookups>(LOOKUP_QUERY));

const pokemonById = new Map(lookups.pokemon.map(p => [p.id, p]));
const monsWithRows = new Set(rows.map(r => r.pokemon_id));
const mons = [...monsWithRows].map(id => pokemonById.get(id)!);
const monsWithout = lookups.pokemon.filter(p => !monsWithRows.has(p.id));

const vgCounts = tally(rows.map(r => r.versiongroup.name));
const vgMons = new Map<string, Set<number>>();
for (const r of rows) (vgMons.get(r.versiongroup.name) ?? vgMons.set(r.versiongroup.name, new Set()).get(r.versiongroup.name)!).add(r.pokemon_id);

const dupKey = (r: Row) => `${r.pokemon_id}|${r.move.name}|${r.movelearnmethod.name}|${r.versiongroup.name}|${r.level}`;
const dupCount = rows.length - new Set(rows.map(dupKey)).size;

const productionShape = rows.map(({ order, enhancement_level, pokemon_id, ...rest }) => rest);
const rawText = JSON.stringify(productionShape);

const current = JSON.parse(await readFile(join(ROOT, 'data/learnsets.json'), 'utf-8')) as Record<string, Learnset>;
const currentText = JSON.stringify(current);
let strippedRecords = 0;
const base = structuredClone(current);
for (const ls of Object.values(base)) {
  for (const [move, recs] of Object.entries(ls.moves)) {
    const kept = recs!.filter(r => r.versionGroup === undefined);
    strippedRecords += recs!.length - kept.length;
    if (kept.length) (ls.moves as Record<string, unknown>)[move] = kept;
    else delete (ls.moves as Record<string, unknown>)[move];
  }
}
const baseRecords = Object.values(base).reduce((n, ls) => n + Object.values(ls.moves).reduce((m, r) => m + r!.length, 0), 0);
const baseText = JSON.stringify(base);
const { matched, unmatched } = mergeLearnsetSupplement(base, productionShape);
const mergedMin = JSON.stringify(base);
const mergedPretty = JSON.stringify(base, null, 2);
await writeFile(join(OUT, 'learnsets.merged.json'), mergedPretty);

const stats = {
  fetchedAt: new Date().toISOString(),
  rows: rows.length,
  idRange: [rows[0]!.id, rows.at(-1)!.id],
  exactDuplicateRows: dupCount,
  distinctMoves: new Set(rows.map(r => r.move.name)).size,
  coverage: {
    pokemonRows: lookups.pokemon.length,
    pokemonWithMoves: mons.length,
    defaultWithMoves: mons.filter(p => p.is_default).length,
    nonDefaultWithMoves: mons.filter(p => !p.is_default).length,
    speciesTotal: lookups.species.aggregate.count,
    speciesWithMoves: new Set(mons.map(p => p.pokemon_species_id)).size,
    pokemonWithoutMoves: monsWithout.map(p => p.name),
  },
  methods: Object.fromEntries([...tally(rows.map(r => r.movelearnmethod.name))].sort((a, b) => b[1] - a[1])),
  methodsDeclared: lookups.movelearnmethod.map(m => m.name),
  versionGroups: lookups.versiongroup.map(vg => ({
    name: vg.name, gen: vg.generation_id, rows: vgCounts.get(vg.name) ?? 0, pokemon: vgMons.get(vg.name)?.size ?? 0,
  })),
  rowsPerGeneration: Object.fromEntries([...tally(rows.map(r => r.versiongroup.generation.id))].sort((a, b) => a[0] - b[0])),
  level: {
    null: rows.filter(r => r.level == null).length,
    zeroByMethod: Object.fromEntries(tally(rows.filter(r => r.level === 0).map(r => r.movelearnmethod.name))),
  },
  orderNonNull: rows.filter(r => r.order != null).length,
  enhancementLevelNonNullByVg: Object.fromEntries(tally(rows.filter(r => r.enhancement_level != null).map(r => r.versiongroup.name))),
  size: {
    raw: sizes(rawText),
    currentFile: { prettyBytes: Buffer.byteLength(JSON.stringify(current, null, 2)), ...sizes(currentText) },
    showdownBase: { records: baseRecords, strippedPokeapiRecords: strippedRecords, ...sizes(baseText) },
    merged: {
      matchedRows: matched,
      unmatchedRows: unmatched.length,
      unmatchedPokemon: Object.fromEntries([...tally(unmatched)].sort((a, b) => b[1] - a[1])),
      records: baseRecords + matched,
      prettyBytes: Buffer.byteLength(mergedPretty),
      prettyGzip: gzipSync(mergedPretty).length,
      ...sizes(mergedMin),
    },
  },
};

await writeFile(join(OUT, 'stats.json'), JSON.stringify(stats, null, 2));
console.log(`rows ${stats.rows} · merged pretty ${stats.size.merged.prettyBytes} B · stats in .temp/learnsets/stats.json`);
