import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import type { Finding } from '../pipeline/report';

/** Entities with golden records under `tests/golden/<entity>.json` (spec 12.7). */
export const GOLDEN_ENTITIES = ['species', 'formes', 'types', 'natures', 'formes-index'] as const;

const byId = (rows: unknown): Record<string, unknown> | undefined =>
  Array.isArray(rows) ? Object.fromEntries((rows as { id: string }[]).map(r => [r.id, r])) : undefined;

const builtOf = (entity: (typeof GOLDEN_ENTITIES)[number], data: ReadonlyMap<string, unknown>): Record<string, unknown> | undefined => {
  if (entity === 'formes-index') return byId(data.get('formesIndex'));
  return (entity === 'formes' ? (data.get('formesBase') ?? data.get('formes')) : data.get(entity)) as Record<string, unknown> | undefined;
};

/** An `error` for every golden record the build no longer reproduces exactly, or that is missing from the build. */
export function checkGolden(data: ReadonlyMap<string, unknown>, goldenDir: string): Finding[] {
  const out: Finding[] = [];
  for (const entity of GOLDEN_ENTITIES) {
    const path = join(goldenDir, `${entity}.json`);
    // Golden formes are the core builder's output, before the learnsets step marks borrowing formes with `learnsetFrom`.
    const built = builtOf(entity, data);
    if (!existsSync(path) || built === undefined) continue;
    const golden = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
    for (const [id, record] of Object.entries(golden)) {
      if (built[id] === undefined) out.push({ severity: 'error', check: `golden:${entity}`, message: `golden record "${id}" is missing from the build` });
      else if (!isDeepStrictEqual(built[id], record)) out.push({ severity: 'error', check: `golden:${entity}`, message: `golden record "${id}" differs from the build` });
    }
  }
  return out;
}
