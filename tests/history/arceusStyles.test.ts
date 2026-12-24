import { describe, expect, test } from 'bun:test';
import { accuracyCell, powerCell, readStyles, timeCell, type ActionTimeRow, type ArceusMoveRow, type SerebiiStyleRow } from '../../scripts/history/arceusStyles';
import { extractActionTimes, extractArceusMoves } from '../../scripts/history/bulbapediaSource';
import { marker } from '../../scripts/history/markers';
import { arceusStyles } from '../../scripts/history/moveOverlays';
import { buildMoves as buildMoveHistory } from './fixture';
import { parseMasteryStyles } from '../../scripts/history/serebiiSource';

const row = (power: ArceusMoveRow['power'], accuracy: ArceusMoveRow['accuracy'], key = 'firepunch'): ArceusMoveRow => ({ key, read: true, statuses: [], fields: [], power, accuracy });
const speed = { agile: 0, standard: 0, strong: 5, target: 0, agileTarget: 3 };
const mastery = (agile: number, strong: number, strongAccuracy: number, key = 'firepunch'): SerebiiStyleRow => ({ key, power: { agile, strong, strongAccuracy }, speed });
const time = (key = 'firepunch', user: ActionTimeRow['user'] = [0, 0, 5], target: ActionTimeRow['target'] = [0, 3]): ActionTimeRow => ({ key, user, target });
const actionTime = { user: { standard: 0, agile: 0, strong: 5 }, target: { standard: 0, agile: 3 } };

describe('the cells', () => {
  test('a power cell is digits or a dash, an accuracy cell digits and a percent sign or a dash', () => {
    expect(powerCell('75', 'p')).toBe(75);
    expect(powerCell('—', 'p')).toBeNull();
    expect(accuracyCell('100%', 'p')).toBe(100);
    expect(accuracyCell('—', 'p')).toBeNull();
    expect(timeCell('-4', 'p')).toBe(-4);
    expect(() => timeCell('—', 'p')).toThrow('the action time cell');
    expect(() => powerCell('75*', 'p')).toThrow('the power cell');
    expect(() => accuracyCell('100', 'p')).toThrow('the accuracy cell');
  });
});

describe('readStyles', () => {
  test('Fire Punch ships the Agile power and the Strong power and accuracy', () => {
    expect(readStyles(row([75, 60, 90], [100, 100]), mastery(60, 90, 100), { power: 75, accuracy: 100 }, time()))
      .toEqual({ styles: { agile: { power: 60 }, strong: { power: 90, accuracy: 100 }, actionTime } });
  });
  test('a move with no Serebii power table has its Strong accuracy from Bulbapedia alone, and one with no target values ships no target action time', () => {
    const status: SerebiiStyleRow = { key: 'poisonpowder', speed: { agile: -3, standard: -2, strong: 5 } };
    expect(readStyles(row([null, null, null], [80, 100], 'poisonpowder'), status, { accuracy: 80 }, time('poisonpowder', [-2, -3, 5], [0, 0])))
      .toEqual({ styles: { strong: { accuracy: 100 }, actionTime: { user: { standard: -2, agile: -3, strong: 5 } } } });
  });
  test('a move that never misses ships `always` for the Strong accuracy only where it differs', () => {
    expect(readStyles(row([60, 50, 70], [null, null], 'swift'), mastery(50, 70, 101, 'swift'), { power: 60, accuracy: 'always' }, time('swift')))
      .toEqual({ styles: { agile: { power: 50 }, strong: { power: 70, accuracy: 'always' }, actionTime } });
  });
  test('a move with no power or accuracy value ships only its action time', () => {
    const status: SerebiiStyleRow = { key: 'swordsdance', speed: { agile: -4, standard: -3, strong: 5 } };
    expect(readStyles(row([null, null, null], [null, null], 'swordsdance'), status, { accuracy: 'always' }, time('swordsdance', [-3, -4, 5], [0, 0])))
      .toEqual({ styles: { actionTime: { user: { standard: -3, agile: -4, strong: 5 } } } });
  });
  test('a Strong accuracy of 0 on Serebii is no value and is skipped', () => {
    expect(readStyles(row([50, 40, 60], [100, 100], 'struggle'), mastery(40, 60, 0, 'struggle'), { power: 50, accuracy: 100 }, time('struggle')))
      .toEqual({ styles: { agile: { power: 40 }, strong: { power: 60, accuracy: 100 }, actionTime } });
  });
  test('every disagreement is a conflict', () => {
    const r = row([75, 60, 90], [100, 100]);
    expect(readStyles(undefined, undefined, { power: 75, accuracy: 100 }).conflict).toContain('no row');
    expect(readStyles(r, mastery(60, 90, 100), { power: 80, accuracy: 100 }).conflict).toContain('Standard power');
    expect(readStyles(r, mastery(60, 90, 100), { power: 75, accuracy: 90 }).conflict).toContain('Standard accuracy');
    expect(readStyles(r, mastery(65, 90, 100), { power: 75, accuracy: 100 }).conflict).toContain('Agile power');
    expect(readStyles(r, mastery(60, 95, 100), { power: 75, accuracy: 100 }).conflict).toContain('Strong power');
    expect(readStyles(r, mastery(60, 90, 90), { power: 75, accuracy: 100 }).conflict).toContain('Strong accuracy');
  });
  test('every action time disagreement is a conflict', () => {
    const r = row([75, 60, 90], [100, 100]);
    const read = (m: SerebiiStyleRow | undefined, t: ActionTimeRow | undefined) => readStyles(r, m, { power: 75, accuracy: 100 }, t).conflict;
    expect(read(mastery(60, 90, 100), undefined)).toContain('no action time row');
    expect(read({ ...mastery(60, 90, 100), speed: undefined }, time())).toContain('no Speed Value table');
    expect(read(mastery(60, 90, 100), time('firepunch', [0, 1, 5]))).toContain('action time 0, 1, 5 on Bulbapedia');
    expect(read(mastery(60, 90, 100), time('firepunch', [0, 0, 5], [1, 3]))).toContain('target action time 1, 3 on Bulbapedia, 0, 3');
    const noTarget = { ...mastery(60, 90, 100), speed: { agile: 0, standard: 0, strong: 5 } };
    expect(read(noTarget, time())).toContain('on Bulbapedia, none on Serebii');
  });
});

describe('parseMasteryStyles', () => {
  const entry = (slug: string, values: string[]) =>
    `<tr><td class="fooinfo"><a href="/attackdex-swsh/${slug}.shtml">Name</a></td></tr><tr><td><table><tr><td class="fooevo" colspan="10">Power & Accuracy</td></tr><tr>${['Agile Power', 'Std Power', 'Strong Power', 'Std Accuracy', 'Strong Accuracy'].map(h => `<td class="fooevo">${h}</td>`).join('')}</tr><tr>${values.map(v => `<td class="cen">${v}</td>`).join('')}</tr></table></td></tr>`;
  const speedTable = (heads: string[], values: string[]) =>
    `<table><tr><td class="fooevo" colspan="10">Speed Value</td></tr><tr>${heads.map(h => `<td class="fooevo">${h}</td>`).join('')}</tr><tr>${values.map(v => `<td class="cen">${v}</td>`).join('')}</tr></table>`;
  const FIVE = ['Agile Speed', 'Std Speed', 'Strong Speed', 'Target Speed', 'Agile Target Speed'];
  const block = (slug: string, tables: string) => `<tr><td class="fooinfo"><a href="/attackdex-swsh/${slug}.shtml">Name</a></td></tr><tr><td>${tables}</td></tr>`;
  test('reads the Agile and Strong power and the Strong accuracy, and skips an entry with no table', () => {
    const html = `<table>${entry('firepunch', ['60', '75', '90', '100', '100'])}<tr><td class="fooinfo"><a href="/attackdex-swsh/swordsdance.shtml">Swords Dance</a></td></tr></table>`;
    expect(parseMasteryStyles(html, 'p')).toEqual([{ key: 'firepunch', power: { agile: 60, strong: 90, strongAccuracy: 100 } }]);
  });
  test('reads the Speed Value table with and without target values, signed', () => {
    const html = `<table>${block('firepunch', speedTable(FIVE, ['0', '0', '5', '0', '3']))}${block('swordsdance', speedTable(FIVE.slice(0, 3), ['-4', '-3', '5']))}</table>`;
    expect(parseMasteryStyles(html, 'p')).toEqual([
      { key: 'firepunch', speed: { agile: 0, standard: 0, strong: 5, target: 0, agileTarget: 3 } },
      { key: 'swordsdance', speed: { agile: -4, standard: -3, strong: 5 } },
    ]);
  });
  test('refuses a changed Speed Value table', () => {
    expect(() => parseMasteryStyles(`<table>${block('a', speedTable(FIVE.slice(0, 4), ['0', '0', '5', '0']))}</table>`, 'p')).toThrow('Speed Value table reads');
    expect(() => parseMasteryStyles(`<table>${block('a', speedTable(FIVE.slice(0, 3), ['0', '0']))}</table>`, 'p')).toThrow('Speed Value table has 2 values');
    expect(() => parseMasteryStyles(`<table>${block('a', speedTable(FIVE.slice(0, 3), ['0', 'x', '5']))}</table>`, 'p')).toThrow('outside -255 to 255');
  });
  test('refuses a changed table and a repeated move', () => {
    expect(() => parseMasteryStyles(`<table>${entry('a', ['1', '2', '3', '4'])}</table>`, 'p')).toThrow('Power & Accuracy table reads');
    expect(() => parseMasteryStyles(`<table>${entry('a', ['1', '2', '3', '4', '5'])}${entry('a', ['1', '2', '3', '4', '5'])}</table>`, 'p')).toThrow('lists a move twice');
  });
});

describe('extractArceusMoves', () => {
  test('keeps the power and accuracy cells, a dash as null', () => {
    const one = (n: string, p: string[], a: string[]) => `\n|-style='background:#fff;'\n| 7\n| {{m|${n}}}\n{{typetable|Fire}}\n{{statustable|Physical}}\n| 10\n| ${p.join('\n| ')}\n| ${a.join('\n| ')}\n| A [[punch]].`;
    const wikitext = Array.from({ length: 99 }, (_, i) => one(`Move ${i}`, ['40', '30', '50'], ['100%', '100%'])).join('') + one('Swift', ['60', '—', '70'], ['—', '—']);
    const out = extractArceusMoves(wikitext, 't');
    expect(out[0]).toMatchObject({ power: [40, 30, 50], accuracy: [100, 100] });
    expect(out[99]).toMatchObject({ key: 'swift', power: [60, null, 70], accuracy: [null, null] });
  });
});

describe('extractActionTimes', () => {
  test('keeps the five action time cells of each move, signed', () => {
    const one = (n: string, cells: string[]) => `\n|-style='background-color:#fff; text-align:right;'\n| style='text-align:left;' | {{m|${n}}}\n{{typetable|Normal}}\n{{statustable|Status}}\n| ${cells.join('\n| ')}`;
    const wikitext = Array.from({ length: 99 }, (_, i) => one(`Move ${i}`, ['0', '0', '5', '0', '3'])).join('') + one('Swords Dance', ['-3', '-4', '5', '0', '0']);
    const out = extractActionTimes(wikitext, 't');
    expect(out[0]).toEqual({ key: 'move0', user: [0, 0, 5], target: [0, 3] });
    expect(out[99]).toEqual({ key: 'swordsdance', user: [-3, -4, 5], target: [0, 0] });
  });
  test('refuses a short list, a move with the wrong number of cells and a repeated move', () => {
    expect(() => extractActionTimes("\n|-\n| {{m|Swords Dance}}\n| 0", 't')).toThrow('has 2 cells, not 6');
    expect(() => extractActionTimes('', 't')).toThrow('0 move rows read');
  });
});

describe('the Legends: Arceus overlay', () => {
  const move = { id: 'fire-punch', name: 'Fire Punch', num: 7, type: 'fire', category: 'physical', power: 75, accuracy: 100, pp: 15, priority: 0, target: 'normal', flags: [] };
  const run = (b: ArceusMoveRow | undefined, s: SerebiiStyleRow | undefined, times = true, power = 75) => {
    const serebii = { data: { arceus: { effects: [] } }, arceus: () => ({ power, accuracy: 100 }), arceusCrit: () => undefined, styleRow: () => s, effectRow: () => undefined } as never;
    return buildMoveHistory({
      moves: { 'fire-punch': move as never }, groups: ['legends-arceus', 'sword-shield'], rosters: {}, resolved: undefined, effects: () => ({ flags: [] }), redacted: () => false,
      serebii, bulbapedia: b ? ({ extracts: { 'legends-arceus-moves': [b], 'action-speed': times ? [time()] : [] } } as never) : undefined,
    })['fire-punch']!.history as Record<string, Record<string, unknown> | undefined>;
  };
  test('ships the styles in the Arceus overlay and in no other group', () => {
    const history = run(row([75, 60, 90], [100, 100]), mastery(60, 90, 100));
    expect(history['legends-arceus']!.styles).toEqual({ agile: { power: 60 }, strong: { power: 90, accuracy: 100 }, actionTime });
    expect(history['sword-shield']?.styles).toBeUndefined();
  });
  test('marks the styles no-source where a source disagrees or Bulbapedia has no row', () => {
    expect(run(row([75, 60, 90], [100, 100]), mastery(61, 90, 100))['legends-arceus']!.styles).toEqual(marker('no-source'));
    expect(run(undefined, mastery(60, 90, 100))['legends-arceus']!.styles).toEqual(marker('no-source'));
  });
  test('marks the styles no-source where Bulbapedia lists no action time row', () => {
    expect(run(row([75, 60, 90], [100, 100]), mastery(60, 90, 100), false)['legends-arceus']!.styles).toEqual(marker('no-source'));
  });
  test('ships only the action time where the move has no other style value', () => {
    expect(run(row([75, null, null], [100, 100]), mastery(0, 0, 0))['legends-arceus']!.styles).toEqual({ actionTime });
  });
  test('a damaging move with no Serebii mastery row is a conflict, not unchecked Bulbapedia values', () => {
    expect(readStyles(row([75, 60, 90], [100, 100]), undefined, { power: 75, accuracy: 100 }).conflict).toContain('no Power & Accuracy table');
  });
  test('arceusStyles conflicts when no Serebii row fits the shipped move', () => {
    const serebii = { arceus: () => undefined, styleRow: () => undefined } as never;
    expect(arceusStyles(serebii, undefined, 'fire-punch', {}).conflict).toContain('no Serebii row');
  });
});
