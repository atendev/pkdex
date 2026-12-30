import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildBerry, checkGrowthTimes, mutations } from '../../scripts/build/berries';
import { extractBerryPage } from '../../scripts/history/bulbapediaBerries';
import { NOTES } from '../../src/missing';

const noSource = { missing: 'no-source' as const, note: NOTES['no-source'] };

const KEE = extractBerryPage(`{{ItemInfobox/FlavorRow|VIII|30|30|10|10|10|-|bottom}}
{{BerryGrowth
|name=Kee
|growthXY=96|yieldXY=1-10|waterXY=0.2|weedXY=0.1|pestXY=1|pestXY_species=Combee
|growthORAS=48|yieldORAS=2-13
|growth7=72|yield7-1=2|yield7-2=5|yield7-3=8
}}`, 'Kee Berry');

describe('buildBerry', () => {
  for (const id of ['kee-berry', 'maranga-berry']) {
    test(`${id}: 96 hours in X and Y, 48 in ORAS, 72 in Generation 7, markers in BDSP`, () => {
      const hours = Object.fromEntries(buildBerry({ id, page: KEE }).growth!.map(r => [r.versionGroups[0], r.hours]));
      expect(hours).toEqual({ 'x-y': 96, 'omega-ruby-alpha-sapphire': 48, 'sun-moon': 72, 'brilliant-diamond-shining-pearl': noSource });
    });
  }

  test('a VIII flavor row is Sword and Shield, and BDSP gets markers', () => {
    expect(buildBerry({ id: 'kee-berry', page: KEE, curryRarity: 10 }).taste).toEqual([
      { versionGroups: ['brilliant-diamond-shining-pearl'], flavors: noSource, smoothness: noSource },
      { versionGroups: ['sword-shield'], flavors: { spicy: 30, dry: 30, sweet: 10, bitter: 10, sour: 10 } },
    ]);
  });

  test('Dream World takes 1.5 times the Generation 4 hours', () => {
    const page = extractBerryPage('{{BerryGrowth\n|growth4=16|yield4=2-5|drain4=15\n}}', 'Bluk Berry');
    expect(buildBerry({ id: 'bluk-berry', page }).growth![1]).toEqual({
      versionGroups: ['black-white', 'black-2-white-2'], place: 'dream-world', hours: 24, yield: noSource, soilDrying: { percent: 15, everyHours: 3 },
    });
  });

  test('a corrected yield fails the build once the page is fixed', () => {
    const page = extractBerryPage('{{BerryGrowth\n|growth8=16|yield8=2-5\n}}', 'Oran Berry');
    expect(() => buildBerry({ id: 'oran-berry', page, correction: { id: 'oran-berry', min: 2, max: 5, reason: 'x' } })).toThrow('remove its row');
  });
});

describe('mutations', () => {
  test('names the parents on the result', () => {
    const page = { flavorRows: [], mutation: { with: 'Pecha', into: 'Qualot' } };
    expect(mutations({ 'oran-berry': page })).toEqual({ 'qualot-berry': ['oran-berry', 'pecha-berry'] });
  });
});

describe('checkGrowthTimes', () => {
  const ids = Array.from({ length: 64 }, (_, i) => `b${i}-berry`);
  const pages = Object.fromEntries(ids.map(id => [id, { flavorRows: [], growth: { growth4: 16 } }]));
  const rows = [...ids.map(id => ({ id, growthTime: 4 })), { id: 'kee-berry', growthTime: 72 }, { id: 'maranga-berry', growthTime: 72 }];

  test('passes on 64 Berries and the two totals of 72', () => {
    expect(() => checkGrowthTimes(rows, pages)).not.toThrow();
  });

  test('fails when an exception is not exactly 72 or a Berry stops matching', () => {
    expect(() => checkGrowthTimes([...rows.slice(0, -1), { id: 'maranga-berry', growthTime: 18 }], pages)).toThrow('maranga-berry');
    expect(() => checkGrowthTimes(rows.slice(0, -1), pages)).toThrow('maranga-berry');
    expect(() => checkGrowthTimes([{ id: 'b0-berry', growthTime: 3 }, ...rows.slice(1)], pages)).toThrow('b0-berry');
  });
});

test('no Berry field is named growthTime or maxHarvest', async () => {
  expect(await Bun.file('api/pkdex.d.ts').text()).not.toMatch(/growthTime|maxHarvest/);
});

describe('the pages of the fixture', () => {
  const fixture = JSON.parse(gunzipSync(readFileSync('tests/fixtures/pipeline/bulbapedia.json.gz')).toString('utf-8')) as { extracts: { 'berry-pages': ({ title: string } & Parameters<typeof buildBerry>[0]['page'])[] } };
  const berry = (id: string, title: string) => buildBerry({ id, page: fixture.extracts['berry-pages'].find(p => p.title === title)! });

  test.each([['kee-berry', 'Kee Berry'], ['maranga-berry', 'Maranga Berry']])('%s: 96, 48 and 72 hours, and BDSP markers', (id, title) => {
    const { growth, taste } = berry(id, title);
    const hours = (group: string) => growth!.find(r => r.versionGroups.includes(group))!.hours;
    expect([hours('x-y'), hours('omega-ruby-alpha-sapphire'), hours('sun-moon')]).toEqual([96, 48, 72]);
    expect(taste!.find(r => r.versionGroups.includes('brilliant-diamond-shining-pearl'))).toMatchObject({ flavors: noSource, smoothness: noSource });
  });

  test("Roseli's VIII row is its Brilliant Diamond and Shining Pearl taste", () => {
    expect(berry('roseli-berry', 'Roseli Berry').taste).toEqual([
      { versionGroups: ['brilliant-diamond-shining-pearl'], flavors: { sweet: 25, bitter: 10 }, smoothness: 35 },
    ]);
  });
});
