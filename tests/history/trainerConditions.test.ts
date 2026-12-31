import { describe, expect, test } from 'bun:test';
import { readCaption, readGames, readNote } from '../../scripts/history/trainerConditions';

const table = { 'Before Darkest Day': { before: 'darkest-day' } };
const read = (note: string) => readNote(note, { notes: table, ignored: ['Jacinthe'], unstated: ['Autumn only'], headings: {} });

describe('trainer condition notes', () => {
  test('reads rematch numbers, ranges and "onwards"', () => {
    expect(read('Second rematch')).toEqual({ kind: 'when', when: [{ rematch: 2 }] });
    expect(read('Fourth rematch onwards')).toEqual({ kind: 'when', when: [{ rematch: 4, onwards: true }] });
    expect(read('Third and fourth rematch onwards')).toEqual({ kind: 'when', when: [{ rematch: 3 }, { rematch: 4, onwards: true }] });
    expect(read('First, second and third rematch')).toEqual({ kind: 'when', when: [{ rematch: 1 }, { rematch: 2 }, { rematch: 3 }] });
  });

  test('reads a difficulty, and a value given for two difficulties', () => {
    expect(read('Challenge Mode')).toEqual({ kind: 'when', when: [{ difficulty: 'challenge' }] });
    expect(read('55 in Easy Mode, 65 in Challenge Mode')).toEqual({ kind: 'values', values: { easy: 55, challenge: 65 } });
    expect(read('9,600 in Normal Mode, 67 in Challenge Mode')).toEqual({ kind: 'values', values: { normal: 9600, challenge: 67 } });
  });

  test('reads a story point from the table, and the time of day', () => {
    expect(read('Before Darkest Day')).toEqual({ kind: 'when', when: [{ before: 'darkest-day' }] });
    expect(read('Night only')).toEqual({ kind: 'condition', condition: { time: 'night' } });
    expect(read('Triple Battle')).toEqual({ kind: 'battleType', battleType: 'triple' });
  });

  test('passes over a note that states no condition', () => {
    for (const note of ['Requires Surf', 'GS', 'Potential Double Battle with Ashlee']) expect(read(note)).toEqual({ kind: 'ignored' });
  });

  test('reads the number of a repeated battle and of a reward match', () => {
    expect(read('First battle')).toEqual({ kind: 'base' });
    expect(read('Third battle')).toEqual({ kind: 'when', when: [{ rematch: 2 }] });
    expect(read('Subsequent battles')).toEqual({ kind: 'when', when: [{ rematch: 1, onwards: true }] });
    expect(read('Reward match 11')).toEqual({ kind: 'when', when: [{ round: 11 }] });
  });

  test('reads difficulty values the extract cut, or given for one difficulty', () => {
    expect(read('60 in Easy Mode as opponent, 70 in Chall')).toEqual({ kind: 'values', values: { easy: 60, challenge: 70 } });
    expect(read('45 in Challenge Mode')).toEqual({ kind: 'values', values: { challenge: 45 } });
  });

  test('reads games and an unused trainer', () => {
    expect(read('Diamond and Pearl')).toEqual({ kind: 'games', games: ['diamond', 'pearl'] });
    expect(read('Unused')).toEqual({ kind: 'unused' });
  });

  test('marks a listed condition it cannot express, so the caller drops and lists the value', () => {
    expect(read('Autumn only')).toEqual({ kind: 'unstated' });
    for (const note of ['Jacinthe', 'タロウ Tarō', 'Stat#Speed +1', '9,600 when Gold Writ of Invitation is i']) expect(read(note)).toEqual({ kind: 'ignored' });
  });

  test('knows nothing about a note that is not listed', () => {
    expect(read('After a new thing')).toBeUndefined();
    expect(read('Only on a full moon')).toBeUndefined();
  });
});

describe('trainer block captions', () => {
  test('reads the choice a team depends on, and the games', () => {
    expect(readCaption('Tepig')).toEqual({ when: { starter: 'tepig' } });
    expect(readCaption('Jolteon')).toEqual({ when: { rivalEevee: 'jolteon' } });
    expect(readCaption('dark')).toEqual({ when: { tower: 'darkness' } });
    expect(readCaption('Pokémon Sword')).toEqual({ games: ['sword'] });
    expect(readCaption('If Verde appears here:')).toBeUndefined();
  });
});

describe('the games of a trainer block', () => {
  const games = (game: string | undefined, ...headings: string[]) => readGames({ game, headings });

  test('reads a game code, whatever the headings say', () => {
    expect(games('B2W2', 'Trainers')).toEqual(['black-2', 'white-2']);
    expect(games('FRLG')).toEqual(['firered', 'leafgreen']);
  });

  test('reads the innermost heading that names games, a cut one included', () => {
    expect(games(undefined, 'Generation IV', 'Pokémon Platinum', 'First battle')).toEqual(['platinum']);
    expect(games(undefined, 'Pokémon Brilliant Diamond and Shining Pe')).toEqual(['brilliant-diamond', 'shining-pearl']);
    expect(games(undefined, 'Trainers', 'Generation II')).toEqual(['gold', 'silver', 'crystal']);
    expect(games(undefined, 'Ruby Sapphire Emerald')).toEqual(['ruby', 'sapphire', 'emerald']);
    expect(games(undefined, 'Gold, Silver, and Crystal')).toEqual(['gold', 'silver', 'crystal']);
  });

  test('narrows a generation number by the heading', () => {
    expect(games('6', 'Pokémon X and Y')).toEqual(['x', 'y']);
  });

  test('narrows a bare generation number by the region of the location, and gives nothing without one', () => {
    expect(readGames({ game: '6', headings: ['Trainers'] }, 'kalos')).toEqual(['x', 'y']);
    expect(readGames({ game: '4', headings: [] }, 'kanto')).toEqual(['heartgold', 'soulsilver']);
    expect(readGames({ game: '6', headings: [] })).toBeUndefined();
    expect(readGames({ game: '3', headings: ['Generation III'] }, 'kanto')).toEqual(['firered', 'leafgreen']);
    expect(readGames({ headings: ['Generation IV'] }, 'sinnoh')).toEqual(['diamond', 'pearl', 'platinum']);
  });

  test('gives no game for a title pkdex does not hold, and nothing for a block that names none', () => {
    expect(games('Stadium2')).toEqual([]);
    expect(games(undefined, 'Pokémon Stadium')).toEqual([]);
    expect(games(undefined, 'Trainers')).toBeUndefined();
    expect(games('a new code', 'Trainers')).toBeUndefined();
  });
});
