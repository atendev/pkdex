import { describe, expect, test } from 'bun:test';
import { checkShrink, entityCount, SHRINK_CHECK, validate, type GateInput } from '../../scripts/checks/gate';
import { checkSchemas } from '../../scripts/checks/schema';
import { ExceptionSet } from '../../scripts/pipeline/exceptions';
import type { BuildManifest } from '../../scripts/pipeline/manifest';
import type { Finding } from '../../scripts/pipeline/report';
import type { FetchedSources } from '../../scripts/pipeline/sources';
import { clean } from '../ids/cleanDataset';

const byId = (rows: readonly { id: string }[]) => Object.fromEntries(rows.map(r => [r.id, r]));
const checks = (findings: readonly Finding[], severity: Finding['severity'] = 'error') =>
  [...new Set(findings.filter(f => f.severity === severity).map(f => f.check))].sort();
const only = (findings: readonly Finding[], check: string) => findings.filter(f => f.check === check);

/** The integrity dataset in the gate's in-memory shape, one record per table. */
function world(): Map<string, unknown> {
  const d = clean();
  return new Map<string, unknown>([
    ['species', byId(d.species)], ['formes', byId(d.formes)], ['moves', byId(d.moves)], ['abilities', byId(d.abilities)],
    ['items', byId(d.items)], ['types', byId(d.types)], ['natures', {}], ['evolutions', byId(d.chains)],
    ['pokedexes', byId(d.pokedexes)], ['locations', byId(d.locations)], ['locationAreas', byId(d.locationAreas)], ['games', byId(d.games)],
    ['learnsets', { burmy: { versionGroups: { 'diamond-pearl': { 'level-up': [['tackle', 1, null]] } } } }],
    ['rawGames', [{ versiongroup: { name: 'diamond-pearl' } }]],
    ['machines', {}],
    ['formResolution', { default: {}, nonDefault: {} }],
  ]);
}

const fetchedOf = (rows: number, count: number): FetchedSources =>
  ({ paged: { moves: { rows: Array.from({ length: rows }, (_, i) => ({ id: i + 1 })), count } } }) as unknown as FetchedSources;

const input = (over: Partial<GateInput> = {}): GateInput => ({
  data: new Map<string, unknown>([['things', { a: { id: 'a' } }]]),
  outputFiles: { things: 'things.json' },
  fetched: fetchedOf(2, 2),
  exceptions: [],
  schemas: {},
  ...over,
});

const manifest = (entities: Record<string, number>): BuildManifest => ({ sourceManifest: { path: 'source-manifest.json', sha256: '' }, entities, files: {} });
const acceptance = (...keys: string[]) =>
  new ExceptionSet(SHRINK_CHECK, keys.map(key => ({ key, reason: 'test', added: '2026-12-02' })));

describe('gate: the clean case', () => {
  test('a consistent input has no errors', () => {
    expect(validate(input()).findings).toEqual([]);
  });

  test('entityCount counts array items and object keys', () => {
    expect(entityCount([1, 2, 3])).toBe(3);
    expect(entityCount({ a: 1, b: 2 })).toBe(2);
  });
});

describe('gate: outputs', () => {
  test('an output a step did not produce fails the outputs check', () => {
    const f = validate(input({ data: new Map() })).findings;
    expect(checks(f)).toEqual(['outputs']);
    expect(f[0]!.message).toContain('was not produced');
  });

  test('an empty output fails unless it is allowed to be empty', () => {
    const data = new Map<string, unknown>([['things', {}]]);
    expect(checks(validate(input({ data })).findings)).toEqual(['outputs']);
    expect(validate(input({ data, emptyAllowed: new Set(['things']) })).findings).toEqual([]);
  });
});

describe('gate: schema', () => {
  test('a record that breaks its schema fails schema:<output>, names the record, and the output is not parsed', async () => {
    const { ENTITY_SCHEMAS } = await import('../../scripts/schema/index.ts');
    const data = new Map<string, unknown>([['natures', { adamant: { id: 'adamant' } }]]);
    const r = checkSchemas(data, { natures: { schema: ENTITY_SCHEMAS.nature, mode: 'record' } });
    expect(checks(r.findings)).toEqual(['schema:natures']);
    expect(r.findings[0]!.message).toContain('adamant');
    expect(r.parsed.has('natures')).toBe(false);
  });

  test('the gate runs the schema check with the bound schemas', async () => {
    const { OUTPUT_SCHEMAS } = await import('../../scripts/checks/schema');
    const data = new Map<string, unknown>([['moves', { tackle: { id: 'tackle' } }]]);
    const f = validate(input({ data, outputFiles: { moves: 'moves.json' }, schemas: OUTPUT_SCHEMAS })).findings;
    expect(checks(f)).toContain('schema:moves');
  });
});

describe('gate: referential integrity', () => {
  test('a consistent world has no integrity findings', () => {
    expect(only(validate(input({ data: world(), outputFiles: {} })).findings, 'integrity')).toEqual([]);
  });

  test('a dangling reference fails the integrity check and names the record', () => {
    const data = world();
    (data.get('moves') as Record<string, { type: string }>).tackle!.type = 'nope-type';
    const f = only(validate(input({ data, outputFiles: {} })).findings, 'integrity');
    expect(f.map(x => x.message)).toEqual(['move tackle: type nope-type does not exist']);
  });

  test('a learnset reference is decoded and checked', () => {
    const data = world();
    data.set('learnsets', { burmy: { versionGroups: { 'diamond-pearl': { 'level-up': [['nope-move', 1, null]] } } } });
    const f = only(validate(input({ data, outputFiles: {} })).findings, 'integrity');
    expect(f.map(x => x.message)).toEqual(['learnset burmy: move nope-move does not exist']);
  });
});

describe('gate: source completeness', () => {
  test('a source with no rows fails the sources check', () => {
    const f = validate(input({ fetched: fetchedOf(0, 0) })).findings;
    expect(checks(f)).toEqual(['sources']);
    expect(f[0]!.message).toContain('returned no rows');
  });

  test('a source whose rows differ from its aggregate count fails the sources check', () => {
    const f = validate(input({ fetched: fetchedOf(2, 3) })).findings;
    expect(checks(f)).toEqual(['sources']);
    expect(f[0]!.message).toContain('2 rows, but its aggregate count is 3');
  });
});

describe('gate: shrink', () => {
  const run = (entities: Record<string, number>, over: Partial<GateInput> = {}) =>
    validate(input({ previous: manifest({ species: 10 }), entities, ...over })).findings;

  test('growth and equal counts pass', () => {
    expect(run({ species: 10 })).toEqual([]);
    expect(run({ species: 12 })).toEqual([]);
  });

  test('a dropped record count fails the shrink check', () => {
    const f = run({ species: 5 });
    expect(checks(f)).toEqual(['shrink']);
    expect(f[0]!.message).toContain('species:-5');
  });

  test('an entity missing from the new build counts as shrinking to zero', () => {
    expect(only(run({}), 'shrink')[0]!.message).toContain('species:-10');
  });

  test('--allow-shrink waives the check', () => {
    expect(run({ species: 5 }, { allowShrink: true })).toEqual([]);
  });

  test('an acceptance entry covers exactly its delta', () => {
    expect(run({ species: 5 }, { exceptions: [acceptance('species:-5')] })).toEqual([]);
    expect(checks(run({ species: 4 }, { exceptions: [acceptance('species:-5')] }))).toEqual(['shrink']);
  });

  test('no previous manifest skips the check', () => {
    expect(validate(input({ previous: null, entities: { species: 1 } })).findings).toEqual([]);
  });

  test('checkShrink reports every shrunk entity, sorted', () => {
    const f = checkShrink(manifest({ moves: 4, species: 10 }), { moves: 1, species: 2 }, false, undefined);
    expect(f.map(x => x.message.split(' ')[0])).toEqual(['moves', 'species']);
  });
});

describe('gate: exceptions files', () => {
  test('a malformed exceptions file is an error finding', () => {
    const set = new ExceptionSet('tags', [], ['exceptions/tags.json: expected an object with an "entries" array']);
    expect(checks(validate(input({ exceptions: [set] })).findings)).toEqual(['exceptions:tags']);
  });
});
