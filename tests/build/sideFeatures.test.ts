import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildSideFeatures, pelagoVisitors } from '../../scripts/build/sideFeatures';
import { Bulbapedia } from '../../scripts/history/bulbapedia';
import type { PelagoChecks } from '../../scripts/history/pelagoChecksSource';

const fixture = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(`tests/fixtures/pipeline/${name}.json.gz`)).toString('utf-8')) as T;
const pages = new Bulbapedia(fixture('bulbapedia')).sideFeatures();
const checks = fixture<PelagoChecks>('pelagoChecks');
const anyId: ReadonlySet<string> = { has: () => true } as unknown as ReadonlySet<string>;
const build = (second: PelagoChecks) => buildSideFeatures({ ...pages, checks: second, items: anyId, formes: anyId });

describe('Isle Abeens visitors', () => {
  const areas = pelagoVisitors(pages.pelago.visitors);
  const rows = Object.values(areas).flat();

  test('make 300 rows with the page\'s two-decimal rates', () => {
    expect(rows).toHaveLength(300);
    expect(areas['poke-pelago-poni-island-reached']!.find(r => r.version === 'sun' && r.forme === 'skarmory')).toEqual(
      { version: 'sun', forme: 'skarmory', method: 'gift', conditions: [], minLevel: 37, maxLevel: 43, rate: 7.89 });
  });

  test('give a version exclusive of a shared column to one game', () => {
    const shared = areas['poke-pelago-ulaula-island-reached']!;
    expect(shared.filter(r => r.forme === 'rufflet').map(r => r.version)).toEqual(['sun']);
    expect(shared.filter(r => r.forme === 'vullaby').map(r => r.version)).toEqual(['moon']);
  });

  test('fail on a column that does not add to 100', () => {
    const [first, ...rest] = pages.pelago.visitors;
    expect(() => pelagoVisitors([{ ...first!, rates: first!.rates.map(rate => (rate === null ? null : rate + 1)) }, ...rest])).toThrow('add up to');
  });
});

test('an affection line with an unknown placeholder fails', () => {
  const affectionLines = [{ event: 'waiting', minLevel: 0, text: '<Item> waits.' }];
  expect(() => buildSideFeatures({ ...pages, affectionLines, checks, items: anyId, formes: anyId })).toThrow('unknown placeholder');
});

describe('the second source', () => {
  test('a line it does not have is left out and listed', () => {
    const { sideFeatures, findings } = build({ ...checks, paths: [], statements: [] });
    const avue = sideFeatures['poke-pelago'].islands.find(i => i.id === 'isle-avue')!;
    const aphun = sideFeatures['poke-pelago'].islands.find(i => i.id === 'isle-aphun')!;
    expect(avue.messages).toEqual([]);
    expect(sideFeatures['affection-messages'].messages).toEqual([]);
    expect(aphun.paths!.filter(p => p.text !== undefined)).toEqual([]);
    expect(findings).toHaveLength(pages.pelago.statements.length + aphun.paths!.length + findings.filter(f => f.message.includes('affection line')).length);
    expect(findings.every(f => f.message.startsWith('left out: '))).toBe(true);
  });

  test('the committed pages ship the Isle Avue lines and three path texts, and no affection line', () => {
    const { sideFeatures } = build(checks);
    const islands = sideFeatures['poke-pelago'].islands;
    expect(islands.find(i => i.id === 'isle-avue')!.messages).toHaveLength(5);
    expect(islands.find(i => i.id === 'isle-aphun')!.paths!.filter(p => p.text === undefined).map(p => p.id)).toEqual(['interesting-item']);
    expect(sideFeatures['affection-messages'].messages).toEqual([]);
  });
});

test('Mohn\'s lines do not ship: only the Isle Avue table is read as text from the Poké Pelago page', () => {
  expect(Object.keys(pages.pelago).sort()).toEqual(['paths', 'statements', 'visitors']);
  expect(JSON.stringify(build(checks).sideFeatures)).not.toContain('Mohn');
});

test('the Interesting-Item path holds 39 items', () => {
  const paths = build(checks).sideFeatures['poke-pelago'].islands.find(i => i.id === 'isle-aphun')!.paths!;
  const items = paths.find(p => p.id === 'interesting-item')!.items;
  expect(items).toHaveLength(39);
  const third = items.filter(i => i.phase === 3);
  expect(third).toHaveLength(18);
  expect(third.filter(i => i.versionGroups)).toHaveLength(10);
  expect(third.find(i => i.item === 'comet-shard')).toEqual({ item: 'comet-shard', rarity: 'rare', phase: 3 });
});
