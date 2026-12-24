import { readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { ShowdownMod } from '../history/showdownSource';
import type { PkhexData } from '../history/pkhexSource';
import type { PkhexWildData } from '../history/pkhexWildSource';
import type { PretData } from '../history/pretSource';
import type { AlmarsData } from '../history/almarsSource';
import type { SerebiiData } from '../history/serebiiSource';
import type { BulbapediaData } from '../history/bulbapediaSource';
import type { XdCodeData } from '../history/xdCodeSource';
import type { ZaTextportData } from '../history/zaTextportSource';
import { createGraphqlClient, type PagedQuery } from './graphql';
import type { Step } from './runner';
import { STEPS } from './steps';
import { PAGED_QUERIES, POKEAPI_META_URL, type PokeapiMeta, type SpriteTree } from './sources';

const FIXTURE_DIR = join(import.meta.dirname, '../../tests/fixtures/pipeline');

const load = <T>(name: string): T =>
  JSON.parse(gunzipSync(readFileSync(join(FIXTURE_DIR, `${name}.json.gz`))).toString('utf-8')) as T;

type Row = { id: number };

/**
 * The fixtures keep every 40th move's learnset rows (`scripts/trim-fixtures.ts`), so most present formes have no row in a group
 * and presence check 22 cannot hold on them. Its unit tests (`tests/presence/checks.test.ts`) cover it; a fixture build drops its findings.
 */
export const FIXTURE_STEPS: readonly Step[] = STEPS.map(step => step.name !== 'presence' ? step : {
  ...step,
  async run(bag) {
    const out = await step.run(bag);
    return { ...out, presenceFindings: (out.presenceFindings as { check: string }[]).filter(f => f.check !== 'presence:22-no-learnset-row') };
  },
});

const respond = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

/** Runs a fixture build against a temporary source cache, so it cannot read real extracts or leave fixture values at real keys. */
export async function withFixtureCache(build: (cache: string) => Promise<unknown>): Promise<void> {
  const cache = await mkdtemp(join(tmpdir(), 'pkdex-fixture-cache-'));
  try {
    await build(cache);
  } finally {
    await rm(cache, { recursive: true, force: true });
  }
}

/** A PokeAPI endpoint and sprites tree served from the trimmed full-pipeline fixtures (`scripts/trim-fixtures.ts`). */
export function fixtureSources() {
  const specs = Object.values(PAGED_QUERIES);
  const rows = new Map<string, Row[]>(specs.map(spec => [spec.id, load<Row[]>(spec.id)]));
  const meta = load<PokeapiMeta>('meta');

  const specFor = (matches: (spec: PagedQuery) => boolean, query: string): PagedQuery => {
    // Two queries on one table can have nested selections, so the longest match is the query's own.
    const spec = specs.filter(matches).sort((a, b) => b.selection.length - a.selection.length)[0];
    if (!spec) throw new Error(`No fixture for query: ${query.trim().slice(0, 120)}`);
    return spec;
  };

  const fetchImpl = (async (url: string, init: { body?: string }) => {
    if (url === POKEAPI_META_URL) return respond(meta);
    const { query, variables } = JSON.parse(init.body!) as { query: string; variables?: { limit: number; offset: number } };
    if (query.includes('_aggregate')) {
      const spec = specFor(s => query.includes(s.where ? ` ${s.table}_aggregate(where: ${s.where}) ` : ` ${s.table}_aggregate `), query);
      return respond({ data: { agg: { aggregate: { count: rows.get(spec.id)!.length } } } });
    }
    const spec = specFor(s => query.includes(`rows: ${s.table}(`) && query.includes(s.selection), query);
    const { limit, offset } = variables!;
    return respond({ data: { rows: rows.get(spec.id)!.slice(offset, offset + limit) } });
  }) as unknown as typeof fetch;

  return {
    client: createGraphqlClient({ fetch: fetchImpl, retries: 0 }),
    fetchSpriteTree: async () => load<SpriteTree>('spriteTree'),
    fetchShowdownMod: async () => load<ShowdownMod>('showdown'),
    fetchZaTextport: async () => load<ZaTextportData>('zatextport'),
    fetchPkhex: async () => load<PkhexData>('pkhex'),
    fetchPkhexWild: async () => load<PkhexWildData>('pkhexwild'),
    fetchXdCode: async () => load<XdCodeData>('xdcode'),
    fetchPret: async () => load<PretData>('pret'),
    fetchAlmars: async () => load<AlmarsData>('almars'),
    fetchSerebii: async () => load<SerebiiData>('serebii'),
    fetchBulbapedia: async () => load<BulbapediaData>('bulbapedia'),
  };
}
