import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import type { Finding } from '../pipeline/report';

type Records = Record<string, unknown>;
const get = (data: ReadonlyMap<string, unknown>, name: string) => data.get(name) as Records | undefined;
const withoutSprites = (rows: Records | undefined): Records | undefined =>
  rows && Object.fromEntries(Object.entries(rows).map(([id, r]) => [id, Object.fromEntries(Object.entries(r as Records).filter(([k]) => k !== 'sprites' && k !== 'history'))]));
/** Chains key by their base species, the way the golden file does. */
const bySpecies = (rows: Records | undefined): Records | undefined =>
  rows && Object.fromEntries(Object.values(rows).map(r => [(r as { species: string[] }).species[0]!, r]));
const merged = (...parts: (Records | undefined)[]): Records | undefined => (parts.every(p => p !== undefined) ? Object.assign({}, ...parts) : undefined);

/**
 * Golden files under `tests/golden/<entity>.json` (spec 12.7 suite 3), each with the built records it is compared to.
 * The pokedex, learnset and presence golden files are cut from fixtures that are smaller than the real tables, so the unit tests check them and the gate does not.
 */
const GOLDEN_SOURCES: Readonly<Record<string, (data: ReadonlyMap<string, unknown>) => Records | undefined>> = {
  species: data => get(data, 'species'),
  // Golden formes are the core builder's output, before the learnsets step marks borrowing formes with `learnsetFrom`.
  formes: data => get(data, 'formesBase') ?? get(data, 'formes'),
  types: data => get(data, 'types'),
  natures: data => get(data, 'natures'),
  abilities: data => withoutSprites(get(data, 'abilities')),
  moves: data => get(data, 'moves'),
  // Item sprites attach after the items step and the sprite checks cover them. Ability and item history is covered by tests/golden/history-facts.json, so these two golden files leave both out.
  items: data => withoutSprites(get(data, 'items')),
  evolutions: data => bySpecies(get(data, 'evolutions')),
  encounters: data => merged(get(data, 'locations'), get(data, 'locationAreas'), get(data, 'games')),
  'formes-index': data => {
    const rows = data.get('formesIndex');
    return Array.isArray(rows) ? Object.fromEntries((rows as { id: string }[]).map(r => [r.id, r])) : undefined;
  },
};

export const GOLDEN_ENTITIES = Object.keys(GOLDEN_SOURCES);

/** An `error` for every golden record the build no longer reproduces exactly, or that is missing from the build. */
export function checkGolden(data: ReadonlyMap<string, unknown>, goldenDir: string): Finding[] {
  const out: Finding[] = [];
  for (const entity of GOLDEN_ENTITIES) {
    const path = join(goldenDir, `${entity}.json`);
    const built = GOLDEN_SOURCES[entity]!(data);
    if (!existsSync(path) || built === undefined) continue;
    const golden = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
    for (const [id, record] of Object.entries(golden)) {
      if (built[id] === undefined) out.push({ severity: 'error', check: `golden:${entity}`, message: `golden record "${id}" is missing from the build` });
      else if (!isDeepStrictEqual(built[id], record)) out.push({ severity: 'error', check: `golden:${entity}`, message: `golden record "${id}" differs from the build` });
    }
  }
  return out;
}

/**
 * Rewrites the golden records from the build, for the listed IDs only: no record is added or dropped (spec 12.4).
 * Returns the `<entity>:<id>` of every record that changed. A listed ID the build lacks throws.
 */
export function writeGolden(data: ReadonlyMap<string, unknown>, goldenDir: string): string[] {
  const changed: string[] = [];
  for (const entity of GOLDEN_ENTITIES) {
    const path = join(goldenDir, `${entity}.json`);
    const built = GOLDEN_SOURCES[entity]!(data);
    if (!existsSync(path) || built === undefined) continue;
    const golden = JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>;
    for (const id of Object.keys(golden)) {
      if (built[id] === undefined) throw new Error(`golden record "${entity}:${id}" is missing from the build`);
      if (!isDeepStrictEqual(built[id], golden[id])) changed.push(`${entity}:${id}`);
      golden[id] = built[id];
    }
    if (changed.some(c => c.startsWith(`${entity}:`))) writeFileSync(path, `${JSON.stringify(golden, null, 2)}\n`);
  }
  return changed;
}
