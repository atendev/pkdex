import { describe, expect, test } from 'bun:test';
import { decideBump, type Signals } from '../../scripts/release/bump';
import { lagMismatches, sourceChanges, thirdConsecutiveSkip } from '../../scripts/release/signals';

const quiet = (over: Partial<Signals> = {}): Signals => ({
  schemaVersionChanged: false, fingerprintBreaking: [], fingerprintAdditive: [], removedPaths: [], idRemovals: [], renamesEntriesRemoved: [],
  apiRemoved: [], apiAdded: [], changelogBreakingSchema: false, changelogBreakingApi: false, ...over,
});
const run = (over: Partial<Signals>, extra: Partial<Parameters<typeof decideBump>[0]> = {}) =>
  decideBump({ current: '0.2.0', input: 'auto', scheduled: true, signals: quiet(over), ...extra });

describe('bump in 0.x', () => {
  test('data-only change is a patch', () => expect(run({}).version).toBe('0.2.1'));
  test('additive change is a patch', () => expect(run({ fingerprintAdditive: ['Species.x was added'], apiAdded: ['x'] }).version).toBe('0.2.1'));
  test.each([
    ['schemaVersion', { schemaVersionChanged: true }],
    ['removed path', { removedPaths: ['types.json'] }],
    ['removed ID', { idRemovals: ['species:a'] }],
    ['removed renames entry', { renamesEntriesRemoved: ['items:x'] }],
    ['API removal', { apiRemoved: ['export declare function f(): void;'] }],
    ['Breaking (API) heading', { changelogBreakingApi: true }],
    ['Breaking (schema) heading with schemaVersion up', { changelogBreakingSchema: true, schemaVersionChanged: true }],
    ['breaking fingerprint with schemaVersion up', { fingerprintBreaking: ['x'], schemaVersionChanged: true }],
  ] as [string, Partial<Signals>][])('%s is a minor', (_name, over) => {
    const d = run(over);
    expect(d.errors).toEqual([]);
    expect(d.version).toBe('0.3.0');
  });
  test('a breaking fingerprint without schemaVersion fails', () => {
    const d = run({ fingerprintBreaking: ['Species.id was removed'] });
    expect(d.errors).toHaveLength(1);
    expect(d.version).toBeNull();
  });
  test('Breaking (schema) without schemaVersion fails', () => {
    expect(run({ changelogBreakingSchema: true }).errors).toHaveLength(1);
  });
});

describe('bump from 1.0', () => {
  const at1 = { current: '1.4.2' };
  test('data-only is a patch, additive a minor', () => {
    expect(run({}, at1).version).toBe('1.4.3');
    expect(run({ fingerprintAdditive: ['x'] }, at1).version).toBe('1.5.0');
  });
  test('breaking would be major: auto stops, scheduled or manual', () => {
    const d = run({ removedPaths: ['a'] }, at1);
    expect(d.stop).toContain('scheduled run never publishes');
    expect(d.version).toBeNull();
    expect(run({ removedPaths: ['a'] }, { ...at1, scheduled: false }).stop).toContain('explicit bump input');
  });
  test('an explicit major is accepted', () => {
    expect(run({ removedPaths: ['a'] }, { ...at1, input: 'major', scheduled: false }).version).toBe('2.0.0');
  });
});

describe('manual input and no baseline', () => {
  test('input forces the bump, and warns when it lowers the computed one', () => {
    const d = run({ removedPaths: ['a'] }, { input: 'patch', scheduled: false });
    expect(d.version).toBe('0.2.1');
    expect(d.reasons.join('\n')).toContain('warning');
  });
  test('0.1.11 with bump=minor gives 0.2.0, with auto gives 0.1.12', () => {
    expect(decideBump({ current: '0.1.11', input: 'minor', scheduled: false, signals: null }).version).toBe('0.2.0');
    expect(decideBump({ current: '0.1.11', input: 'auto', scheduled: false, signals: null }).version).toBe('0.1.12');
  });
  test('no baseline skips the comparisons and says so', () => {
    expect(decideBump({ current: '0.1.11', input: 'auto', scheduled: true, signals: null }).reasons[0]).toContain('no baseline');
  });
});

describe('signals', () => {
  const base = { pkmn: { '@pkmn/dex': '1' }, pokeapiHash: 'h', spritesCommit: 's', showdownFiles: { 'data/formats-data.ts': 'a' } };
  test('no change means nothing to build', () => expect(sourceChanges(base, { ...base })).toEqual([]));
  test('each source differing is listed', () => {
    expect(sourceChanges(base, { ...base, pkmn: { '@pkmn/dex': '2' }, pokeapiHash: 'g', spritesCommit: 't' })).toHaveLength(3);
  });
  test('a changed Showdown tier file is reported', () => {
    expect(sourceChanges(base, { ...base, showdownFiles: { 'data/formats-data.ts': 'b' } })).toEqual(['Showdown data/formats-data.ts changed']);
  });
  test('lag is any count mismatch', () => {
    const rest = { pokemon: 1, 'pokemon-species': 2, move: 3, item: 4, 'version-group': 5, 'location-area': 6 };
    const gql = { pokemon: 1, pokemonspecies: 2, move: 3, item: 4, versiongroup: 5, locationarea: 6 };
    expect(lagMismatches(rest, gql)).toEqual([]);
    expect(lagMismatches(rest, { ...gql, move: 2 })).toEqual([{ resource: 'move', rest: 3, graphql: 2 }]);
    expect(lagMismatches(rest, { ...gql, locationarea: undefined as unknown as number })).toHaveLength(1);
  });
  test('the issue opens on the third skip in a row', () => {
    const skip = { conclusion: 'success', lagSkipped: true };
    const ok = { conclusion: 'success', lagSkipped: false };
    expect(thirdConsecutiveSkip([skip, skip])).toBe(true);
    expect(thirdConsecutiveSkip([skip, ok])).toBe(false);
    expect(thirdConsecutiveSkip([skip])).toBe(false);
  });
});
