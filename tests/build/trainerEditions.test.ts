import { describe, expect, test } from 'bun:test';
import { blockToBattle, gatherModes, type TrainerContext } from '../../scripts/build/trainerBattles';
import { isCardPage, pageEdition, tournamentEdition, type EditionTable } from '../../scripts/build/trainerEditions';
import type { UnnumberedBattle } from '../../scripts/build/trainers';
import type { TrainerBlock } from '../../scripts/history/bulbapediaTrainers';
import type { TrainerTeam } from '../../src/records';

const table = await Bun.file('tables/trainer-editions.json').json() as EditionTable;
const PROMOS = 'Pokémon Battle e: Series 1 & 2 Promotional cards (Battle e)';

describe('the edition of an e-Reader card', () => {
  test.each([
    ['Battle Girl Riona (Battle e)', 'japan'],
    ['Bug Catcher Brandon (Battle e)', 'japan'],
    ['Blue Pack (Battle e)', 'japan'],
    ['Card e Room', 'japan'],
    ['Sharp Claw (Battle e)', 'japan'],
    ['Freezing Ray (Battle e)', undefined],
    ['Mossdeep City', undefined],
  ] as const)('%s: %p', (page, edition) => {
    expect(pageEdition(page, [], table)).toBe(edition);
  });

  test('a World Championships list is for both, but a list corrected in one edition is for that one', () => {
    const of = (division: string, name: string) => pageEdition('World Championships Tournament', [`2012: ${division} Division Challenge`, 'Participants', name], table);
    expect([of('Masters', 'World Champion Ray'), of('Masters', 'World Finalist Abel'), of('Junior', 'World Finalist Brendan')]).toEqual([undefined, 'international', undefined]);
  });

  test('is that of each card on a page of several releases', () => {
    const of = (card: string) => pageEdition(PROMOS, ['Card descriptions', card], table);
    expect([of('Lady Astrid'), of('Cooltrainer Mattego'), of('Cooltrainer Mattego (Demo)')]).toEqual(['international', undefined, 'japan']);
  });

  test('a card that the table does not list fails', () => {
    expect(() => pageEdition('Lass New (Battle e)', [], table)).toThrow('does not list Lass New (Battle e)');
    expect(() => pageEdition(PROMOS, ['Card descriptions', 'Lass New'], table)).toThrow('Lass New');
  });

  test('stands on its battle, which needs the card', () => {
    const block: TrainerBlock = { kind: 'row', headings: ['Card descriptions'], game: 'RS', trainers: [{ class: 'Expert', name: 'Koto', prize: [], mons: [{ dex: '624' }] }] };
    const context: TrainerContext = {
      notes: { notes: {}, ignored: [], unstated: [], headings: {} }, editions: table,
      forme: () => 'pawniard', appearance: () => undefined, item: () => undefined, move: () => undefined, ability: () => undefined, type: () => undefined,
      location: () => 'mossdeep-city', region: () => 'hoenn', facility: () => undefined, games: () => undefined, place: () => undefined,
    };
    expect(blockToBattle(block, 'Sharp Claw (Battle e)', context)).toHaveProperty('battle.edition', 'japan');
    expect(blockToBattle(block, 'Freezing Ray (Battle e)', context)).not.toHaveProperty('battle.edition');
    for (const page of ['Sharp Claw (Battle e)', 'Freezing Ray (Battle e)', 'Card e Room']) expect(blockToBattle(block, page, context)).toHaveProperty('battle.condition', { eReader: true });
    expect(blockToBattle(block, 'Mossdeep City', context)).not.toHaveProperty('battle.condition');
  });
});

describe('the edition of a World Tournament list', () => {
  test('is that of its tournament', () => {
    expect(tournamentEdition(['gathered-gym-leader'], table)).toBe('japan');
    expect(tournamentEdition(['driftveil', 'mix'], table)).toBeUndefined();
    expect(tournamentEdition(['you-challenge-the-unova-league-too'], table)).toBeUndefined();
    expect(() => tournamentEdition(['new-cup'], table)).toThrow('does not list new-cup');
    expect(() => tournamentEdition(['mix', 'gathered-gym-leader'], table)).toThrow('different editions');
  });

  const list = (forme: string, tournament?: string, edition?: TrainerTeam['edition']): TrainerTeam =>
    ({ ...(tournament && { when: { tournament } }), ...(edition && { edition }), members: [{ forme: forme as never }] });
  const misty = (...teams: TrainerTeam[]): UnnumberedBattle => ({ games: ['black-2'] as never, facility: 'pokemon-world-tournament', trainers: [{ class: 'leader', name: 'Misty', teams }] });

  test('stands on the team where the others are for every edition', () => {
    const [battle, ...more] = gatherModes([misty(list('starmie', 'kanto-leaders')), misty(list('lapras', 'gathered-gym-leader', 'japan')), misty(list('lapras'))]);
    expect(more).toEqual([]);
    expect(battle).toEqual(misty(list('starmie', 'kanto-leaders'), list('lapras', 'gathered-gym-leader', 'japan')));
  });

  test('stands on the battle where every team has it', () => {
    expect(gatherModes([misty(list('lapras', 'gathered-gym-leader', 'japan'))])).toEqual([{ ...misty(list('lapras', 'gathered-gym-leader')), edition: 'japan' }]);
  });

  test('one list in tournaments of two editions stays two teams', () => {
    const [battle] = gatherModes([misty(list('lapras', 'kanto-leaders')), misty(list('lapras', 'gathered-gym-leader', 'japan'))]);
    expect(battle!.trainers[0]!.teams).toHaveLength(2);
    expect(battle).not.toHaveProperty('edition');
  });
});

test('the table lists every card page and tournament that is read, and no other', async () => {
  const { titles } = await Bun.file('tables/trainer-pages.json').json() as { titles: string[] };
  const { tournaments } = await Bun.file('tables/trainer-conditions.json').json() as { tournaments: Record<string, string[]> };
  expect(Object.keys(table.pages).filter(page => !titles.includes(page))).toEqual([]);
  expect(titles.filter(title => isCardPage(title) && !table.pages[title])).toEqual([]);
  // The one card page without the suffix. Under a new title its battles would lose their mark.
  expect(titles).toContain('Card e Room');
  expect(Object.keys(table.tournaments).sort()).toEqual([...new Set(Object.values(tournaments).flat())].sort());
});
