import { readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { ADAPTERS, ADAPTER_KEYS, type Fakes } from './adapters';
import { createGraphqlClient, type PagedQuery } from './graphql';
import type { Step } from './runner';
import { STEPS } from './steps';
import { PAGED_QUERIES, POKEAPI_META_URL, type PokeapiMeta } from './sources';

const FIXTURE_DIR = join(import.meta.dirname, '../../tests/fixtures/pipeline');

const load = <T>(name: string): T =>
  JSON.parse(gunzipSync(readFileSync(join(FIXTURE_DIR, `${name}.json.gz`))).toString('utf-8')) as T;

type Row = { id: number };

/** The fetch date of every faked source. */
const FIXTURE_FETCHED_AT = '2026-01-01T00:00:00.000Z';

/**
 * The fixtures keep every 40th move's learnset rows (`scripts/trim-fixtures.ts`), so most present formes have no row in a group, and
 * presence check 22 and the checks that compare the extra learn rows with a learnset cannot hold on them. Their unit tests
 * (`tests/presence/checks.test.ts`, `tests/build/extraLearnsets.test.ts`) cover them; a fixture build drops their findings.
 */
const TRIMMED_CHECKS: Readonly<Record<string, [output: string, check: string]>> = {
  presence: ['presenceFindings', 'presence:22-no-learnset-row'],
  learnsets: ['learnsetFindings', 'learnset-extra-rows'],
};

export const FIXTURE_STEPS: readonly Step[] = STEPS.map(step => {
  const trimmed = TRIMMED_CHECKS[step.name];
  if (!trimmed) return step;
  const [output, check] = trimmed;
  return {
    ...step,
    async run(bag) {
      const out = await step.run(bag);
      return { ...out, [output]: (out[output] as { check: string }[]).filter(f => f.check !== check) };
    },
  };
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
    fakes: Object.fromEntries(ADAPTER_KEYS.map(key => [key, async () => ({ value: load(ADAPTERS[key].fixture), fetchedAt: FIXTURE_FETCHED_AT })])) as Fakes,
  };
}
