import { describe, expect, test } from 'bun:test';
import { BDSP_PAGE_TITLES, BDSP_PAGES, bdspPageId, extractBdsp, type BdspExtract } from '../../scripts/history/bdspExtract';
import { BULBAPEDIA_PAGES, proseProblems } from '../../scripts/history/bulbapediaSource';

const page = (lines: string[]) => ['==Generation VIII==', '===Pokémon Brilliant Diamond and Shining Pearl===', ...lines].join('\n');

describe('bdspPageId', () => {
  test('is the lowercase title with letters and digits and single hyphens', () => {
    expect(bdspPageId('Sinnoh Route 201')).toBe('bdsp-sinnoh-route-201');
    expect(bdspPageId('Pokémon League (Sinnoh)')).toBe('bdsp-pokemon-league-sinnoh');
    expect(bdspPageId('Still-Water Cavern')).toBe('bdsp-still-water-cavern');
  });
  test('the 88 pages are all in the build with distinct ids', () => {
    expect(BDSP_PAGE_TITLES).toHaveLength(88);
    expect(Object.keys(BDSP_PAGES)).toHaveLength(88);
    for (const id of Object.keys(BDSP_PAGES)) expect(BULBAPEDIA_PAGES[id]).toBe(BDSP_PAGES[id]);
  });
});

describe('extractBdsp', () => {
  test('reads the versions, method, level range and the three time rates', () => {
    const { rows } = extractBdsp(page([
      '{{Catch/entrybdsp|396|Starly|yes|yes|Grass|2-3|60%|60%|50%|type1=Normal|type2=Flying}}',
      '{{Catch/entrybdsp|399|Bidoof|yes|no|Grass|2|all=10%|type1=Normal}}',
    ]), 'test');
    expect(rows).toEqual([
      { section: '', dex: 396, form: '', versions: 'both', method: 'Grass', min: 2, max: 3, list: false, rates: [60, 60, 50], other: '' },
      { section: '', dex: 399, form: '', versions: 'bd', method: 'Grass', min: 2, max: 2, list: false, rates: [10], other: '' },
    ]);
  });

  test('keeps the headings below the game heading as the section and drops a parenthesis', () => {
    const { rows } = extractBdsp([
      '==Generation VIII==', '===Pokémon Brilliant Diamond and Shining Pearl===', '====Interior====', '=====B1F (left)=====',
      '{{Catch/entrybdsp|41|Zubat|no|yes|Cave|5, 7|all=30%}}',
    ].join('\n'), 'test');
    expect(rows[0]).toMatchObject({ section: 'Interior > B1F', versions: 'sp', min: 5, max: 7, list: true, rates: [30] });
  });

  test('keeps a rate that is no whole percent, and a letter after the number as the form', () => {
    const { rows } = extractBdsp(page(['{{Catch/entrybdsp|201A|Unown|yes|yes|Cave|3/32|all=3/32}}', '{{Catch/entrybdsp|8|Wartortle|yes|yes|Swarm|10|all=5.5%}}']), 'test');
    expect(rows[0]).toMatchObject({ dex: 201, form: 'A', rates: [], other: '3/32' });
    expect(rows[1]).toMatchObject({ rates: [], other: '5.5%' });
  });

  test('keeps the last catch/div label above a row as its list, until the next heading', () => {
    const { rows } = extractBdsp([
      '==Generation VIII==', '=====Changing Pokémon=====',
      '{{Catch/entrybdsp|055|Golduck|yes|yes|Grass|22, 24, 26|all=3/32|type1=Water}}',
      '{{catch/div|marsh|Pre–National Pokédex only}}',
      '{{Catch/entrybdsp|183|Marill|yes|yes|Grass|22, 24, 26|all=1/32|type1=Water}}',
      '{{catch/footer|marsh}}', '=====Next=====',
      '{{Catch/entrybdsp|194|Wooper|yes|yes|Grass|22|all=2%|type1=Water}}',
    ].join('\n'), 'test');
    expect(rows.map(r => r.div)).toEqual([undefined, 'prenational-pokedex-only', undefined]);
  });

  test('a label with a coloured name inside it keeps the name', () => {
    const { rows } = extractBdsp([
      '==Generation VIII==', '{{catch/div|cave|Fewer than 10 {{pcolor|Unown|000}}}}', '{{Catch/entrybdsp|74|Geodude|yes|yes|Cave|22|all=95%}}',
      '{{catch/div|cave|26 or more {{pcolor|Unown|000}}}}', '{{Catch/entrybdsp|74|Geodude|yes|yes|Cave|22|all=95%}}',
    ].join('\n'), 'test');
    expect(rows.map(r => r.div)).toEqual(['fewer-than-10-unown', '26-or-more-unown']);
  });

  test('only the pages whose catch/div labels the build reads are at version 2', () => {
    expect(Object.entries(BDSP_PAGES).filter(([, p]) => p.version === 2).map(([id]) => id).sort()).toEqual(
      ['bdsp-great-marsh', 'bdsp-honey-tree', 'bdsp-maniac-tunnel', 'bdsp-oreburgh-mine', 'bdsp-snowpoint-temple', 'bdsp-solaceon-ruins'],
    );
  });

  test('a page whose labels the build does not read leaves them out of its extract', () => {
    const wikitext = ['==Generation VIII==', '{{catch/div|cave|After obtaining the National Pokédex and more}}', '{{Catch/entrybdsp|74|Geodude|yes|yes|Cave|16-63|all=Varies}}'].join('\n');
    const { rows } = BDSP_PAGES['bdsp-lake-verity']!.extract(wikitext, 'test') as BdspExtract;
    expect(rows).toHaveLength(1);
    expect(rows[0]).not.toHaveProperty('div');
  });

  test('a Grand Underground page has its rows under the Pokémon heading', () => {
    const { rows } = extractBdsp(['==Pokémon==', '===Visible Encounters===', '{{Catch/entrybdsp|74|Geodude|yes|yes|Cave|16-63|all=Varies}}'].join('\n'), 'test');
    expect(rows[0]).toMatchObject({ section: 'Visible Encounters', other: 'Varies' });
  });

  test('refuses a row outside the section, a row in neither game and a page with no row', () => {
    expect(() => extractBdsp('{{Catch/entrybdsp|1|A|yes|yes|Grass|2|all=1%}}\n==Generation VIII==', 'test')).toThrow('outside');
    expect(() => extractBdsp(page(['{{Catch/entrybdsp|1|A|no|no|Grass|2|all=1%}}']), 'test')).toThrow('neither game');
    expect(() => extractBdsp(page([]), 'test')).toThrow('no Brilliant Diamond');
  });

  test('the extract holds numbers and join keys only', () => {
    const { rows } = extractBdsp(page(['{{Catch/entrybdsp|396|Starly|yes|yes|Grass|2-3|60%|60%|50%}}']), 'test');
    expect(proseProblems(rows)).toEqual([]);
  });
});
