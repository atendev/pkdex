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
  expect(every.filter(path => path.startsWith('conquest/') || path.startsWith('cooking/') || path.startsWith('eateries/') || path.startsWith('trainers/'))).toEqual([]);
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

test('dex.trainers reads the files of one version group, and a view gives no other group', async () => {
  const row = { id: 'unova-route-9-biker-zeke', games: ['black-2'], trainers: [{ class: 'biker', name: 'Zeke' }], location: 'unova-route-9', part: 1 };
  const battle = { id: row.id, games: row.games, location: row.location, trainers: [{ class: 'biker', name: 'Zeke', teams: [{ members: [{ forme: 'pawniard' }] }] }] };
  const scarlet = { ...row, games: ['scarlet'] };
  const fixture = fixtureReader({ edit: files => {
    const groups = files['version-groups.json'] as Record<string, object>;
    groups['scarlet-violet'] = { ...groups['scarlet-violet'], versions: ['scarlet', 'violet'] };
    files['trainers/scarlet-violet/index.json'] = [scarlet, { ...scarlet, id: 'other-game', games: ['black-2'] }];
    files['trainers/scarlet-violet/1.json'] = [{ ...battle, games: ['scarlet'] }, { ...battle, id: 'other-game', games: ['black-2'] }];
    files['trainers/black-2-white-2/index.json'] = [row];
    files['trainers/black-2-white-2/1.json'] = [battle];
  } });
  const dex = createDex({ dataSource: fixture });
  expect(await dex.trainers.list('black-2-white-2')).toEqual([row] as never);
  expect(await dex.trainers.get('black-2-white-2', row.id)).toEqual(battle as never);
  expect(await dex.trainers.list('x-y')).toEqual([]);
  expect(await dex.trainers.classes()).toEqual({});
  expect(await (await dex.at('scarlet-violet')).trainers.list('black-2-white-2')).toEqual([]);
  const view = await dex.at('scarlet-violet');
  expect(await view.trainers.list('scarlet-violet')).toEqual([scarlet] as never);
  expect(await view.trainers.get('scarlet-violet', 'other-game')).toBeUndefined();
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

test('dex.shops and items.pickups read their files on the first call, and a view keeps the rows of its games', async () => {
  const shop = { id: 'los-platos-1', games: ['scarlet'], stock: [{ item: 'potion', price: 200, currency: 'pokedollar' }] };
  const other = { id: 'kanto-1', games: ['red'] };
  const rows = [{ game: 'scarlet', location: 'los-platos', item: 'potion' }, { game: 'red', location: 'kanto-route-1', item: 'potion' }];
  const reader = fixtureReader({ edit: files => {
    const groups = files['version-groups.json'] as Record<string, object>;
    groups['scarlet-violet'] = { ...groups['scarlet-violet'], versions: ['scarlet', 'violet'] };
    files['shops/index.json'] = [{ id: shop.id, games: shop.games }, other];
    files['shops/los-platos-1.json'] = shop;
    files['items/index.json'] = [{ id: 'potion', name: 'Potion' }];
    files['indexes/item-pickups/potion.json'] = rows;
  } });
  const dex = createDex({ dataSource: reader });
  const view = await dex.at('scarlet-violet');
  expect((await dex.shops.list()).map(s => s.id)).toEqual([shop.id, other.id]);
  expect((await view.shops.list()).map(s => s.id)).toEqual([shop.id]);
  expect(await view.shops.get(shop.id)).toEqual(shop as never);
  expect(await dex.shops.get('index')).toBeUndefined();
  expect(await view.shops.get('index')).toBeUndefined();
  expect(await dex.shops.get('nothing')).toBeUndefined();
  expect(await dex.items.pickups('potion' as never)).toEqual(rows as never);
  expect(await view.items.pickups('potion' as never)).toEqual([rows[0]] as never);
  expect(await dex.items.pickups('nothing' as never)).toBeUndefined();
});

test('dex.pelago and dex.refresh read their files on the first call, and keep the rows of Sun and Moon or of no stated game', async () => {
  const fixture = fixtureReader({ edit: files => {
    const groups = files['version-groups.json'] as Record<string, object>;
    groups['sun-moon'] = { ...groups['scarlet-violet'], id: 'sun-moon' };
  } });
  const dex = createDex({ dataSource: fixture });
  expect((await dex.pelago.get())?.versionGroups).toContain('sun-moon');
  expect((await dex.refresh.get('petting'))?.highFives.map(r => r.forme as string)).toEqual(['pikachu', 'ralts']);
  await dex.refresh.get('petting');
  expect(fixture.reads.filter(path => path.startsWith('side-features/'))).toEqual(['side-features/poke-pelago.json', 'side-features/petting.json']);
  expect((await (await dex.at('sun-moon')).refresh.get('petting'))?.highFives).toHaveLength(2);
  expect(await (await dex.at('scarlet-violet')).pelago.get()).toBeUndefined();
  expect(await (await dex.at('scarlet-violet')).refresh.get('petting')).toBeUndefined();
  expect(await dex.refresh.get('nothing' as never)).toBeUndefined();
});

test('dex.amie reads its file and the shared petting file, and keeps the rows of X, Y, Omega Ruby and Alpha Sapphire', async () => {
  const fixture = fixtureReader({ edit: files => {
    const groups = files['version-groups.json'] as Record<string, object>;
    groups['x-y'] = { ...groups['scarlet-violet'], id: 'x-y' };
  } });
  const dex = createDex({ dataSource: fixture });
  expect((await dex.amie.get('pokemon-amie'))?.actions.map(r => r.action)).toEqual(['talk', 'contest']);
  expect((await dex.amie.get('petting'))?.highFives.map(r => r.forme as string)).toEqual(['pikachu', 'ralts', 'latias']);
  expect(fixture.reads.filter(path => path.startsWith('side-features/'))).toEqual(['side-features/pokemon-amie.json', 'side-features/petting.json']);
  expect((await dex.amie.get('affection-messages'))?.messages).toEqual([{ id: 'any' }] as never);
  const xy = await dex.at('x-y');
  expect((await xy.amie.get('pokemon-amie'))?.actions.map(r => r.action)).toEqual(['talk']);
  expect((await xy.amie.get('petting'))?.highFives.map(r => r.forme as string)).toEqual(['pikachu']);
  expect(await (await dex.at('scarlet-violet')).amie.get('pokemon-amie')).toBeUndefined();
  expect(await dex.amie.get('nothing' as never)).toBeUndefined();
});
