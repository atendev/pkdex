import { describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { createDex } from '../../src/index.node.ts';

const hasData = existsSync(new URL('../../data/meta.json', import.meta.url));
if (!hasData && process.env.PKDEX_REQUIRE_DATA === '1') throw new Error('PKDEX_REQUIRE_DATA=1 but data/ is not built, so run `bun run build`');

describe.skipIf(!hasData)('real build', () => {
  const dex = createDex();

  test('meta carries the data and schema versions', async () => {
    const meta = await dex.meta();
    expect(meta.dataVersion).toMatch(/\d/);
    expect(typeof meta.schemaVersion).toBe('number');
  });
  test('all 15 battle facility files ship, and the index is generated from them', async () => {
    const rows = await dex.battleFacilities.list();
    expect(rows).toHaveLength(15);
    for (const row of rows) {
      const file = await dex.battleFacilities.get(row.id);
      expect(Object.keys(file!.sets)).toHaveLength(row.sets);
      expect(file!.usedBy).toEqual(row.usedBy);
    }
  });
  test('a learnset defaults to the newest group that has data', async () => {
    const learnset = await dex.learnsets.get('pikachu');
    expect(learnset?.versionGroup).toBe('scarlet-violet');
    expect(learnset!.records.length).toBeGreaterThan(0);
    const machine = learnset!.records.find(r => r.method === 'machine');
    expect(machine && 'machine' in machine ? machine.machine : undefined).toMatch(/^tm\d+$/);
  });
  test('the machine for flamethrower in scarlet-violet is tm125', async () => {
    expect(await (await dex.at('scarlet-violet')).machines.get('flamethrower')).toBe('tm125');
  });
  test('a prevo egg move is attributed to the prevo', async () => {
    const raichu = await dex.learnsets.get('raichu', { includePrevoEggMoves: true, method: 'egg' });
    expect(raichu?.records.length).toBeGreaterThan(0);
    expect(raichu!.records.some(r => 'fromPrevo' in r && r.fromPrevo?.includes('pichu'))).toBe(true);
    const plain = await dex.learnsets.get('raichu', { method: 'egg' });
    expect(plain?.records.some(r => 'fromPrevo' in r)).toBe(false);
  });
  test('a sprite URL is pinned to the sprites commit in meta', async () => {
    const meta = await dex.meta();
    const sprite = await dex.sprites.url('pikachu', { set: 'home', variant: 'front' });
    expect(sprite?.url).toBe(`https://raw.githubusercontent.com/PokeAPI/sprites/${meta.sources.sprites}/sprites/pokemon/other/home/25.png`);
    expect(sprite).toMatchObject({ set: 'home', variant: 'front' });
    expect((await dex.sprites.list('pikachu')).length).toBeGreaterThan(1);
  });
  test('formes.bySource finds a forme by a source ID', async () => {
    expect(await dex.formes.bySource({ showdown: 'pikachu' })).toEqual(['pikachu']);
    expect(await dex.formes.bySource({ pokeapi: 'pikachu' })).toEqual(['pikachu']);
    expect(await dex.formes.bySource({ showdown: 'no-such-forme' })).toEqual([]);
  });
  test('formes.bySource resolves appearance source IDs as pairs', async () => {
    expect(await dex.formes.bySource({ showdown: 'vivillonicysnow' })).toEqual([{ forme: 'vivillon', appearance: 'icy-snow' }]);
    expect(await dex.formes.bySource({ pokeapi: 'alcremie-vanilla-cream-strawberry-sweet' })).toEqual([{ forme: 'alcremie', appearance: 'vanilla-cream' }]);
    expect(await dex.formes.bySource({ pokeapi: 'alcremie-ruby-cream-love-sweet' })).toEqual([]);
  });
  test('every list of a view answers, and get agrees with it', async () => {
    for (const group of ['red-blue', 'colosseum', 'sword-shield', 'legends-za']) {
      const view = await dex.at(group);
      for (const set of [view.species, view.formes, view.moves, view.items, view.abilities, view.pokedexes, view.locations, view.locationAreas]) await set.list();
      for (const set of [view.types, view.natures, view.games, view.versionGroups, view.generations, view.learnMethods]) await set.list();
      const listed = (await view.formes.list()).find(f => f.id === 'pikachu')?.presence;
      expect((await view.formes.get('pikachu'))?.presence).toBe(listed!);
    }
  }, 60_000);
  test('an unknown ID is undefined, not an error', async () => {
    expect(await dex.species.get('not-a-pokemon')).toBeUndefined();
    expect(await dex.learnsets.get('not-a-forme')).toBeUndefined();
  });
});
