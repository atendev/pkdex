import { describe, expect, test } from 'bun:test';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { marker } from '../../scripts/history/markers';
import { loadRecordTypes } from '../../scripts/checks/history';
import { applyManualFill, historyOutputs, loadManualFill, type ManualFillEntry } from '../../scripts/pipeline/manualFill';

const records = loadRecordTypes();
/** Fills as the build does once every kind ships history. */
const apply = (data: Map<string, unknown>, entries: ManualFillEntry[]) =>
  applyManualFill(data, entries, records, new Set(['species', 'formes', 'moves', 'abilities', 'items', 'types']));

const noSource = marker('no-source');
const entry = (key: string, value: unknown): ManualFillEntry => ({ key, value: value as ManualFillEntry['value'], source: 'Cartridge read', added: '2026-12-06' });

/** A forme present in ruby-sapphire, legends-za and scarlet-violet, with one overlay, plus a type and an item. */
const build = () => new Map<string, unknown>([
  ['versionGroups', [
    { id: 'ruby-sapphire', generation: 3 }, { id: 'scarlet-violet', generation: 9 }, { id: 'legends-za', generation: 9 },
  ]],
  ['presence', {
    'ruby-sapphire': { formes: { present: ['a'], unknown: [] } },
    'scarlet-violet': { formes: { present: ['a'], unknown: [] } },
    'legends-za': { formes: { present: [], unknown: ['a'] } },
  }],
  ['formes', {
    a: {
      id: 'a', species: 'a', name: 'A', sourceIds: {}, kind: 'default', types: ['normal'], availability: 'standard',
      abilities: { 0: 'x' }, weight: noSource, evYield: noSource,
      baseStats: { hp: 1, atk: 2, def: 3, spa: 4, spd: 5, spe: 6 },
      history: { 'legends-za': { baseStats: { hp: 1, atk: noSource, def: 3, spa: 4, spd: 5, spe: 6 } } },
    },
  }],
  ['formesIndex', []],
  ['types', {
    dark: { id: 'dark', introducedIn: 2, damageTaken: { dark: 0.5 } },
    ghost: { id: 'ghost', introducedIn: 1, damageTaken: { dark: 2 }, history: { 'ruby-sapphire': { damageTaken: { dark: noSource } } } },
  }],
  ['items', [{ id: 'hopo-berry', name: noSource, introducedIn: noSource }]],
]);

const forme = (data: Map<string, unknown>) => (data.get('formes') as any).a;

describe('applyManualFill', () => {
  test('no entries leaves every output as it was', () => {
    const data = build();
    const before = [...data.values()];
    expect(apply(data,[])).toEqual([]);
    [...data.values()].forEach((v, i) => expect(v).toBe(before[i]));
  });

  test('a top-level fill replaces the marker and rebuilds the forme index', () => {
    const data = build();
    expect(apply(data,[entry('forme:a:weight', 12.5), entry('item:hopo-berry:name', 'Hopo Berry')])).toEqual([]);
    expect(forme(data).weight).toBe(12.5);
    // An item's name has history, so only the snapshot takes the fill and the other groups keep the marker.
    expect((data.get('items') as any)[0]).toMatchObject({ id: 'hopo-berry', name: 'Hopo Berry', introducedIn: noSource });
    expect((data.get('formesIndex') as any[]).map(f => f.id)).toEqual(['a']);
  });

  test('a top-level fill of a history field leaves every other present group reading the marker', () => {
    const data = build();
    expect(apply(data,[entry('forme:a:evYield', { atk: 1 })])).toEqual([]);
    const a = forme(data);
    expect(a.evYield).toEqual({ atk: 1 });
    expect(Object.keys(a.history)).toEqual(['ruby-sapphire', 'legends-za']);
    expect(a.history['ruby-sapphire']).toEqual({ evYield: noSource });
    expect(Object.keys(a.history['legends-za'])).toEqual(['baseStats', 'evYield']);
  });

  test('a group fill equal to the filled top level leaves no overlay field', () => {
    const data = build();
    expect(apply(data,[entry('forme:a:evYield', { atk: 1 }), entry('forme:a:evYield:ruby-sapphire', { atk: 1 })])).toEqual([]);
    expect(Object.keys(forme(data).history)).toEqual(['legends-za']);
  });

  test('an applied group fill lists the field in that group\'s granularity, and a top-level fill lists nothing', () => {
    const data = build();
    expect(apply(data, [entry('forme:a:weight', 12.5), entry('forme:a:evYield:ruby-sapphire', { atk: 1 }), entry('forme:a:baseStats.atk:legends-za', 2)])).toEqual([]);
    const groups = data.get('versionGroups') as { id: string; granularity?: object }[];
    expect(Object.fromEntries(groups.map(g => [g.id, g.granularity]))).toEqual({
      'ruby-sapphire': { 'forme.evYield': 'version-group' },
      'scarlet-violet': undefined,
      'legends-za': { 'forme.baseStats': 'version-group' },
    });
  });

  test('a group fill that cannot apply lists nothing', () => {
    const data = build();
    expect(apply(data, [entry('forme:a:baseStats.hp:legends-za', 2)])).not.toEqual([]);
    expect((data.get('versionGroups') as { granularity?: object }[]).some(g => g.granularity)).toBe(false);
  });

  test('a group fill reaches a value the group reads through the top level', () => {
    const data = build();
    expect(apply(data,[entry('forme:a:evYield:ruby-sapphire', { atk: 1 })])).toEqual([]);
    const a = forme(data);
    expect(a.evYield).toEqual(noSource);
    expect(a.history['ruby-sapphire']).toEqual({ evYield: { atk: 1 } });
  });

  test('a nested group fill that restores the snapshot value empties the overlay and the history', () => {
    const data = build();
    expect(apply(data,[entry('forme:a:baseStats.atk:legends-za', 2)])).toEqual([]);
    expect(forme(data).history).toBeUndefined();
  });

  describe('a group with no roster of the kind', () => {
    const didNotExist = marker('did-not-exist');
    const gift = { power: 60, type: 'fire' };
    /** Colosseum and Let's Go list no item roster, and Colosseum lists no forme roster. */
    const unlisted = () => {
      const data = build();
      data.set('versionGroups', [
        { id: 'ruby-sapphire', generation: 3 }, { id: 'colosseum', generation: 3 },
        { id: 'lets-go-pikachu-lets-go-eevee', generation: 7 }, { id: 'scarlet-violet', generation: 9 },
      ]);
      data.set('items', [
        { id: 'cheri-berry', introducedIn: 3, naturalGift: didNotExist },
        { id: 'late-berry', introducedIn: 4, naturalGift: didNotExist },
      ]);
      data.set('species', [{ id: 'a', introducedIn: 3, formes: ['a'], eggGroups: noSource }, { id: 'b', introducedIn: 7, formes: ['b'], eggGroups: noSource }]);
      delete forme(data).history;
      forme(data).introducedIn = 3;
      return data;
    };
    const item = (data: Map<string, unknown>, id: string) => (data.get('items') as any[]).find(i => i.id === id);
    const species = (data: Map<string, unknown>, id: string) => (data.get('species') as any[]).find(s => s.id === id);

    test('keeps reading the marker after a top-level item fill', () => {
      const data = unlisted();
      expect(apply(data, [entry('item:cheri-berry:naturalGift', gift)])).toEqual([]);
      expect(item(data, 'cheri-berry').naturalGift).toEqual(gift);
      expect(item(data, 'cheri-berry').history).toEqual({
        'ruby-sapphire': { naturalGift: didNotExist },
        colosseum: { naturalGift: didNotExist },
        'lets-go-pikachu-lets-go-eevee': { naturalGift: didNotExist },
      });
    });

    test('gains no overlay before the record was introduced', () => {
      const data = unlisted();
      expect(apply(data, [entry('item:late-berry:naturalGift', gift)])).toEqual([]);
      expect(Object.keys(item(data, 'late-berry').history)).toEqual(['lets-go-pikachu-lets-go-eevee']);
    });

    test('takes its own group fill', () => {
      const data = unlisted();
      expect(apply(data, [entry('item:cheri-berry:naturalGift:colosseum', gift)])).toEqual([]);
      expect(item(data, 'cheri-berry').naturalGift).toEqual(didNotExist);
      expect(item(data, 'cheri-berry').history).toEqual({ colosseum: { naturalGift: gift } });
    });

    test('follows the same rule for formes and species', () => {
      const data = unlisted();
      expect(apply(data, [entry('forme:a:evYield', { atk: 1 }), entry('species:a:eggGroups', ['monster']), entry('species:b:eggGroups', ['monster'])])).toEqual([]);
      expect(forme(data).history.colosseum).toEqual({ evYield: noSource });
      expect(species(data, 'a').history.colosseum).toEqual({ eggGroups: noSource });
      expect(species(data, 'b').history?.colosseum).toBeUndefined();
    });

    test('a forme introduced after the group does not place its species', () => {
      const data = unlisted();
      forme(data).introducedIn = 5;
      expect(apply(data, [entry('species:a:eggGroups', ['monster'])])).toEqual([]);
      expect(species(data, 'a').history['ruby-sapphire']).toBeUndefined();
    });
  });

  test('a type chart key is filled by its dotted path', () => {
    const data = build();
    expect(apply(data,[entry('type:ghost:damageTaken.dark:ruby-sapphire', 1)])).toEqual([]);
    expect((data.get('types') as any).ghost.history).toEqual({ 'ruby-sapphire': { damageTaken: { dark: 1 } } });
  });

  test('an output with no per-group values takes the top-level key only, and gains no history', () => {
    const plain = () => {
      const data = build();
      delete forme(data).history;
      return data;
    };
    const data = plain();
    expect(applyManualFill(data, [entry('forme:a:evYield', { atk: 1 })], records, new Set())).toEqual([]);
    expect(forme(data).evYield).toEqual({ atk: 1 });
    expect(forme(data).history).toBeUndefined();
    const findings = applyManualFill(plain(), [entry('forme:a:evYield:ruby-sapphire', { atk: 1 })], records, new Set());
    expect(findings.map(f => f.message)).toEqual([expect.stringContaining('no per-group forme values yet')]);
  });

  test('the outputs with per-group values are those whose schema accepts history', () => {
    expect(historyOutputs().has('types')).toBe(true);
    expect(historyOutputs().has('pokedexes')).toBe(false);
  });

  test('a rejected entry leaves its whole record unchanged', () => {
    const data = build();
    expect(apply(data, [entry('forme:a:weight', 12.5), entry('forme:a:evYield', 'x')])).toHaveLength(1);
    expect(forme(data)).toEqual((build().get('formes') as any).a);
  });

  const rejected: [string, unknown, RegExp][] = [
    ['forme:a:weight', 'heavy', /does not match/],
    ['forme:a:weight', null, /does not match/],
    ['forme:a:weight', noSource, /does not match/],
    ['forme:a:evYield', { attack: 1 }, /does not match/],
    ['forme:a:height', 1, /holds no marker/],
    ['forme:a:name', 'B', /holds no marker/],
    ['forme:b:weight', 1, /holds no marker/],
    ['forme:a:baseStats.atk', 2, /holds no marker/],
    ['forme:a:evYield:scarlet-violet', { atk: 1 }, /top-level key/],
    ['forme:a:name:ruby-sapphire', 'B', /not a history field/],
    ['forme:a:evYield:nowhere', { atk: 1 }, /not a version group/],
    ['type:dark:damageTaken.dark:ruby-sapphire', 1, /holds no marker/],
    ['forme:a:nope', 1, /no field/],
    ['berry:a:weight', 1, /kind/],
    ['forme:a', 1, /key must read/],
    ['type:ghost:history.ruby-sapphire.damageTaken.dark', 1, /history is not a field/],
  ];
  for (const [key, value, message] of rejected) {
    test(`fails ${key} = ${JSON.stringify(value)}`, () => {
      const data = build();
      const findings = apply(data, [entry(key, value)]);
      expect(findings).toHaveLength(1);
      expect(findings[0]).toMatchObject({ severity: 'error', check: 'manual-fill' });
      expect(findings[0]!.message).toContain(key);
      expect(findings[0]!.message).toMatch(message);
      expect(data.get('formes')).toEqual(build().get('formes'));
    });
  }
});

describe('loadManualFill', () => {
  const load = async (text: string | null) => {
    const file = join(await mkdtemp(join(tmpdir(), 'fill-')), 'manual-fill.json');
    if (text !== null) await writeFile(file, text);
    return loadManualFill(file);
  };

  test('the committed file is valid', async () => {
    expect(await loadManualFill(join(import.meta.dir, '../../tables/manual-fill.json'))).toMatchObject({ errors: [] });
  });

  test('a missing file holds no entries', async () => {
    expect(await load(null)).toEqual({ entries: [], errors: [] });
  });

  test('a bad entry, a duplicate key and bad JSON are errors', async () => {
    const good = entry('forme:a:weight', 1);
    for (const bad of [{ ...good, source: ' ' }, { ...good, added: '2026-13-40' }, { ...good, note: 'x' }, { key: good.key, source: 's', added: good.added }]) {
      expect((await load(JSON.stringify({ entries: [bad] }))).errors.length).toBeGreaterThan(0);
    }
    expect((await load(JSON.stringify({ entries: [good, good] }))).errors.join()).toMatch(/duplicate key/);
    expect((await load('{')).errors.join()).toMatch(/invalid JSON/);
  });
});
