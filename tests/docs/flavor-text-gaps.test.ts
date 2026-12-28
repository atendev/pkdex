import { expect, test } from 'bun:test';
import { flavorTextGaps } from '../../scripts/docs/flavorTextGaps.ts';

test('counts present records without text per group, a DLC group reading its base game too', () => {
  const groups = { 'scarlet-violet': {}, 'the-teal-mask': { expansionOf: 'scarlet-violet' }, 'red-blue': {} };
  const roster = { moves: { present: ['surf', 'splash'] } };
  const table = flavorTextGaps(groups, { 'scarlet-violet': roster, 'the-teal-mask': roster, 'red-blue': roster }, {
    moves: [{ id: 'surf', flavorText: [{ versionGroups: ['scarlet-violet'] }] }, { id: 'splash' }],
    abilities: [],
    items: [{ id: 'tm1', pocket: 'machines' }, { id: 'dynamax-crystal-a' }, { id: 'mail' }],
  });
  expect(table.games.map(g => [g.group, g.moves])).toEqual([
    ['red-blue', { missing: 2, present: 2 }],
    ['scarlet-violet', { missing: 1, present: 2 }],
    ['the-teal-mask', { missing: 1, present: 2 }],
  ]);
  expect(table.none).toEqual({ moves: ['splash'], abilities: [], dynamaxCrystals: 1, machines: 1, items: ['mail'] });
});
