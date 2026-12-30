import { describe, expect, test } from 'bun:test';
import { buildExtraLearnsets, type ExtraLearnsetsInput } from '../../scripts/build/extraLearnsets';
import { extractPokewalkerCourses, readSpawnPage, POKEWALKER_PAGE, PALDEA_SPAWNS_PAGE, HISUI_SPAWNS_PAGE, ZA_SPAWNS_PAGE, type SpawnPage } from '../../scripts/history/bulbapediaSpawns';
import type { PkhexWildData } from '../../scripts/history/pkhexWildSource';
import type { Serebii } from '../../scripts/history/serebii';
import { buildPlaceSpawns, buildZoneSpawns, WALKER_COURSES } from '../../scripts/history/spawnRows';
import type { PkhexWalkerSlot } from '../../scripts/history/pkhexSource';
import type { WildPlace } from '../../scripts/schema/world';
import { WildPlaceSchema, WildZoneSchema } from '../../scripts/schema/world';
import { bulbapediaOf } from './bulbapediaOf';

const species = { pikachu: { num: 25, formes: ['pikachu'] } };
const roster = { formes: { present: ['pikachu'], unknown: [] } };
const rosters = { 'scarlet-violet': roster, 'legends-za': roster, 'legends-arceus': roster } as never;
const wild = { fixed: [] as PkhexWildData['fixed'], games: { sv: { rows: [[25, 0]] }, la: { rows: [] }, za: { rows: [] } } } as unknown as PkhexWildData;
const pkhexMap = { entries: [{ forme: 'pikachu', national: 25, form: 0 }] };
const shared = { wild, species, rosters, forms: {}, pkhexMap };

const paldeaPage: SpawnPage = { page: 'pocopath', skipped: {}, rows: [{ dex: '25', kind: 'wild', minLevel: 3, maxLevel: 5, weights: { day: 30 } }] };
const places = (serebiiRows: WildPlace[], page = paldeaPage) => buildPlaceSpawns({
  ...shared,
  bulbapedia: bulbapediaOf({ [PALDEA_SPAWNS_PAGE]: [page], [HISUI_SPAWNS_PAGE]: [] }),
  serebii: { data: { placeVersions: { paldea: { scarlet: [], violet: [] } } } } as unknown as Serebii,
  places: { pikachu: serebiiRows },
  locations: new Map([['poco-path', []]]),
  paldeaNumbers: {},
});

describe('buildPlaceSpawns', () => {
  test('keeps a Serebii row with a level, and a table row replaces only the bare one', () => {
    const fixed: WildPlace = { version: 'scarlet', forme: 'pikachu', location: 'poco-path', kind: 'fixed', level: 20 };
    const bare: WildPlace = { version: 'scarlet', forme: 'pikachu', location: 'poco-path', kind: 'wild' };
    const r = places([fixed, bare]);
    expect(r.findings.filter(f => f.severity === 'error')).toEqual([]);
    expect(r.rows.pikachu).toContainEqual(fixed);
    expect(r.rows.pikachu).not.toContainEqual(bare);
    expect(r.rows.pikachu!.filter(p => p.kind === 'wild').map(p => [p.version, p.minLevel])).toEqual([['scarlet', 3], ['violet', 3]]);
    for (const row of r.rows.pikachu!) WildPlaceSchema.parse(row);
  });

  test('a row for one game keeps the bare Serebii row of the other', () => {
    const bare = (version: string): WildPlace => ({ version, forme: 'pikachu', location: 'poco-path', kind: 'wild' });
    const r = places([bare('scarlet'), bare('violet')], { ...paldeaPage, rows: [{ ...paldeaPage.rows[0]!, versions: 'scarlet' }] });
    expect(r.rows.pikachu).toContainEqual(bare('violet'));
    expect(r.rows.pikachu).not.toContainEqual(bare('scarlet'));
  });
});

describe('fixed spawns of PKHeX', () => {
  const formes = ['mimikyu', 'mimikyu-busted', 'deerling'];
  const fixedRows = (fixed: PkhexWildData['fixed']) => {
    const r = buildPlaceSpawns({
      ...shared,
      species: { mimikyu: { num: 778, formes: ['mimikyu', 'mimikyu-busted'] }, deerling: { num: 585, formes: ['deerling'] } },
      rosters: { 'scarlet-violet': { formes: { present: formes, unknown: [] } } } as never,
      pkhexMap: { entries: [{ forme: 'mimikyu', national: 778, form: 0 }, { forme: 'mimikyu-busted', national: 778, form: 0 }] },
      wild: { ...wild, fixed } as PkhexWildData,
      bulbapedia: bulbapediaOf({ [PALDEA_SPAWNS_PAGE]: [], [HISUI_SPAWNS_PAGE]: [] }),
      serebii: { data: { placeVersions: { paldea: { scarlet: [], violet: [] } } } } as unknown as Serebii,
      places: {},
      locations: new Map(),
      paldeaNumbers: { 8: 'mesagoza', 94: 'montenevera' },
    });
    return Object.values(r.rows).flat().filter(p => p.version === 'scarlet');
  };

  test('a form 0 record is the base forme, in a town no page lists', () => {
    expect(fixedRows([[778, 0, 57, [8]]])).toEqual([{ version: 'scarlet', forme: 'mimikyu', location: 'mesagoza', kind: 'fixed', level: 57 }]);
  });

  test('a form that is a look of a forme ships its appearance, and each place has a row', () => {
    expect(fixedRows([[585, 3, 48, [8, 94]]])).toEqual(['mesagoza', 'montenevera'].map(location => ({ version: 'scarlet', forme: 'deerling', appearance: 'winter', location, kind: 'fixed', level: 48 })));
  });

  test('a location number that joins to no place gives no row', () => {
    expect(fixedRows([[778, 0, 57, [50]]])).toEqual([]);
  });
});

const walker: PkhexWalkerSlot[] = WALKER_COURSES.flatMap(() => Array.from({ length: 6 }, () => ({ species: 25, level: 8, gender: 1, moves: [57] })));
const moveByNumber = new Map([[57, 'surf']]);

describe('Pokéwalker', () => {
  const zones = buildZoneSpawns({
    ...shared,
    bulbapedia: bulbapediaOf({
      [ZA_SPAWNS_PAGE]: [],
      [POKEWALKER_PAGE]: WALKER_COURSES.map(course => ({ course: course.replaceAll('-', ''), watts: 500 })),
    }),
    zones: {},
    walker,
    moveByNumber,
  });

  test('rows carry the unlock Watts and the moves', () => {
    expect(zones.findings.filter(f => f.severity === 'error')).toEqual([]);
    const row = zones.rows.pikachu!.find(z => z.zone === 'refreshing-field' && z.version === 'heartgold')!;
    expect(row).toEqual({ version: 'heartgold', forme: 'pikachu', kind: 'pokewalker-course', zone: 'refreshing-field', minLevel: 8, maxLevel: 8, gender: 'F', moves: ['surf'], unlock: { watts: 500 } });
    WildZoneSchema.parse(row);
  });

  test('the slots and the learn rows come from the same read and agree', async () => {
    const input = { dex: { species: { all: () => [] } }, walker, moveByNumber, formeByNational: new Map([[25, 'pikachu']]), alphaMoves: [], zaMap: [], alphaRows: { appearances: [], ownRows: [], unmapped: [] } } as unknown as ExtraLearnsetsInput;
    const learned = (await buildExtraLearnsets(input)).extraRows.find(e => e.method === 'pokewalker')!.rows;
    const slotted = new Map(Object.entries(zones.rows).map(([forme, rows]) => [forme, new Set(rows.flatMap(z => z.moves ?? []))]));
    expect(new Map(learned)).toEqual(new Map(slotted));
  });

  test('reads how each course unlocks', () => {
    const page = "\n== Areas ==\n|-\n| {{pw|Refreshing Field}}\n| Default\n|-\n| {{pw|Dim Cave}}\n| 3,000 watts\n|-\n! Post-[[National Pokédex]]\n|-\n| {{pw|Beyond the Sea}}\n| Trade via the Global Trade System\n\n== Trivia ==\n";
    expect(extractPokewalkerCourses(page, 'test')).toEqual([{ course: 'refreshingfield' }, { course: 'dimcave', watts: 3000 }, { course: 'beyondthesea', nationalDex: true, special: 'foreign-pokemon' }]);
  });
});

describe('readSpawnPage', () => {
  test('reads a Z-A row and counts the gift rows it skips', () => {
    const wikitext = '{{catch/entryza|0025|Pikachu|5-7|✔|||✔}}\n{{catch/div|x|Gift}}\n{{catch/entryza|0025|Pikachu|5|✔|||✔}}';
    expect(readSpawnPage(wikitext, 'Wild Zone 1', 'entryza')).toEqual({
      page: 'wildzone1', skipped: { 'gift rows': 1 },
      rows: [{ dex: '25', kind: 'wild', minLevel: 5, maxLevel: 7, times: ['day', 'night'], weather: ['clear', 'sunny', 'cloudy', 'rain', 'fog'] }],
    });
  });
});
