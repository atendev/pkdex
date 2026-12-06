import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach } from 'bun:test';

const dirs: string[] = [];

export async function tempDir(prefix = 'pkdex-test-'): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

/** Registers cleanup of every `tempDir` after each test. Call once at the top of a test file. */
export function cleanupTempDirs(): void {
  afterEach(async () => {
    for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
  });
}

export interface GqlCall {
  query: string;
  variables?: { limit: number; offset: number };
}

/**
 * A fake PokeAPI GraphQL endpoint for a table of rows. Answers `_aggregate` queries and pages, and can
 * cap a page the way the real server silently does.
 */
export function fakeGraphql(rows: { id: number }[], opts: { count?: number; cap?: number } = {}) {
  const calls: GqlCall[] = [];
  const cap = opts.cap ?? Infinity;
  const fetchImpl = (async (_url: string, init: { body: string }) => {
    const body = JSON.parse(init.body) as GqlCall;
    calls.push(body);
    let data: unknown;
    if (body.query.includes('_aggregate')) {
      data = { agg: { aggregate: { count: opts.count ?? rows.length } } };
    } else {
      const { limit, offset } = body.variables!;
      data = { rows: rows.slice(offset, offset + Math.min(limit, cap)) };
    }
    return new Response(JSON.stringify({ data }), { status: 200 });
  }) as unknown as typeof fetch;
  return { fetch: fetchImpl, calls };
}

export const range = (n: number): { id: number }[] => Array.from({ length: n }, (_, i) => ({ id: i + 1 }));
