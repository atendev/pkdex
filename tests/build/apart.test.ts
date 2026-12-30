import { describe, expect, test } from 'bun:test';
import { buildCap } from '../../scripts/build/cap';
import { buildSpecial } from '../../scripts/build/special';
import { checkApart } from '../../scripts/checks/apart';
import { loadCrosswalk } from '../../scripts/ids/crosswalk';
import { buildLayout } from '../../scripts/pipeline/layout';
import { createClient } from '../../src/client';
import groups from '../../tables/special-version-groups.json';

const crosswalk = await loadCrosswalk(new URL('../../crosswalk/crosswalk.json', import.meta.url).pathname);
const cap = await buildCap(crosswalk);
const special = await buildSpecial(crosswalk, groups);
const bags: Record<string, unknown> = { cap, special, formesIndex: [] };
const layout = buildLayout({
  get: name => bags[name],
  meta: { schemaVersion: 2, dataVersion: '0', generatedAt: '2026-01-01T00:00:00Z', sources: { pkmn: {}, pokeapi: '' }, trust: {} },
  notices: { notice: '', licenseData: '' },
});
const files = new Map(layout.files.map(f => [f.path, f.content]));
const dex = createClient(() => ({ read: async path => files.get(path) }));
const ordinary = { species: {}, formes: {}, moves: {}, abilities: {}, items: {}, files: new Map<string, string>() };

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

  test('no ID may equal an ordinary one of its type', () => {
    const findings = checkApart({ ...ordinary, cap, special, species: { syclant: {} }, moves: { rebound: {} } });
    expect(findings.map(f => f.message)).toEqual(['"syclant" is in both species']);
  });

  test('no ordinary file may name a CAP or special ID', () => {
    const findings = checkApart({
      ...ordinary, cap, special,
      moves: { rebound: {} },
      formes: { pidgey: { abilities: { '0': 'rebound' } } },
      files: new Map([['learnsets/pidgey.json', '{"move":"paleo-wave"}']]),
    });
    expect(findings.map(f => f.check)).toEqual(['apart-reference', 'apart-reference']);
  });
});
