import { describe, expect, test } from 'bun:test';
import { BattleFacilitySchema } from '../../scripts/schema/battleFacilities';

const file = {
  id: 'battle-hall',
  usedBy: [{ facility: 'battle-hall', games: ['platinum'] }],
  coverage: 'present',
  sets: { 'caterpie-1': { forme: 'caterpie', heldItem: null, moves: ['tackle'] } },
  pools: [{ sets: ['caterpie-1'] }],
};

describe('battle facility files', () => {
  test('accepts a file whose pools name its own sets', () => {
    expect(BattleFacilitySchema.safeParse(file).success).toBe(true);
  });

  test('refuses a pool that names a set the file lacks, and one with both sets and teams', () => {
    expect(BattleFacilitySchema.safeParse({ ...file, pools: [{ sets: ['weedle-1'] }] }).success).toBe(false);
    expect(BattleFacilitySchema.safeParse({ ...file, pools: [{ sets: ['caterpie-1'], teams: [{ sets: ['caterpie-1'] }] }] }).success).toBe(false);
  });
});
