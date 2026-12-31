import { describe, expect, test } from 'bun:test';
import { extractAbilityRows, extractEntryRows } from '../../scripts/history/bulbapediaText';

describe('Bulbapedia description templates', () => {
  test('a movedescentry row gives its text to each game it names', () => {
    const page = `{{movedescentry|{{gameabbrev6|XY}}{{gameabbrev6|ORAS}}|A [[fire]] attack<br>on the {{type|Grass}} target.}}`;
    expect(extractEntryRows(page, 'x')).toEqual([
      { group: 'x-y', text: 'A fire attack on the Grass target.' },
      { group: 'omega-ruby-alpha-sapphire', text: 'A fire attack on the Grass target.' },
    ]);
  });

  test('a shared page is read by entry, by labelled line, and with a DLC group in place of the coded one', () => {
    const page = `{{movedescentry|{{gameabbrev9|ZA}}|'''Level 1''': One.<br>'''Level 2''': Two.}}{{Movedescentry|{{gameabbrev9|ZA}}|Other.}}`;
    expect(extractEntryRows(page, 'x', { row: 0, form: 'Level 2' })).toEqual([{ group: 'legends-za', text: 'Two.' }]);
    expect(extractEntryRows(page, 'x', { row: 1, group: 'mega-dimension' })).toEqual([{ group: 'mega-dimension', text: 'Other.' }]);
    expect(() => extractEntryRows(page, 'x', { form: 'Level 3' })).toThrow('no line for Level 3');
  });

  test('an entry the wiki nests inside another is read on its own', () => {
    const page = `{{movedescentry|{{gameabbrev9|SV}}|One.\n{{movedescentry|{{gameabbrevss|CHP}}|Two.}}\n}}`;
    expect(extractEntryRows(page, 'x')).toEqual([
      { group: 'scarlet-violet', text: 'One.' },
      { group: 'champions', text: 'Two.' },
    ]);
  });

  test('a word marked by version inside a sentence is picked by the entry', () => {
    const page = "{{movedescentry|{{gameabbrev7|PE}}|[[Partner (a)|Pikachu]]{{sup/7|P}}/[[Partner (b)|Eevee]]{{sup/7|E}}'s footprints.}}";
    expect(extractEntryRows(page, 'x', { word: 'Eevee' })).toEqual([{ group: 'lets-go-pikachu-lets-go-eevee', text: "Eevee's footprints." }]);
    expect(() => extractEntryRows(page, 'x', { word: 'Mew' })).toThrow('no word Mew');
  });

  test('the TM text after the description is left out', () => {
    const page = `{{movedescentry|{{gameabbrev3|E}}|A hit.<br>{{tt|*|TM}}A TM.}}`;
    expect(extractEntryRows(page, 'x')).toEqual([{ group: 'emerald', text: 'A hit.' }]);
  });

  test('a game code with no version group is an error', () => {
    expect(() => extractEntryRows('{{movedescentry|{{gameabbrev9|New}}|Text.}}', 'x')).toThrow('no version group for the game code New');
  });

  test('markup it cannot read is an error', () => {
    expect(() => extractEntryRows('{{movedescentry|{{gameabbrev9|SV}}|{{unknown}}}}', 'x')).toThrow('unread markup');
  });

  test('an ability page gives one row per generation, and Champions its own', () => {
    const page = `{{AbilityInfobox/desc|III|Boosts it.}}{{AbilityInfobox/desc/Champions|Raises it.}}`;
    expect(extractAbilityRows(page, 'x')).toEqual([
      { group: 'champions', text: 'Raises it.' },
      { generation: 3, text: 'Boosts it.' },
    ]);
  });
});

describe('texts marked by game', () => {
  test('each marked text goes to the version groups its marks name', () => {
    const page = '{{AbilityInfobox/desc|III|Burns the foe.{{sup/3|RS}}<br>Burns the target.{{sup/ss|Colo}}{{sup/ss|XD}}}}';
    expect(extractAbilityRows(page, 'x')).toEqual([
      { group: 'ruby-sapphire', text: 'Burns the foe.' },
      { group: 'colosseum', text: 'Burns the target.' },
      { group: 'xd', text: 'Burns the target.' },
    ]);
  });

  test('a mark inside a sentence is an error', () => {
    expect(() => extractEntryRows("{{movedescentry|{{gameabbrev7|PE}}|Pikachu{{sup/7|P}}/Eevee's footprints.}}", 'x')).toThrow('unread markup');
  });
});
