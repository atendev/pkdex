import { describe, expect, test } from 'bun:test';
import { buildCap } from '../../scripts/build/cap';
import { buildSpecial } from '../../scripts/build/special';
import { checkApart } from '../../scripts/checks/apart';
import { loadCrosswalk } from '../../scripts/ids/crosswalk';
import { collectIds, pathPattern } from '../../scripts/release/diff';
import { buildLayout } from '../../scripts/pipeline/layout';
import { createClient } from '../../src/client';
import groups from '../../tables/special-version-groups.json';

const crosswalk = await loadCrosswalk(new URL('../../crosswalk/crosswalk.json', import.meta.url).pathname);
const cap = await buildCap(crosswalk);
const special = await buildSpecial(crosswalk, groups);
const layoutOf = (bags: Record<string, unknown>) => buildLayout({
  get: name => bags[name],
  meta: { schemaVersion: 2, dataVersion: '0', generatedAt: '2026-01-01T00:00:00Z', sources: { pkmn: {}, pokeapi: '' }, trust: {} },
  notices: { notice: '', licenseData: '' },
});
const pidgey = { id: 'pidgey', name: 'Pidgey', species: 'pidgey', formes: ['pidgey'] };
const layout = layoutOf({
  cap, special, formesIndex: [],
  species: { pidgey }, formes: { pidgey },
  versionGroups: { 'ultra-sun-ultra-moon': { id: 'ultra-sun-ultra-moon', name: 'USUM' }, 'scarlet-violet': { id: 'scarlet-violet', name: 'SV' } },
});
const files = new Map(layout.files.map(f => [f.path, f.content]));
const dex = createClient(() => ({ read: async path => files.get(path) }));
const ordinary = { species: {}, formes: {}, moves: {}, abilities: {}, items: {}, conquestAbilities: {}, files: new Map<string, string>() };

describe('CAP and special entries', () => {
  test('counts', () => {
    expect(Object.keys(cap.species)).toHaveLength(80);
    expect(Object.keys(cap.formes)).toHaveLength(83);
    expect([cap.moves, cap.abilities, cap.items].map(r => Object.keys(r).length)).toEqual([3, 3, 2]);
    expect(Object.keys(cap.learnsets)).toHaveLength(80);
    expect(Object.keys(special)).toHaveLength(18);
    const events = [...Object.values(cap.formes), ...Object.values(special)].flatMap(r => r.events ?? []);
    expect(events).toHaveLength(46);
  });

  test('are reached only through their own lookups', async () => {
    expect(await dex.species.get('pidgey')).toBeDefined();
    expect(await dex.species.get('syclant')).toBeUndefined();
    expect(await dex.cap.species.get('syclant')).toMatchObject({ id: 'syclant', formes: ['syclant'] });
    expect(await dex.cap.formes.get('crucibelle-mega')).toMatchObject({ kind: 'mega', revertsTo: ['crucibelle'], trigger: { items: ['crucibellite'] } });
    expect(await dex.cap.formes.species('crucibelle-mega')).toBe('crucibelle');
    expect(await dex.cap.moves.get('paleo-wave')).toBeDefined();
    expect(await dex.cap.items.get('vile-vial')).toBeDefined();
    expect((await dex.cap.learnsets.get('syclant'))?.forme).toBe('syclant');
    expect(cap.learnsets.syclant!.versionGroups['scarlet-violet']?.['level-up']?.length).toBeGreaterThan(0);
    expect((await dex.cap.evolution.chain('kitsunoh'))?.species).toEqual(['kitsunoh', 'nohface']);
    expect(await dex.special.get('missingno')).toMatchObject({ kind: 'glitch', types: ['bird', 'normal'] });
    expect((await dex.special.list({ kind: 'pokestar' }))).toHaveLength(17);
  });

  test('a CAP learnset can be read for an older version group', async () => {
    expect((await dex.cap.learnsets.get('syclant'))?.versionGroup).toBe('scarlet-violet');
    const older = await dex.cap.learnsets.get('syclant', { versionGroup: 'ultra-sun-ultra-moon' });
    expect(older?.versionGroup).toBe('ultra-sun-ultra-moon');
    expect(older?.records.length).toBeGreaterThan(0);
    expect(dex.cap.learnsets.get('syclant', { versionGroup: 'nope' as never })).rejects.toThrow('unknown version group');
    expect(dex.learnsets.get('pidgey' as never, { versionGroup: 'scarlet-violet' } as never)).rejects.toThrow('unknown option');
    expect('appearance' in dex.cap.formes).toBe(false);
  });

  test('a release lists CAP formes by ID', () => {
    const ids = collectIds([...files.keys()].filter(p => p.startsWith('cap/')), path => JSON.parse(files.get(path)!));
    expect(ids.cap).toContain('formes/crucibelle-mega');
    expect(pathPattern('cap/indexes/forme-species.json')).toBe('cap/indexes/forme-species.json');
  });

  test('the layout fails on an ordinary ID that CAP takes', () => {
    const { findings } = layoutOf({ cap, special, formesIndex: [], moves: { 'paleo-wave': { id: 'paleo-wave', name: 'Paleo Wave' } } });
    expect(findings.map(f => f.check)).toContain('apart-collision');
  });

  test('no ID may equal an ordinary one of its type', () => {
    const findings = checkApart({ ...ordinary, cap, special, species: { syclant: {} }, moves: { rebound: {} } });
    expect(findings.map(f => f.message)).toEqual(['"syclant" is in both species']);
  });

  test('a Conquest ability may share a CAP ability ID, which no forme may name', () => {
    const input = { ...ordinary, cap, special, conquestAbilities: { mountaineer: {} } };
    expect(checkApart({ ...input, files: new Map([['conquest/abilities.json', '{"id":"mountaineer"}']]) })).toEqual([]);
    expect(checkApart({ ...input, formes: { pidgey: { abilities: { '0': 'mountaineer' } } } }).map(f => f.check)).toEqual(['apart-reference']);
  });

  test('no ordinary file may name a CAP or special ID', () => {
    const findings = checkApart({
      ...ordinary, cap, special,
      moves: { rebound: {} },
      formes: { pidgey: { abilities: {}, history: { 'red-blue': { abilities: { '0': 'rebound' } } } } },
      files: new Map([['learnsets/pidgey.json', '{"move":"paleo-wave"}']]),
    });
    expect(findings.map(f => f.check)).toEqual(['apart-reference', 'apart-reference']);
  });
});
