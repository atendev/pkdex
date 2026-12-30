import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createDex } from '../../src/index.node.ts';
import { buildHistoryFixture, type HistoryFixture } from '../history/fixture';

let built: HistoryFixture;
beforeAll(async () => { built = await buildHistoryFixture(); }, 300_000);
afterAll(() => built.dispose());

const conquest = () => createDex({ dataSource: pathToFileURL(built.out).href }).conquest;

describe('data/conquest', () => {
  test('ships every species, warrior, move, ability and episode', async () => {
    const dex = conquest();
    expect(await dex.species.list()).toHaveLength(200);
    expect(await dex.warriors.list()).toHaveLength(201);
    expect(await dex.moves.list()).toHaveLength(123);
    expect(await dex.abilities.list()).toHaveLength(98);
    expect((await dex.abilities.list()).filter(a => a.name !== undefined)).toHaveLength(60);
    expect(await dex.episodes.list()).toHaveLength(38);
    expect(await dex.skills.list()).toHaveLength(63);
    expect(await dex.kingdoms.list()).toHaveLength(17);
    expect(await dex.effects.list()).toHaveLength(51);
    expect(await dex.ranges.list()).toHaveLength(21);
    expect(await dex.displacements.list()).toHaveLength(5);
  });

  test('a Conquest-only ability gets no ordinary ability record', async () => {
    const own = (await conquest().abilities.list()).filter(a => a.name !== undefined);
    const ordinary = new Set((await readdir(join(built.out, 'abilities'))).map(file => file.replace('.json', '')));
    expect(own.filter(a => ordinary.has(a.id))).toEqual([]);
  });

  test('holds a species, a move and a warrior as the source gives them', async () => {
    const dex = conquest();
    expect(await dex.species.get('pikachu')).toEqual({
      id: 'pikachu', galleryNumber: 16, move: 'thunderbolt', abilities: ['static', 'celebrate', 'lightning-rod'],
      stats: { hp: 180, attack: 105, defense: 75, speed: 185, range: 3 }, evolution: { minimumLink: 50 },
    });
    expect(await dex.moves.get('thunderbolt')).toEqual({ id: 'thunderbolt', power: 45, accuracy: 100, effectChance: 10, effect: 37, range: 15 });
    const nobunaga = (await dex.warriors.get('nobunaga'))!;
    expect(nobunaga.specialties).toEqual(['dragon', 'electric']);
    expect(nobunaga.ranks.map(r => r.rank)).toEqual([1, 2]);
    expect(Object.keys(nobunaga.ranks[0]!.linkLimits)).toHaveLength(200);
  });

  test('the only placeholders in move text are the documented ones', async () => {
    const dex = conquest();
    const text = JSON.stringify([await dex.effects.list(), await dex.displacements.list()]);
    expect([...new Set(text.match(/\$\w+/g))].sort()).toEqual(['$Target', '$effect_chance', '$target']);
  });

  test('an unknown ID is undefined', async () => {
    expect(await conquest().species.get('nobody')).toBeUndefined();
    expect(await conquest().warriors.get('nobody')).toBeUndefined();
  });
});
