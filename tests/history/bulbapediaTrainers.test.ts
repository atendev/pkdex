import { describe, expect, test } from 'bun:test';
import { cell, extractTrainers } from '../../scripts/history/bulbapediaTrainers';

describe('Bulbapedia trainer pages', () => {
  test('a location row keeps the headings it stands under and each difficulty value', () => {
    const page = extractTrainers(`==Trainers==
===Pokémon Black 2 and White 2===
{{Trainerentry|Spr B2W2 Biker.png|Biker|Zeke|{{tt|1376|1248 in Easy Mode, 1504 in Challenge Mode}}|1|624|Pawniard|♂|{{tt|43|39 in Easy Mode, 47 in Challenge Mode}}|None|36=キョウジ|37=Kyōji}}`);
    expect(page.blocks).toEqual([{
      kind: 'row', headings: ['Trainers', 'Pokémon Black 2 and White 2'],
      trainers: [{
        class: 'Biker', name: 'Zeke', prize: [{ v: '1376', note: '1248 in Easy Mode, 1504 in Challenge Mod' }],
        mons: [{ dex: '624', gender: [{ v: '♂' }], level: [{ v: '43', note: '39 in Easy Mode, 47 in Challenge Mode' }] }],
      }],
    }]);
  });

  test('a row may leave out its last item', () => {
    const page = extractTrainers('{{trainerentry|a.png|Beauty|Thalia|2720|2|320|Wailmer|♀|34||116|Horsea|♀|34|36=x}}');
    expect(page.blocks[0]!.trainers[0]!.mons.map(m => m.dex)).toEqual(['320', '116']);
  });

  test('a team block reads until Party/end, two people apart at Party/2/div', () => {
    const page = extractTrainers(`{{Party/2
|class=Leader|name=Tate|class2=Leader|name2=Liza|prize={{pdollar}}5000|game=E}}
{{Pokémon|ndex=0337|level=41|ability=Levitate|move1=Psychic}}
{{Party/2/div}}
{{Pokémon|ndex=0338|level=42|held=Sitrus Berry}}
{{Party/end}}`);
    expect(page.blocks[0]!.trainers.map(t => [t.name, t.mons.map(m => m.dex)])).toEqual([['Tate', ['337']], ['Liza', ['338']]]);
    expect(page.blocks[0]!.trainers[0]!.prize).toEqual([{ v: '5000' }]);
  });

  test('a block that cannot be read is counted, never dropped silently', () => {
    const page = extractTrainers('{{Party|name=A}}\n{{lop/facility|065}}\n{{Party/end}}\n{{trainerentry|a.png|B|C|10}}');
    expect(page.blocks).toEqual([]);
    expect(page.skipped).toEqual({ 'team without Pokémon': 1, 'row without a Pokémon count': 1 });
  });

  test('a split cell is one value for each side, and N/A is one value', () => {
    expect(cell('{{tt|36|Second rematch}}/{{tt|38|Third rematch}}')).toEqual([{ v: '36', note: 'Second rematch' }, { v: '38', note: 'Third rematch' }]);
    expect(cell('Darin{{sup/2|C}}')).toEqual([{ v: 'Darin', note: 'C' }]);
    expect(cell('{{pdollar}}N/A')).toEqual([{ v: 'NA' }]);
    expect(cell('512<br><small>After the fight</small>')).toEqual([{ v: '512', note: 'After the fight' }]);
  });
});

test('reads the Eevee of a caption, not the setting after it', () => {
  const [block] = extractTrainers('{{Party|name=Blue|caption={{BlueEevee|Vaporeon|evolved=no}}}}{{Pokémon|ndex=0133}}{{Party/end}}').blocks;
  expect(block!.caption).toBe('Vaporeon');
});

test("leaves a link's qualifier out of a name and class", () => {
  const [block] = extractTrainers('{{Trainerentry|x.png|Team Rocket (Trainer class)|[[Silver (game)]]|{{PDollar}}100|1|023|Ekans|M|5|None}}').blocks;
  expect(block!.trainers[0]).toMatchObject({ class: 'Team Rocket', name: 'Silver' });
});

test('leaves a footnote out of a name, a prize and a level', () => {
  const [block] = extractTrainers('{{Trainerentry|x.png|Tuber|Gwen<ref name="a">Named [[Gwen]] in {{g|Ruby}}.</ref>|108<ref name="a"/>|1|183|Marill|F|27<ref>Seen</ref>|None}}').blocks;
  expect(block!.trainers[0]).toEqual({ class: 'Tuber', name: 'Gwen', prize: [{ v: '108' }], mons: [{ dex: '183', gender: [{ v: 'F' }], level: [{ v: '27' }] }] });
});

test('marks the rows under a Rematch divider, up to the next divider with words or the end of the table', () => {
  const row = (name: string) => `{{trainerentry|x.png|Lass|${name}|96|1|270|Lotad|F|6|None}}`;
  const { blocks } = extractTrainers(['{{trainerheader|land}}', row('A'), '{{trainerdiv|land|Rematch}}', row('B'), '{{trainerdiv|land}}', row('C'), '{{trainerdiv|land|North side}}', row('D'),
    '{{trainerdiv|land|Rematch}}', row('E'), '{{trainerfooter|land}}', row('F')].join('\n'));
  expect(blocks.map(b => [b.trainers[0]!.name, b.rematch])).toEqual([['A', undefined], ['B', true], ['C', true], ['D', undefined], ['E', true], ['F', undefined]]);
});

test('keeps every note of a value, and reads a name for each game as a person for each', () => {
  expect(cell('240{{tt|*|First rematch}}{{tt|*|Unused}}')).toEqual([{ v: '240', note: 'First rematch' }, { v: '240', note: 'Unused' }]);
  const { blocks } = extractTrainers('{{Trainerentry|x.png|Battle Girl|Jill{{sup/3|RuSa}}/Paula{{sup/3|E}}|648|1|286|Breloom|F|27|None}}');
  expect(blocks.map(b => [b.trainers[0]!.name, b.trainers[0]!.notes])).toEqual([['Jill', ['RuSa']], ['Paula', ['E']]]);
});
