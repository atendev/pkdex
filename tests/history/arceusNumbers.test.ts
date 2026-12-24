import { describe, expect, test } from 'bun:test';
import { checkArceusStyleValues } from '../../scripts/history/moveOverlays';
import type { Move } from '../../scripts/schema/moves';
import { readEffect } from '../../scripts/history/arceusEffects';
import { hpCutValue, numberedValue, readMovePage, styleValues, type ArceusMovePageRow, type NumbersInput } from '../../scripts/history/arceusNumbers';
import { parseArceusMoveEffect } from '../../scripts/history/serebiiSource';

const block = (effect: string, ...params: string[]) =>
  `{{LegendsMove\n|type=Normal\n|power=90\n|effect=${effect}\n${params.map((p, i) => {
    const [name, standard, strong = standard] = p.split(' ');
    const n = i === 0 ? 'param' : `param${i + 1}`;
    return `|${n}=${name}\n|${n}-val=${standard}\n|${n}-val-strong=${strong}`;
  }).join('\n')}}}`;
const page = (effect: string, ...params: string[]) => readMovePage(block(effect, ...params), 'x', 1);

describe('readMovePage', () => {
  test('reads statuses, stat changes and every style of a parameter', () => {
    expect(page('May inflict burn on the target<br>Lowers the target\'s action speed', 'Chance 30% 50%', 'Turns 3 4')).toMatchObject({
      ailments: [{ status: 'burn', target: 'target' }], stats: [], chance: [30, 30, 50], turns: [3, 3, 4],
    });
    expect(page("Lower's the user's offensive stats").stats).toEqual([{ stat: 'atk', stages: -1, target: 'user' }, { stat: 'spa', stages: -1, target: 'user' }]);
    expect(page("Raises the user's offensive and defensive stats").stats.map(s => s.stat)).toEqual(['atk', 'def', 'spa', 'spd']);
  });

  test('tells a recoil, a drain, a heal and a cost of maximum HP apart', () => {
    expect(page('[[Recoil]] damage to user as a percentage of damage done', '[[Recoil]] 33%').recoil).toEqual([33, 33, 33]);
    expect(page('Damages the user by a percentage of its total HP', 'Recoil 50%').hpCost).toEqual([50, 50, 50]);
    expect(page('Heals the user by a percentage of damage dealt', 'Heal 75%').drain).toEqual([75, 75, 75]);
    expect(page('Heals the user by a percentage of its maximum HP', 'Heal 50%').heal).toEqual([50, 50, 50]);
  });

  test('reads a base crit stage, the Standard one, and fails on any stage but one', () => {
    const crit = (stage: string) => readMovePage(block('High critical hit ratio').replace('}}', `\n|param=[[Critical hit|Crit. stage]]\n|param-val=${stage}\n|param-val-strong=+2}}`), 'x', 1);
    expect(crit('+1').critStage).toEqual([1, 1, 2]);
    expect(page('Never misses').critStage).toBeUndefined();
    expect(() => crit('+2')).toThrow(/crit stage/);
  });

  test('takes the first block and fails on a parameter or a line it does not know', () => {
    expect(readMovePage(`${block('Never misses')}\n${block("Raises the user's defensive stats")}`, 'x', 1).stats).toEqual([]);
    expect(() => page('Never misses', 'Flinch 30%')).toThrow(/unknown parameter/);
    expect(() => page('Makes the target flinch')).toThrow(/unknown effect line/);
    expect(() => page('Never misses', 'Recoil 30%')).toThrow(/no effect line/);
  });
});

const reading = (sentence: string) => readEffect(`A hit. ${sentence}`, 'x');
const burnReading = reading('This may also leave the target with a burn.');
const numbered = (field: Parameters<typeof numberedValue>[0], input: Partial<NumbersInput> & { page: ArceusMovePageRow }) =>
  numberedValue(field, { has: false }, { category: 'physical', reading: burnReading, may: false, veto: undefined, ...input });
/** The value without the note of how Serebii bears on it. */
const value = (...args: Parameters<typeof numbered>) => {
  const { veto: _, ...rest } = numbered(...args);
  return rest;
};
const veto = (over: object) => ({ key: 'x', statuses: [], stats: [], shares: [], ...over });

describe('styleValues', () => {
  const struggle = readMovePage(block('Damages the user by a percentage of its total HP', 'Recoil 25% —').replace('|param-val-strong', '|param-val-agile=—\n|param-val-strong'), 'x', 1);
  test('a dash is a style the move lacks, and an absent value is the Standard one', () => {
    expect(struggle.hpCost).toEqual([25, null, null]);
    expect(styleValues(struggle, undefined, { hpCut: [] })).toEqual({ values: {}, omitted: [] });
  });

  test('a value ships only beside a top-level one of its field', () => {
    const burn = page('Inflicts the target with burn', 'Chance 30% 50%', 'Turns 3 4');
    expect(styleValues(burn, undefined, { ailments: [{ chance: 30 }] })).toEqual({ values: { chance: { agile: 30, strong: 50 }, turns: { standard: 3, agile: 3, strong: 4 } }, omitted: [] });
    expect(styleValues(burn, undefined, {}).omitted).toEqual(['chance.agile (no Standard value ships)', 'chance.strong (no Standard value ships)', 'turns (no stat change or status ships)']);
    expect(styleValues(burn, undefined, { ailments: [{}] }).values).toEqual({ turns: { standard: 3, agile: 3, strong: 4 } });
  });

  test('the crit stages ship as ratios beside a top-level critRatio, and Serebii vetoes a Strong one', () => {
    const slash = readMovePage(block('High critical hit ratio', '[[Critical_hit|Crit._stage]] +1 +2').replace('[[Critical_hit|Crit._stage]]', '[[Critical hit|Crit. stage]]').replace('|param-val-strong', '|param-val-agile=+1\n|param-val-strong'), 'x', 1);
    expect(styleValues(slash, veto({ strongCrit: 50 }), { critRatio: 2 })).toEqual({ values: { critRatio: { agile: 2, strong: 3 } }, omitted: [] });
    expect(styleValues(slash, veto({ strongCrit: 12.5 }), { critRatio: 2 })).toEqual({ values: { critRatio: { agile: 2 } }, omitted: ['critRatio.strong (Serebii says otherwise)'] });
    expect(styleValues(slash, undefined, {}).omitted).toEqual(['critRatio.agile (no Standard value ships)', 'critRatio.strong (no Standard value ships)']);
  });

  test('a 0% chance is left out, and Serebii vetoes a Strong value or the turns', () => {
    const iron = readMovePage(block("May lower the target's defensive stats", 'Chance 20% 40%', 'Turns 3 4').replace('|param-val-strong=40%', '|param-val-agile=0%\n|param-val-strong=40%'), 'x', 1);
    expect(styleValues(iron, undefined, { statChanges: [{ chance: 20 }] }).values.chance).toEqual({ strong: 40 });
    const vetoed = styleValues(iron, veto({ strongChance: 30, turns: { strong: 5 } }), { statChanges: [{ chance: 20 }] });
    expect(vetoed).toEqual({ values: {}, omitted: ['chance.agile (the page gives 0%)', 'chance.strong (Serebii says otherwise)', 'turns (Serebii says otherwise)'] });
    const heal = page('Heals the user by a percentage of its maximum HP', 'Heal 50% 70%');
    expect(styleValues(heal, veto({ strongShares: [75] }), { heal: [1, 2] }).values.heal).toEqual({ agile: [1, 2] });
  });
});

describe('hpCutValue', () => {
  const cost = page('Damages the user by a percentage of its total HP', 'Recoil 80%');
  test('is a share of maximum HP, and a Serebii share that differs makes it no source', () => {
    expect(hpCutValue(cost, undefined)).toEqual({ has: true, value: [{ target: 'user', fraction: [4, 5], of: 'max' }], veto: 'alone' });
    expect(hpCutValue(cost, veto({ shares: [50] }))).toEqual({ has: false, veto: 'vetoed' });
  });
});

describe('numberedValue', () => {
  test('says whether Serebii agrees, says nothing or vetoes', () => {
    const recoil = page('Damages the user by a percentage of the damage dealt', 'Recoil 50%');
    const reading = { key: 'x', read: true, statuses: [], fields: ['recoil'] };
    const note = (shares: number[]) => numbered('recoil', { reading, page: recoil, veto: veto({ shares }) }).veto;
    expect([note([50]), note([]), note([25])]).toEqual(['agreed', 'alone', 'vetoed']);
  });

  test('a chance Serebii matches counts as agreement where it names no stat', () => {
    const lower = page("May lower the target's defensive stats", 'Chance 20%');
    const reading = { key: 'x', read: true, statuses: [], fields: ['statChanges'] };
    expect(numbered('statChanges', { reading, page: lower, may: true, veto: veto({ chance: 20 }) }).veto).toBe('agreed');
  });

  const burn = page('Inflicts the target with burn', 'Chance 30%');
  test('a chance needs "may", and Serebii can veto the chance or the status', () => {
    expect(value('ailments', { page: burn, may: true })).toEqual({ has: true, value: [{ status: 'burn', target: 'target', chance: 30 }] });
    expect(value('ailments', { page: burn, may: false })).toEqual({ has: false });
    expect(value('ailments', { page: burn, may: true, veto: veto({ chance: 20 }) })).toEqual({ has: false });
    expect(value('ailments', { page: burn, may: true, veto: veto({ statuses: ['poison'] }) })).toEqual({ has: false });
    expect(value('ailments', { page: burn, may: true, veto: veto({}) }).has).toBe(true);
  });

  test('a certain burn has no chance, and a chance shared by several statuses is no source', () => {
    expect(value('ailments', { page: page('Inflicts the target with burn', 'Burn 100%'), veto: veto({ chance: 100 }) }))
      .toEqual({ has: true, value: [{ status: 'burn', target: 'target' }] });
    const three = page('May inflict the target with burn, frostbite, or paralysis', 'Chance 30%');
    expect(value('ailments', { page: three, may: true, reading: reading('This may leave the target with a burn, paralysis, or frostbite.') })).toEqual({ has: false });
  });

  test('a block that names no status takes the reading\'s', () => {
    expect(value('ailments', { page: page('Power is doubled if the target has a status condition', 'Chance 30%'), may: true }))
      .toEqual({ has: true, value: [{ status: 'burn', target: 'target', chance: 30 }] });
  });

  test('an action speed change alone is no stat change', () => {
    expect(value('statChanges', { page: page("Lowers the user's action speed"), reading: reading("This lowers the user's action speed.") })).toEqual({ has: true });
  });

  test('a share is a fraction, vetoed by another number, and the move has no heal where it drains', () => {
    const drain = page('Heals the user by a percentage of damage dealt', 'Heal 50%');
    const restores = reading('Some of the damage dealt is absorbed by the user.');
    expect(value('drain', { page: drain, reading: restores })).toEqual({ has: true, value: [1, 2] });
    expect(value('heal', { page: drain, reading: restores })).toEqual({ has: true });
    expect(value('drain', { page: drain, reading: restores, veto: veto({ shares: [75] }) })).toEqual({ has: false });
  });

  test('a damaging move whose sentences were not read stays unknown, and a status move takes what the block states', () => {
    const unread = reading('Its effects depend on the form.');
    expect(value('ailments', { page: burn, may: true, reading: unread })).toEqual({ has: false });
    const poison = page('Inflicts the target with poison');
    expect(value('ailments', { page: poison, category: 'status', reading: unread })).toEqual({ has: true, value: [{ status: 'poison', target: 'target' }] });
    expect(value('statChanges', { page: poison, category: 'status', reading: unread })).toEqual({ has: false });
  });
});

describe('a Serebii per-move page', () => {
  const page = (effect: string, rate: string) => `<a name="legendsdetails"></a><td colspan="2" class="fooleft">Secondary Effect:</td><td class="fooevo">Effect Rate:</td></tr><tr>
    <td colspan="2" class="fooinfo">\n${effect}\t</td>\n<td class="cen">${rate}</td>`;
  const read = (effect: string, rate: string) => parseArceusMoveEffect(page(effect, rate), 'w', 'mud-slap');

  test('reads statuses, stat changes and the Standard rate', () => {
    expect(read('May leave the opponent with paralysis<br />May lower the target\'s offensive stats by 1 stage', 'Standard: 30 %<br />Strong: 50%')).toEqual({
      key: 'mudslap', chance: 30, strongChance: 50, statuses: ['paralysis'], shares: [], strongShares: [],
      stats: [{ stat: 'atk', stages: -1, target: 'target' }, { stat: 'spa', stages: -1, target: 'target' }],
    });
  });

  test('reads no rate from dashes, and the Standard share of damage or HP', () => {
    expect(read('Damages the user by 1/3rd of the damage inflicted', '-- %')).toEqual({ key: 'mudslap', statuses: [], stats: [], shares: [33], strongShares: [] });
    expect(read('Restores HP by 50% (100% Strong)<br />User is Drowsy', '-- %')).toEqual({ key: 'mudslap', statuses: ['drowsy'], stats: [], shares: [50], strongShares: [100] });
    expect(read('Primes the user to do 50% more damage during the next 5 turns', '100 %').shares).toEqual([]);
  });

  test('reads the turns of each style after the rate', () => {
    expect(read('Raises it', '100 %<br /><div><b>Stat Effect Turn Duration</b><br />Standard: 5 Turns<br />Agile: 4 Turns<br />Strong: 7 Turns</div>').turns).toEqual({ standard: 5, agile: 4, strong: 7 });
  });

  test('reads the Strong style critical hit rate, where the Arceus block gives one', () => {
    const effect = (rate: string) => parseArceusMoveEffect(`<a name="legendsdetails"></a><b>Base Critical Hit Rate</b></td></tr><tr><td class="cen">${rate}</td></tr><tr><td>Secondary Effect:</td></tr><tr><td colspan="2" class="fooinfo">High critical hit ratio</td><td class="cen">-- %</td></tr>`, 'w', 'x');
    expect(effect('12.5%<br />Strong: 50%').strongCrit).toBe(50);
    expect(effect('4.17%').strongCrit).toBeUndefined();
  });

  test('fails on a page without the two cells', () => {
    expect(() => parseArceusMoveEffect('<a name="legendsdetails"></a>', 'w', 'x')).toThrow('has no effect and effect rate cells');
  });
});

describe('checkArceusStyleValues', () => {
  test('fails a style value with no top-level one, turns with no effect and two HP cuts', () => {
    const cut = { target: 'user', fraction: [1, 2], of: 'max' };
    const move = { history: { 'legends-arceus': { hpCut: [cut, cut], styles: { critRatio: { strong: 3 }, drain: { agile: [1, 2] }, chance: { agile: 1 }, turns: { standard: 3, agile: 2, strong: 4 } } } } } as unknown as Move;
    expect(checkArceusStyleValues({ x: move }).map(f => f.message)).toEqual([
      'x: styles.drain with no drain', 'x: styles.critRatio with no critRatio', 'x: styles.chance with no chance', 'x: styles.turns with no stat change or status', 'x: more than one hpCut entry',
    ]);
  });
});
