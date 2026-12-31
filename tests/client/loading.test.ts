import { expect, test } from 'bun:test';
import { fileURLToPath } from 'node:url';
import { createDex } from '../../src/index.node.ts';
import { fixtureReader } from './fixture.ts';

test('species.get, formes.list and dex.at read only what they always read', async () => {
  const fixture = fixtureReader();
  const reads: string[] = [];
  const every: string[] = [];
  const dex = createDex({ dataSource: { read: path => (reads.push(path), every.push(path), fixture.read(path)) } });
  const readBy = async (call: () => Promise<unknown>) => {
    reads.length = 0;
    await call();
    return [...reads].sort();
  };
  expect(await readBy(() => dex.species.get('pikachu'))).toEqual(['meta.json', 'species/index.json', 'species/pikachu.json']);
  expect(await readBy(() => dex.formes.list())).toEqual(['formes/index.json']);
  expect(await readBy(() => dex.at('scarlet-violet'))).toEqual(['version-groups.json']);
  await dex.moves.get('surf');
  await dex.abilities.get('static');
  await dex.moves.list();
  expect(every.filter(path => path.startsWith('conquest/') || path.startsWith('cooking/') || path.startsWith('eateries/'))).toEqual([]);
  expect(every.filter(path => path.startsWith('competitive/') || path === 'cap/tiers.json' || path.startsWith('cap/random-battles/'))).toEqual([]);
});

test('undergroundLevels is read on the first call, and only a view of Brilliant Diamond and Shining Pearl has rows', async () => {
  const levels = [{ badges: 1, minLevel: 16, maxLevel: 20 }];
  const reader = fixtureReader({ edit: files => {
    files['underground-levels.json'] = levels;
    const groups = files['version-groups.json'] as Record<string, object>;
    groups['brilliant-diamond-shining-pearl'] = { ...groups['scarlet-violet'], id: 'brilliant-diamond-shining-pearl' };
  } });
  const dex = createDex({ dataSource: reader });
  await dex.locations.list();
  expect(await (await dex.at('scarlet-violet')).locations.undergroundLevels()).toEqual([]);
  expect(reader.reads).not.toContain('underground-levels.json');
  expect(await dex.locations.undergroundLevels()).toEqual(levels);
  expect(await (await dex.at('brilliant-diamond-shining-pearl')).locations.undergroundLevels()).toEqual(levels);
});

test('dex.cooking reads one food on its first call, and a view of another game has none', async () => {
  const fixture = fixtureReader();
  const reads: string[] = [];
  const dex = createDex({ dataSource: { read: path => (reads.push(path), fixture.read(path)) } });
  expect((await dex.cooking.get('curries'))?.curries).toHaveLength(1);
  await dex.cooking.get('curries');
  expect(reads.filter(path => path.startsWith('cooking/'))).toEqual(['cooking/curries.json']);
  expect(await (await dex.at('scarlet-violet')).cooking.get('curries')).toBeUndefined();
  expect(await dex.cooking.get('nothing' as never)).toBeUndefined();
});

test('dex.eateries reads one file on its first call, and a view of another game has none', async () => {
  const fixture = fixtureReader();
  const reads: string[] = [];
  const dex = createDex({ dataSource: { read: path => (reads.push(path), fixture.read(path)) } });
  expect((await dex.eateries.get('juice-shoppe'))?.juices).toHaveLength(1);
  await dex.eateries.get('juice-shoppe');
  expect(reads.filter(path => path.startsWith('eateries/'))).toEqual(['eateries/juice-shoppe.json']);
  expect(await (await dex.at('scarlet-violet')).eateries.get('juice-shoppe')).toBeUndefined();
  expect(await dex.eateries.get('nothing' as never)).toBeUndefined();
});

test('a browser bundle that imports pkdex pulls in no data JSON', async () => {
  const json: string[] = [];
  const built = await Bun.build({
    entrypoints: [fileURLToPath(new URL('../../src/index.ts', import.meta.url))],
    target: 'browser',
    plugins: [{ name: 'record-json', setup: build => { build.onLoad({ filter: /\.json$/ }, args => void json.push(args.path)); } }],
  });
  expect(built.success).toBe(true);
  expect(json).toEqual([]);
});
