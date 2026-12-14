import { describe, expect, test } from 'bun:test';
import { accuracyCell, powerCell, readStyles, type ArceusMoveRow, type SerebiiStyleRow } from '../../scripts/history/arceusStyles';
import { extractArceusMoves } from '../../scripts/history/bulbapediaSource';
import { marker } from '../../scripts/history/markers';
import { arceusStyles, buildMoveHistory } from '../../scripts/history/moveOverlays';
import { parseMasteryStyles } from '../../scripts/history/serebiiSource';

const row = (power: ArceusMoveRow['power'], accuracy: ArceusMoveRow['accuracy'], key = 'firepunch'): ArceusMoveRow => ({ key, read: true, statuses: [], fields: [], power, accuracy });
const mastery = (agilePower: number, strongPower: number, strongAccuracy: number, key = 'firepunch'): SerebiiStyleRow => ({ key, agilePower, strongPower, strongAccuracy });

describe('the cells', () => {
  test('a power cell is digits or a dash, an accuracy cell digits and a percent sign or a dash', () => {
    expect(powerCell('75', 'p')).toBe(75);
    expect(powerCell('—', 'p')).toBeNull();
    expect(accuracyCell('100%', 'p')).toBe(100);
    expect(accuracyCell('—', 'p')).toBeNull();
    expect(() => powerCell('75*', 'p')).toThrow('the power cell');
    expect(() => accuracyCell('100', 'p')).toThrow('the accuracy cell');
  });
});

describe('readStyles', () => {
  test('Fire Punch ships the Agile power and the Strong power and accuracy', () => {
    expect(readStyles(row([75, 60, 90], [100, 100]), mastery(60, 90, 100), { power: 75, accuracy: 100 }))
      .toEqual({ styles: { agile: { power: 60 }, strong: { power: 90, accuracy: 100 } } });
  });
  test('a status move has its Strong accuracy from Bulbapedia alone', () => {
    expect(readStyles(row([null, null, null], [80, 100], 'poisonpowder'), undefined, { accuracy: 80 })).toEqual({ styles: { strong: { accuracy: 100 } } });
  });
  test('a move that never misses ships `always` for the Strong accuracy only where it differs', () => {
    expect(readStyles(row([60, 50, 70], [null, null], 'swift'), mastery(50, 70, 101, 'swift'), { power: 60, accuracy: 'always' }))
      .toEqual({ styles: { agile: { power: 50 }, strong: { power: 70, accuracy: 'always' } } });
  });
  test('a move with no style value ships none', () => {
    expect(readStyles(row([null, null, null], [null, null], 'swordsdance'), undefined, { accuracy: 'always' })).toEqual({});
  });
  test('a Strong accuracy of 0 on Serebii is no value and is skipped', () => {
    expect(readStyles(row([50, 40, 60], [100, 100], 'struggle'), mastery(40, 60, 0, 'struggle'), { power: 50, accuracy: 100 }))
      .toEqual({ styles: { agile: { power: 40 }, strong: { power: 60, accuracy: 100 } } });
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
});

describe('parseMasteryStyles', () => {
  const entry = (slug: string, values: string[]) =>
    `<tr><td class="fooinfo"><a href="/attackdex-swsh/${slug}.shtml">Name</a></td></tr><tr><td><table><tr><td class="fooevo" colspan="10">Power & Accuracy</td></tr><tr>${['Agile Power', 'Std Power', 'Strong Power', 'Std Accuracy', 'Strong Accuracy'].map(h => `<td class="fooevo">${h}</td>`).join('')}</tr><tr>${values.map(v => `<td class="cen">${v}</td>`).join('')}</tr></table></td></tr>`;
  test('reads the Agile and Strong power and the Strong accuracy, and skips an entry with no table', () => {
    const html = `<table>${entry('firepunch', ['60', '75', '90', '100', '100'])}<tr><td class="fooinfo"><a href="/attackdex-swsh/swordsdance.shtml">Swords Dance</a></td></tr></table>`;
    expect(parseMasteryStyles(html, 'p')).toEqual([{ key: 'firepunch', agilePower: 60, strongPower: 90, strongAccuracy: 100 }]);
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

describe('the Legends: Arceus overlay', () => {
  const move = { id: 'fire-punch', name: 'Fire Punch', num: 7, type: 'fire', category: 'physical', power: 75, accuracy: 100, pp: 15, priority: 0, target: 'normal', flags: [] };
  const run = (b: ArceusMoveRow | undefined, s: SerebiiStyleRow | undefined, power = 75) => {
    const serebii = { data: { arceus: { effects: [] } }, arceus: () => ({ power, accuracy: 100 }), arceusCrit: () => undefined, styleRow: () => s } as never;
    return buildMoveHistory({
      moves: { 'fire-punch': move as never }, groups: ['legends-arceus', 'sword-shield'], rosters: {}, resolved: undefined, effects: () => ({ flags: [] }), redacted: () => false,
      serebii, bulbapedia: b ? ({ extracts: { 'legends-arceus-moves': [b] } } as never) : undefined,
    })['fire-punch']!.history as Record<string, Record<string, unknown> | undefined>;
  };
  test('ships the styles in the Arceus overlay and in no other group', () => {
    const history = run(row([75, 60, 90], [100, 100]), mastery(60, 90, 100));
    expect(history['legends-arceus']!.styles).toEqual({ agile: { power: 60 }, strong: { power: 90, accuracy: 100 } });
    expect(history['sword-shield']?.styles).toBeUndefined();
  });
  test('marks the styles no-source where a source disagrees or Bulbapedia has no row', () => {
    expect(run(row([75, 60, 90], [100, 100]), mastery(61, 90, 100))['legends-arceus']!.styles).toEqual(marker('no-source'));
    expect(run(undefined, mastery(60, 90, 100))['legends-arceus']!.styles).toEqual(marker('no-source'));
  });
  test('leaves the field out where the move has no style value', () => {
    expect(run(row([75, null, null], [100, 100]), mastery(0, 0, 0))['legends-arceus']!.styles).toBeUndefined();
  });
  test('a damaging move with no Serebii mastery row is a conflict, not unchecked Bulbapedia values', () => {
    expect(readStyles(row([75, 60, 90], [100, 100]), undefined, { power: 75, accuracy: 100 }).conflict).toContain('no Power & Accuracy table');
  });
  test('arceusStyles conflicts when no Serebii row fits the shipped move', () => {
    const serebii = { arceus: () => undefined, styleRow: () => undefined } as never;
    expect(arceusStyles(serebii, undefined, 'fire-punch', {}).conflict).toContain('no Serebii row');
  });
});
