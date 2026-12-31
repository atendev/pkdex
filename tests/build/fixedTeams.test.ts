import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { BattleFacility } from '../../src/records';
import { buildHistoryFixture, type HistoryFixture } from '../history/fixture';

let built: HistoryFixture;
beforeAll(async () => {
  built = await buildHistoryFixture();
}, 120_000);
afterAll(() => built.dispose());

const facility = (id: string) => built.read<BattleFacility>(`battle-facilities/${id}.json`);

describe('the fixed lists that are pools', () => {
  test("Leon's rosters draw from the sets of the whole Tower, one pool a tier", async () => {
    const leon = (await facility('battle-tower-sword-shield')).pools.filter(p => p.trainers?.some(t => t.name === 'Leon'));
    expect(leon.map(p => p.trainers![0]!.battles)).toEqual([...Array(4).fill([{ last: 'only' }]), [{ every: 10 }]]);
    expect(leon[0]).toMatchObject({ picks: { single: 3, double: 4 }, always: ['charizard-gmax-1'] });
  });

  test('the five rental teams are one pool of named teams', async () => {
    const rental = (await facility('battle-tower-sword-shield')).pools.find(p => p.rental)!;
    expect(rental.teams!.map(t => [t.name, t.sets.length])).toContainEqual(['Basic Team', 6]);
    expect(rental.teams).toHaveLength(5);
  });

  test('the Pyramid item tables hold a chance for every item of a round', async () => {
    const { rounds, floorChances, pickupChances } = (await facility('battle-frontier-emerald')).pyramidItems!;
    expect([rounds.length, floorChances.length, pickupChances.length]).toEqual([20, 7, 10]);
    expect(floorChances.map(row => row.reduce((a, b) => a + b))).toEqual(Array(7).fill(100));
  });
});
