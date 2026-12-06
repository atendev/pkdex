import { describe, expect, test } from 'bun:test';
import { readFile } from 'node:fs/promises';
import { OUTPUT_SCHEMAS } from '../../scripts/checks/schema';
import { OUTPUT_FILES } from '../../scripts/pipeline/steps';

/** Outputs the layout writes that have no runtime schema yet. A new output must get a schema or join this list on purpose. */
const NO_SCHEMA_YET: ReadonlySet<string> = new Set(['pokemon', 'speciesPokedexes', 'pokedexCoverage', 'formesIndex']);

const layoutReads = async (): Promise<string[]> => {
  const text = await readFile(new URL('../../scripts/pipeline/layout.ts', import.meta.url), 'utf-8');
  return [...text.matchAll(/\bget(?:<[^>]*>)?\('([A-Za-z]+)'\)/g)].map(m => m[1]!);
};

describe('output schemas', () => {
  test('every output the layout writes has an OUTPUT_SCHEMAS entry or a place on the allowlist', async () => {
    const written = new Set([...Object.keys(OUTPUT_FILES), ...(await layoutReads())]);
    const unlisted = [...written].filter(name => !(name in OUTPUT_SCHEMAS) && !NO_SCHEMA_YET.has(name)).sort();
    expect(unlisted).toEqual([]);
  });

  test('the allowlist holds only outputs that still lack a schema', () => {
    expect([...NO_SCHEMA_YET].filter(name => name in OUTPUT_SCHEMAS)).toEqual([]);
  });

  test('presence is bound as a record of rosters', () => {
    expect(OUTPUT_SCHEMAS.presence?.mode).toBe('record');
    expect(OUTPUT_FILES.presence).toBe('presence/');
  });
});
