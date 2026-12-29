import { describe, expect, test } from 'bun:test';
import { readMovePage } from '../../scripts/history/arceusNumbers';
import { settleMoves, type MoveSettled } from '../../scripts/history/settleMoves';
import type { Serebii } from '../../scripts/history/serebii';
import { bulbapediaOf } from './bulbapediaOf';

const page = (effect: string) => `{{LegendsMove\n|effect=${effect}\n|param=Turns\n|param-val=3\n|param-val-agile=2\n|param-val-strong=4}}`;

const settle = (id: string, category: string, group: string) => {
  const values: MoveSettled = {};
  const serebii = { arceus: () => undefined, arceusCrit: () => undefined, data: { arceus: { effects: [] } } } as unknown as Serebii;
  settleMoves({ moves: { [id]: { introducedIn: 1, sourceIds: {}, category } }, groups: [{ id: group, generation: 8 }], effects: () => ({}), serebii }, values);
  return values[id]![group]!;
};

describe('Legends: Arceus and Japanese Generation 1 page facts', () => {
  test('Tri Attack is one chance over several statuses', () => {
    expect(settle('tri-attack', 'special', 'legends-arceus').ailments!.value).toEqual([{ oneOf: ['burn', 'frostbite', 'paralysis'], target: 'target', chance: 30 }]);
  });

  test('Blizzard freezes at 30 in Japanese Generation 1', () => {
    expect(settle('blizzard', 'special', 'red-green-japan').ailments!.value).toEqual([{ status: 'frz', target: 'target', chance: 30 }]);
  });

  test('reads the states a move box names', () => {
    expect(readMovePage(page('Leaves the target with {{status|splinters}}'), 'spikes', 1).volatiles).toEqual([{ volatile: 'splinters', target: 'target' }]);
    expect(readMovePage(page("Raises the user's defensive stats<br>Obscures the user<br>Raises the user's action speed"), 'shelter', 1).volatiles).toEqual([{ volatile: 'obscured', target: 'user' }]);
  });

  test('a status move ships its state', () => {
    const bulbapedia = bulbapediaOf({ 'legends-arceus-move-pages': [readMovePage(page('User becomes Primed'), 'doublehit', 1)] });
    const values: MoveSettled = {};
    const serebii = { arceus: () => ({}), effectRow: () => undefined, styleRow: () => undefined, arceusCrit: () => undefined, data: { arceus: { effects: [] } } } as unknown as Serebii;
    settleMoves({ moves: { 'double-hit': { introducedIn: 1, sourceIds: {}, category: 'physical' } }, groups: [{ id: 'legends-arceus', generation: 8 }], effects: () => ({}), serebii, bulbapedia }, values);
    expect(values['double-hit']!['legends-arceus']!.ailments!.value).toEqual([{ volatile: 'primed', target: 'user' }]);
  });
});
