import { describe, expect, test } from 'bun:test';
import { extractEffortLevel, extractEffortValues, extractGrit, readGrit } from '../../scripts/history/bulbapediaEffort';

const MULTIPLIER = [0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 25];

const GRIT_ROWS = ['[[Grit Dust]] || 0 || 2', '[[Grit Gravel]] || 3 || 5', '[[Grit Pebble]] || 6 || 8', '[[Grit Rock]] || colspan=2 | 9'];
const gritTable = (rows = GRIT_ROWS) => `{| class="roundy"\n! Item !! From !! To\n${rows.map(r => `|-\n| ${r}\n`).join('')}|}`;
const initialTable = (rows = ['31 || 3', '26 to 30 || 2', '20 to 25 || 1', 'Less than 20 || 0']) => `{| class="roundy"\n! IV !! Level\n${rows.map(r => `|-\n| ${r}\n`).join('')}|}`;
const multiplierTable = (values = MULTIPLIER) => `{| class="roundy"\n! Effort Level !! Multiplier\n${values.map((v, i) => `|-\n| ${i} || ${v}\n`).join('')}|}`;

const FORMULA = String.raw`:<math>\begin{align}
ELB &= \frac{\sqrt{Base} \times Multiplier + Level}{2.5}\\
HP &= \lfloor Stat \rfloor + ELB\\
OtherStat &= \lfloor Stat \rfloor + ELB
\end{align}</math>`;
const calculation = (o: { formula?: string; sentence?: string; table?: string } = {}) =>
  `==Calculation==\nThe bonus is ${o.sentence ?? "directly added to the Pokémon's stat"}.\n${o.formula ?? FORMULA}\n${o.table ?? multiplierTable()}`;
const page = (o: { initial?: string; grit?: string; calc?: string } = {}) =>
  `Intro.\n==Gaining effort levels==\n${o.initial ?? initialTable()}\n${o.grit ?? gritTable()}\n${o.calc ?? calculation()}\n==Trivia==\nNone.\n`;

describe('extractEffortLevel', () => {
  test('reads the starting levels, the Grit bands and the multiplier of each level', () => {
    expect(extractEffortLevel(page(), 'p')).toEqual({
      initial: [{ minIv: 31, level: 3 }, { minIv: 26, level: 2 }, { minIv: 20, level: 1 }, { minIv: 0, level: 0 }],
      grit: [
        { item: 'grit-dust', minLevel: 0, maxLevel: 2 }, { item: 'grit-gravel', minLevel: 3, maxLevel: 5 },
        { item: 'grit-pebble', minLevel: 6, maxLevel: 8 }, { item: 'grit-rock', minLevel: 9, maxLevel: 9 },
      ],
      multiplier: MULTIPLIER,
    });
  });

  test('fails on a missing section or table', () => {
    expect(() => extractEffortLevel('\n==Calculation==\nx', 'p')).toThrow('no section "Gaining effort levels"');
    expect(() => extractEffortLevel(page({ grit: '' }), 'p')).toThrow('has 1 tables, not 2');
    expect(() => extractEffortLevel(`\n==Gaining effort levels==\n${initialTable()}\n${gritTable()}\n`, 'p')).toThrow('no section "Calculation"');
    expect(() => extractEffortLevel(page({ calc: calculation({ table: '' }) }), 'p')).toThrow('no multiplier table');
  });

  test('fails when the stat formula changes', () => {
    expect(() => extractEffortLevel(page({ calc: calculation({ formula: FORMULA.replace('2.5', '3') }) }), 'p')).toThrow('bonus formula changed');
    expect(() => extractEffortLevel(page({ calc: calculation({ sentence: 'shown in the summary' }) }), 'p')).toThrow('no longer added to the stat');
    expect(() => extractEffortLevel(page({ calc: calculation({ formula: FORMULA.replace('OtherStat &= \\lfloor Stat \\rfloor + ELB', 'OtherStat &= \\lfloor Stat \\rfloor') }) }), 'p')).toThrow('no longer end in the effort level bonus');
  });

  test('fails on changed IV bands', () => {
    const initial = (rows: string[]) => page({ initial: initialTable(rows) });
    expect(() => extractEffortLevel(initial(['31 || 3', '25 to 29 || 2', '20 to 24 || 1', 'Less than 20 || 0']), 'p')).toThrow('leave a gap or overlap at 29');
    expect(() => extractEffortLevel(initial(['31 || 3', '26 to 30 || 2', '20 to 25 || 1']), 'p')).toThrow('do not reach IV 0');
    expect(() => extractEffortLevel(initial(['31 || 3', 'about 28 || 2']), 'p')).toThrow('is not understood');
    expect(() => extractEffortLevel(initial(['31 || three']), 'p')).toThrow('is not an IV and a level');
    expect(() => extractEffortLevel(initial([]), 'p')).toThrow('do not reach IV 0');
  });

  test('fails on a changed multiplier table', () => {
    expect(() => extractEffortLevel(page({ calc: calculation({ table: multiplierTable(MULTIPLIER.slice(0, 10)) }) }), 'p')).toThrow('10 effort levels read, not 11');
    expect(() => extractEffortLevel(page({ calc: calculation({ table: multiplierTable().replace('| 3 || 4', '| 4 || 4') }) }), 'p')).toThrow('skips level 3');
    expect(() => extractEffortLevel(page({ calc: calculation({ table: multiplierTable().replace('| 3 || 4', '| 3 || 4.5') }) }), 'p')).toThrow('not a level and a number');
  });

  test('fails on changed Grit bands', () => {
    const grit = (rows: string[]) => page({ grit: gritTable(rows) });
    expect(() => extractEffortLevel(grit(GRIT_ROWS.slice(0, 3)), 'p')).toThrow('3 Grit items read, not 4');
    expect(() => extractEffortLevel(grit(['[[Grit Dust]] || 1 || 2', ...GRIT_ROWS.slice(1)]), 'p')).toThrow('grit-dust does not start one level above');
    expect(() => extractEffortLevel(grit([GRIT_ROWS[0]!, '[[Grit Gravel]] || 4 || 5', ...GRIT_ROWS.slice(2)]), 'p')).toThrow('grit-gravel does not start one level above');
    expect(() => extractEffortLevel(grit([GRIT_ROWS[0]!, GRIT_ROWS[1]!, GRIT_ROWS[2]!, '[[Grit Rock]] || 9 || 8']), 'p')).toThrow('grit-rock starts above its last level');
    expect(() => extractEffortLevel(grit([GRIT_ROWS[0]!, GRIT_ROWS[1]!, GRIT_ROWS[2]!, '[[Grit Rock]]']), 'p')).toThrow('has 0 levels');
    expect(() => extractEffortLevel(grit([GRIT_ROWS[0]!, GRIT_ROWS[1]!, GRIT_ROWS[2]!, '[[Grit Rock]] || 9 || 10 || 11']), 'p')).toThrow('has 3 levels');
  });
});

describe('extractGrit', () => {
  test('reads the Types of grit table', () => {
    expect(extractGrit(`\n==Types of grit==\n${gritTable()}\n`, 'p').grit.map(b => [b.item, b.minLevel, b.maxLevel])).toEqual([['grit-dust', 0, 2], ['grit-gravel', 3, 5], ['grit-pebble', 6, 8], ['grit-rock', 9, 9]]);
  });

  test('fails without the section or the table', () => {
    expect(() => extractGrit('\n==Other==\nx', 'p')).toThrow('no section "Types of grit"');
    expect(() => extractGrit('\n==Types of grit==\nno table here\n', 'p')).toThrow('no table of Grit types');
  });

  test('ignores a row that links no Grit item', () => {
    expect(readGrit([...gritTable(['x || y']).split('\n|-').slice(1), ...gritTable().split('\n|-').slice(1)], 'p')).toHaveLength(4);
  });
});

describe('extractEffortValues', () => {
  const page = (arceus: string) => `==Modern system==\n===Generation VII===\nText.\n===Generation VIII===\nIn {{g|Sword and Shield}}, more.\n\n${arceus}\n\n===Generation IX===\nLater.\n`;
  const SENTENCE = 'In {{g|Legends: Arceus}}, EVs can be gained from battles as usual. However, they cannot be viewed.';

  test('lists Legends: Arceus where the Generation VIII section says its effort values are gained', () => {
    expect(extractEffortValues(page(SENTENCE), 'p')).toEqual({ gaining: ['legends-arceus'] });
  });

  test.each([
    ['negated', page(SENTENCE.replace('can be', 'cannot be'))],
    ['reworded', page(SENTENCE.replace('as usual', 'no longer'))],
    ['moved to another section', `${page('Nothing.')}${SENTENCE}\n`],
  ])('lists nothing once the sentence is %s', (_, wikitext) => {
    expect(extractEffortValues(wikitext, 'p')).toEqual({ gaining: [] });
  });

  test('fails a page with no Generation VIII section', () => {
    expect(() => extractEffortValues('==Modern system==\n', 'p')).toThrow('no section "Generation VIII"');
  });
});
