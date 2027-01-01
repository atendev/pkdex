import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildAmie } from '../../scripts/build/amie';
import { petFoods } from '../../scripts/build/petFoods';
import { toId } from '../../scripts/ids/toId';
import type { AmieChecks } from '../../scripts/history/amieChecksSource';
import { Bulbapedia } from '../../scripts/history/bulbapedia';

const fixture = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(`tests/fixtures/pipeline/${name}.json.gz`)).toString('utf-8')) as T;
const pages = new Bulbapedia(fixture('bulbapedia')).amie();
const checks = fixture<AmieChecks>('amieChecks');
const bagItems: ReadonlySet<string> = new Set(fixture<{ name: string }[]>('items').map(item => toId(item.name)));
const puffs: ReadonlySet<string> = new Set(petFoods(name => name, name => name)['poke-puffs'].puffs);
const input = { ...pages, checks, items: bagItems, puffs };
const { amie, findings } = buildAmie(input);

describe('Décor items', () => {
  test('are 206, none of them a bag item, and 11 are given at the start', () => {
    expect(amie.decor).toHaveLength(206);
    expect(amie.decor.filter(d => bagItems.has(d.id))).toEqual([]);
    expect(amie.decor.filter(d => d.starter)).toHaveLength(11);
    expect(amie.decor.find(d => d.id === 'leaf-cushion')).toEqual({ id: 'leaf-cushion', name: 'Leaf Cushion', kind: 'cushions-1', category: 'grass', starter: true });
  });

  test('fail the build when one is a bag item', () => {
    expect(() => buildAmie({ ...input, items: new Set([...bagItems, 'leaf-cushion']) })).toThrow('leaf-cushion is a bag item');
  });

  test('keep Bulbapedia\'s spelling where the second source differs, and are listed', () => {
    expect(amie.decor.find(d => d.id === 'cocoa-treat-cushion')?.name).toBe('Cocoa Treat Cushion');
    expect(findings).toContain('Décor name not matched by the second source: Cocoa Treat Cushion');
    expect(findings.filter(f => f.startsWith('Décor name'))).toHaveLength(15);
    expect(findings.filter(f => f.startsWith('rating title'))).toHaveLength(24);
  });
});

test('visitor stay chances do not ship', () => {
  expect(Object.keys(amie.visitors).sort()).toEqual([
    'conversations', 'groupSize', 'maxUnclaimedGifts', 'placedPuffs', 'sameEvolutionLine', 'sharedType', 'specialGifts', 'specialRuleConversation', 'talkSeconds',
  ]);
  expect(amie.visitors.placedPuffs.flatMap(Object.keys).filter(key => /chance|stay/i.test(key))).toEqual([]);
});

test('20 stat rows, and a Puff ID for every reward', () => {
  expect(amie.actions).toHaveLength(20);
  expect(puffs.size).toBe(26);
  const rewards = amie.minigames.flatMap(g => g.difficulties.flatMap(d => d.ratings.flatMap(r => r.rewards)));
  expect(rewards.filter(puff => !puffs.has(puff))).toEqual([]);
  expect(() => buildAmie({ ...input, puffs: new Set() })).toThrow('unknown Poké Puff');
});

test('each rating has one threshold, except 0 stars in a timed puzzle', () => {
  for (const game of amie.minigames) {
    for (const d of game.difficulties) {
      expect(d.ratings.map(r => r.stars)).toEqual([0, 1, 2, 3, 4, 4.5, 5]);
      const counts = d.ratings.map(r => [r.minBerries, r.minPoints, r.maxSeconds, r.minPuzzles].filter(v => v !== undefined).length);
      const timed = game.id === 'tile-puzzle' && d.difficulty !== 'unlimited';
      expect(counts).toEqual([timed ? 0 : 1, 1, 1, 1, 1, 1, 1]);
    }
  }
  const [, , puzzle] = amie.minigames;
  expect(puzzle!.difficulties[1]!.ratings[1]!.maxSeconds).toBe(120);
  expect(puzzle!.difficulties[3]!.ratings[4]!.rewards.filter(p => p === 'deluxe-mint')).toHaveLength(2);
});

test('a Supreme puff that the reward lists and the Poké Puff page disagree on fails', () => {
  const supremeSources = pages.supremeSources.map(s => (s.puff === 'supreme-summer' ? { ...s, games: ['tile-puzzle'] } : s));
  expect(() => buildAmie({ ...input, supremeSources })).toThrow('supreme-summer is rewarded by head-it');
});
