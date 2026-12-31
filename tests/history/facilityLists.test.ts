import { describe, expect, test } from 'bun:test';
import { facilityApprentices, facilityBlocks, facilityRows, facilityTables } from '../../scripts/history/bulbapediaFacilityLists';

describe('facility lists', () => {
  test('reads a set with its headings, leaving out named arguments', () => {
    const rows = facilityRows(`==Group 1==
{{lop/facility|game=3|066|Machop|Black Belt|itemlink=Black Belt (item)|Focus Energy|Normal|Vital Throw|Fighting|||||Adamant||255||||255}}`, 'test');
    expect(rows).toEqual([{
      under: ['Group 1'], dex: '066', name: 'Machop', item: 'Black Belt', moves: ['Focus Energy', 'Vital Throw'], nature: 'Adamant',
      evs: [null, 255, null, null, null, 255],
    }]);
  });

  test('reads the layouts with finished stats and with effort levels', () => {
    const [bdsp] = facilityRows('{{Lop/facility8|308|Medicham|Pure Power|Salac Berry|Endure|Normal|||||||136|112|95|58|95|145}}', 'test');
    expect(bdsp).toMatchObject({ ability: 'Pure Power', item: 'Salac Berry', moves: ['Endure'], stats: [136, 112, 95, 58, 95, 145] });
    const [la] = facilityRows('{{lop/facilityLA|157H|Typhlosion|80|Shadow Ball|Ghost|||||||Serious|||3||||master1=yes}}', 'test');
    expect(la).toMatchObject({ dex: '157H', level: '80', moves: ['Shadow Ball'], nature: 'Serious', effort: [null, null, 3, null, null, null] });
  });

  test('keeps an empty item apart from a layout with no item', () => {
    expect(facilityRows('{{lop/facility|game=3|267|Beautifly||Gust|Flying|||||||Modest||||255||255}}', 'test')[0]!.item).toBe('');
    expect(facilityBlocks('===Level 50===\n{{Pokémon|ndex=0336|pokemon=Seviper|level=46|move1=Toxic}}', 'test')).toEqual([
      { under: ['Level 50'], dex: '0336', name: 'Seviper', level: '46', moves: ['Toxic'] },
    ]);
  });

  test('refuses a short row', () => {
    expect(() => facilityRows('{{lop/facility|001|Bulbasaur}}', 'test')).toThrow('2 cells');
  });
});

describe('facility trainer tables', () => {
  test('reads ticks written as header cells, and labels each column from the header', () => {
    const [table] = facilityTables(`{|
! rowspan=2 | #
! rowspan=2 | Name
! colspan=2 | Consecutive Battle No.
|-
! width=30 | 1-7
! width=30 | 50+
|-
|001
|{{tc|Youngster}} [[List of Trainers/Youngster#Jim|Jim]]
! style=background:#fff | ✔
|
|-
|}`);
    expect(table!.columns).toEqual(['#', 'Name', '1-7', '50+']);
    expect(table!.rows).toEqual([{ cells: ['001', 'Youngster Jim', '✔', ''], anchors: [undefined, 'Jim', undefined, undefined] }]);
  });
});

describe('apprentice boxes', () => {
  test('reads the class, the name and the numbers', () => {
    expect(facilityApprentices(`{| class="roundtable"
! colspan=2 style="x" | [[File:Spr.png]]<br>Bug Catcher<br>Alann
|-
| {{MSP/3|127|Pinsir}} || {{p|Pinsir}}
|}`)).toEqual([{ class: 'Bug Catcher', name: 'Alann', dex: ['127'] }]);
  });
});

describe('wild levels and shared headings', () => {
  test('reads each level with how far below the player it is', () => {
    const [block] = facilityBlocks("{{Pokémon|ndex=0336|pokemon=Seviper|level = {{tt|30-40|Level 50}}, {{tt|40-90|Open Level, between 20 and 10 lower than the level of the player's highest leveled Pokémon, but no lower than 60}}}}", 'test');
    expect(block!.levels).toEqual([{ shown: '30-40' }, { shown: '40-90', below: { min: 10, max: 20, floor: 60 } }]);
  });

  test('names the trainers a heading lists', () => {
    const [row] = facilityRows('===Abby and Gretel{{anchor|Abby}}{{anchor|Gretel}}===\n{{lop/facility|game=3|267|Beautifly||Gust|Flying|||||||Modest||||255||255}}', 'test');
    expect(row).toMatchObject({ under: [], trainers: ['Abby', 'Gretel'] });
  });
});
