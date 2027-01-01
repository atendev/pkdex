import { describe, expect, test } from 'bun:test';
import { readFileSync, writeFileSync } from 'node:fs';
import { buildEncounters, CoverageTableSchema, partialVersions, type CoverageTable, OWN_LOCATIONS } from '../../scripts/build/encounters';
import { HeldItemCoverageTableSchema } from '../../scripts/build/heldItems';
import { loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import type { RawGameVersion, RawLocation } from '../../scripts/pipeline/rawTypes';
import { EncounterSchema, FormeEncounterSchema, GameSchema, LocationAreaSchema, LocationSchema } from '../../scripts/schema/world.ts';
import fixture from '../fixtures/sources/encounter-rows.json';

const cw = await loadCrosswalk('crosswalk/crosswalk.json');
const curated = CoverageTableSchema.parse(JSON.parse(readFileSync('tables/encounter-coverage.json', 'utf8')));
const rawGames = fixture.games as unknown as RawGameVersion[];
const rawLocations = fixture.locations as unknown as RawLocation[];
const withRows = new Set(rawLocations.flatMap(l => l.locationareas.flatMap(a => a.encounters.map(e => e.version.name))));
/** The citation of the note that says a game's place rows are not encounters (ticket 113). */
const PLACES_CITE = 'Serebii Pokéarth area pages, retrieved 2026-12-10 (ADR 0005, ticket 113)';
const SPAWNS_CITE = 'Bulbapedia area pages (ADR 0005)';
const WILD = new Set(['species-and-levels', 'species-and-levels-shared']);
/** Versions with a wild level index: the curated species-and-levels states, one row each in this test. */
const wildLevelCounts = Object.fromEntries(curated.versions.filter(v => WILD.has(v.status)).map(v => [v.version, 1]));
/** Versions with place rows: the curated wildPlaces games, one row each in this test. */
const wildPlaceCounts = Object.fromEntries(curated.versions.filter(v => 'wildPlaces' in v).map(v => [v.version, 1]));
/** Versions with zone rows that no wild level status tells: the curated wildZones games. */
const wildZoneCounts = Object.fromEntries(curated.versions.filter(v => 'wildZones' in v).map(v => [v.version, 1]));
/** The curated table, with each status moved to what the trimmed fixture can support: no rows is none (a wild level state stays), rows is present unless curated partial. */
const coverage: CoverageTable = {
  ...curated,
  versions: curated.versions.map(v => {
    const { notes, ...rest } = v;
    if (WILD.has(v.status)) return v;
    if (!withRows.has(v.version)) return v.status === 'none' ? v : { version: v.version, status: 'none' as const, ...('wildZones' in v ? { wildZones: v.wildZones } : {}), ...('wildPlaces' in v ? { wildPlaces: v.wildPlaces, notes } : {}), added: v.added };
    return v.status === 'none' ? { version: v.version, status: 'present' as const, added: v.added } : { ...rest, ...(notes ? { notes } : {}) } as CoverageTable['versions'][number];
  }),
};
const heldTable = HeldItemCoverageTableSchema.parse(JSON.parse(readFileSync('tables/held-item-coverage.json', 'utf8')));
const heldItemCoverage = Object.fromEntries(heldTable.games.map(g => [g.game, { status: g.status, ...(g.notes ? { notes: g.notes } : {}) }]));
const trainerCoverage = JSON.parse(readFileSync('tables/trainer-coverage.json', 'utf8'));
const formeIds = new Set(rawLocations.flatMap(l => l.locationareas.flatMap(a => a.encounters.map(e => e.pokemon.name))));

const build = (over: { coverage?: CoverageTable; rawLocations?: RawLocation[]; wildLevelCounts?: Record<string, number>; wildPlaceCounts?: Record<string, number> } = {}) =>
  buildEncounters({ rawLocations: over.rawLocations ?? rawLocations, rawGames, formeIds, crosswalk: cw, coverage: over.coverage ?? coverage, heldItemCoverage, trainerCoverage, wildLevelCounts: over.wildLevelCounts ?? wildLevelCounts, wildPlaceCounts: over.wildPlaceCounts ?? wildPlaceCounts, wildZoneCounts });
const build_ = (extraEncounters: NonNullable<Parameters<typeof buildEncounters>[0]['extraEncounters']>) =>
  buildEncounters({ rawLocations, rawGames, formeIds, crosswalk: cw, coverage, heldItemCoverage, wildLevelCounts, wildPlaceCounts, wildZoneCounts, extraEncounters });
const built = build();
const errors = (r: ReturnType<typeof build>) => r.findings.filter(f => f.severity === 'error');

const GOLDEN_IDS = ['viridian-forest', 'kanto-pokemart', 'sea-mauville', 'menhir-trail', 'team-aqua-hideout-area', 'verdant-cavern-trial-site-area', 'omega-ruby', 'legends-arceus'];
const golden = (records: Record<string, unknown>, ids: string[]) => {
  const path = 'tests/golden/encounters.json';
  const missing = ids.filter(id => records[id] === undefined);
  if (missing.length > 0) throw new Error(`golden ids not built: ${missing.join(', ')}`);
  const actual = Object.fromEntries(ids.map(id => [id, records[id]]));
  if (process.env.UPDATE_GOLDEN) writeFileSync(path, `${JSON.stringify(actual, null, 2)}\n`);
  return { actual, expected: JSON.parse(readFileSync(path, 'utf8')) };
};

describe('encounters', () => {
  test('the fixture builds with no errors', () => {
    expect(errors(built)).toEqual([]);
  });

  test('every record passes its schema', () => {
    for (const g of Object.values(built.games)) expect(() => GameSchema.parse(g)).not.toThrow();
    for (const l of Object.values(built.locations)) expect(() => LocationSchema.parse(l)).not.toThrow();
    for (const a of Object.values(built.locationAreas)) {
      expect(() => LocationAreaSchema.parse(a)).not.toThrow();
      for (const e of a.encounters) expect(() => EncounterSchema.parse(e)).not.toThrow();
    }
    for (const list of Object.values(built.formeEncounters)) for (const e of list) expect(() => FormeEncounterSchema.parse(e)).not.toThrow();
  });

  test('the Pelago table replaces PokeAPI\'s rounded rows, and one it lacks or one further off fails', () => {
    const row = (rarity: number, pokemon = 'skarmory') => ({ pokemon: { name: pokemon }, version: { name: 'sun' }, min_level: 37, max_level: 43, encounterslot: { rarity, encountermethod: { name: 'gift' } }, encounterconditionvaluemaps: [] });
    const location = { ...rawLocations[0]!, name: 'poke-pelago', locationareas: [{ id: 1, name: 'poke-pelago-poni-island-reached', locationareanames: [], encounters: [row(8)] }] } as unknown as RawLocation;
    const pelago = { 'poke-pelago-poni-island-reached': [{ version: 'sun', forme: 'skarmory', method: 'gift' as const, conditions: [] as [], minLevel: 37, maxLevel: 43, rate: 7.89 }] };
    const run = (area: RawLocation) => buildEncounters({ rawLocations: [...rawLocations, area], rawGames, formeIds: new Set([...formeIds, 'skarmory', 'zubat']), crosswalk: cw, coverage, heldItemCoverage, trainerCoverage, wildLevelCounts, wildPlaceCounts, wildZoneCounts, pelago });
    const ok = run(location);
    expect(ok.locationAreas['poke-pelago-poni-island-reached']!.encounters.map(e => e.rate)).toEqual([7.89]);
    for (const bad of [row(9), row(8, 'zubat')]) {
      const parted = { ...location, locationareas: [{ ...location.locationareas[0]!, encounters: [bad] }] };
      expect(errors(run(parted)).map(f => f.message)).toContainEqual(expect.stringContaining('is not in the Pelago table'));
    }
  });

  test('a rate is a whole or a half percent', () => {
    const row = Object.values(built.formeEncounters)[0]![0]!;
    expect(FormeEncounterSchema.safeParse({ ...row, rate: 5.5 }).success).toBe(true);
    expect(FormeEncounterSchema.safeParse({ ...row, rate: 14.3 }).success).toBe(false);
  });

  test('games: all 53 versions, ordered by version group then PokeAPI id', () => {
    expect(Object.keys(built.games)).toHaveLength(53);
    const order = rawGames.slice().sort((a, b) => a.versiongroup.order - b.versiongroup.order || a.id - b.id).map(g => g.name);
    expect(Object.keys(built.games)).toEqual(order);
  });

  test('coverage: versions with rows are present or partial, versions with none are none, notes attach', () => {
    expect(built.games['red']!.encounterCoverage.status).toBe('present');
    expect(built.games['red']!.encounterCoverage.notes).toEqual(coverage.datasetNotes);
    expect(built.games['omega-ruby']!.encounterCoverage.status).toBe('partial');
    expect(built.games['legends-arceus']!.encounterCoverage.status).toBe('species-and-levels');
    expect(built.games['legends-arceus']!.encounterCoverage.notes!.map(n => n.cite)).toEqual(['kwsch/PKHeX@cd20cbed02fb817663cd52ee711418a5d4563a4c', 'Bulbapedia area pages (ADR 0005)', 'PokeAPI/pokeapi#1017']);
    expect(built.games['scarlet']!.encounterCoverage.status).toBe('species-and-levels-shared');
    expect(built.games['the-teal-mask-scarlet']!.encounterCoverage.status).toBe('none');
    expect(built.games['champions']!.encounterCoverage.status).toBe('none');
  });

  test('IDs: a doubled hyphen collapses and the PokeAPI name stays in sourceIds', () => {
    const area = built.locationAreas['verdant-cavern-trial-site-area'] ?? Object.values(built.locationAreas).find(a => a.sourceIds.pokeapi?.includes('--'));
    expect(area).toBeDefined();
    expect(area!.id).not.toContain('--');
    expect(area!.sourceIds.pokeapi).toContain('--');
    expect(built.locations['alola-route-1-hauoli-outskirts']!.sourceIds.pokeapi).toBe('alola-route-1--hauoli-outskirts');
  });

  test('a location with no English name takes its humanized PokeAPI name and is reported', () => {
    expect(built.locations['kanto-pokemart']!.name).toBe('Kanto Pokemart');
    expect(built.findings.some(f => f.severity === 'report' && f.check === 'encounter-location-name' && f.message.includes('kanto-pokemart'))).toBe(true);
  });

  test('a location without areas keeps an empty area list', () => {
    expect(built.locations['menhir-trail']!.areas).toEqual([]);
  });

  test('encounters merge slots: the rate is the summed rarity and rows are ordered', () => {
    const area = built.locationAreas['viridian-forest-area']!;
    const raw = rawLocations.find(l => l.name === 'viridian-forest')!.locationareas[0]!.encounters;
    expect(area.encounters.length).toBeLessThan(raw.length);
    const total = (rows: { encounterslot: { rarity: number } }[]) => rows.reduce((n, r) => n + r.encounterslot.rarity, 0);
    expect(area.encounters.reduce((n, e) => n + e.rate, 0)).toBe(total(raw));
    const keys = area.encounters.map(e => [Object.keys(built.games).indexOf(e.version), e.forme]);
    expect(keys).toEqual([...keys].sort((a, b) => (a[0] as number) - (b[0] as number) || String(a[1]).localeCompare(String(b[1]))));
  });

  test('extra rows add to an area, merge into an existing row and are ordered with the rest', () => {
    const area = 'viridian-forest-area';
    const base = built.locationAreas[area]!.encounters;
    const first = base[0]!;
    const withExtra = build_({ [area]: [
      { version: first.version, forme: first.forme, method: first.method, conditions: [...first.conditions], minLevel: first.minLevel, maxLevel: first.maxLevel, rate: 7 },
      { version: first.version, forme: first.forme, method: 'surf', conditions: [], minLevel: 3, maxLevel: 4, rate: 11 },
    ] });
    expect(errors(withExtra)).toEqual([]);
    const rows = withExtra.locationAreas[area]!.encounters;
    expect(rows).toHaveLength(base.length + 1);
    expect(rows.find(e => e.version === first.version && e.forme === first.forme && e.method === first.method && e.minLevel === first.minLevel && e.maxLevel === first.maxLevel && e.conditions.join() === first.conditions.join())!.rate).toBe(first.rate + 7);
    expect(rows.find(e => e.method === 'surf' && e.minLevel === 3)!.rate).toBe(11);
    expect(withExtra.vocabulary.methods).toContain('surf');
  });

  test('an extra row for an unknown area, game or forme is an error', () => {
    const row = { version: 'red', forme: [...formeIds][0]!, method: 'walk', conditions: [], minLevel: 2, maxLevel: 3, rate: 5 };
    expect(errors(build_({ 'nowhere-area': [row] })).map(f => f.message)).toEqual(['extra encounter rows name the area nowhere-area, which is no PokeAPI area']);
    expect(errors(build_({ 'viridian-forest-area': [{ ...row, version: 'no-such-game' }] })).map(f => f.message)).toEqual(['area viridian-forest-area: the extra row of ' + row.forme + ' in no-such-game names no game or forme']);
  });

  test('forme encounters carry area and location and match the area rows', () => {
    const total = Object.values(built.locationAreas).reduce((n, a) => n + a.encounters.length, 0);
    expect(Object.values(built.formeEncounters).reduce((n, l) => n + l.length, 0)).toBe(total);
    const any = Object.entries(built.formeEncounters)[0]!;
    for (const e of any[1]) {
      expect(e.forme).toBe(any[0]);
      expect(built.locationAreas[e.area]!.location).toBe(e.location);
    }
    expect(Object.keys(built.formeEncounters)).toEqual(Object.keys(built.formeEncounters).sort());
  });

  test('version counts and vocabulary', () => {
    expect(built.versionCounts['red']).toBeGreaterThan(0);
    expect(built.versionCounts['legends-arceus']).toBe(0);
    expect(built.vocabulary.methods).toContain('walk');
    expect(built.vocabulary.methods).toEqual([...built.vocabulary.methods].sort());
  });

  test('the curated table: every gap cites an upstream issue or pull request, as spec 10.3 sets out', () => {
    const by = (v: string) => curated.versions.find(e => e.version === v)!;
    const cites = (v: string) => (by(v).notes ?? []).map(n => n.cite);
    for (const v of ['x', 'y', 'sun', 'moon', 'ultra-sun', 'ultra-moon']) {
      expect(by(v).status).toBe('present');
      expect(cites(v)).toEqual(['PokeAPI/pokeapi#1454']);
    }
    const catchCite = 'Bulbapedia location pages (CC BY-NC-SA 2.5), read through the MediaWiki API';
    for (const v of ['omega-ruby', 'alpha-sapphire']) {
      expect(by(v).status).toBe('partial');
      expect(cites(v)).toEqual([catchCite, 'PokeAPI/pokeapi#1542', 'PokeAPI/pokeapi#1732']);
    }
    const pin = 'kwsch/PKHeX@cd20cbed02fb817663cd52ee711418a5d4563a4c';
    expect(by('legends-arceus')).toMatchObject({ status: 'species-and-levels', notes: [{ cite: pin }, { cite: SPAWNS_CITE }, { cite: 'PokeAPI/pokeapi#1017' }] });
    for (const v of ['legends-za', 'mega-dimension']) expect(by(v)).toMatchObject({ status: 'species-and-levels' });
    const bulbapedia = 'Bulbapedia Template:Catch/entrybdsp pages (CC BY-NC-SA 2.5), read through the MediaWiki API';
    const solaceon = 'Bulbapedia Solaceon Ruins (CC BY-NC-SA 2.5), read through the MediaWiki API';
    for (const v of ['brilliant-diamond', 'shining-pearl']) expect(by(v)).toMatchObject({ status: 'partial', wildLevels: 'own', notes: [{ cite: solaceon }, { cite: bulbapedia }, { cite: pin }] });
    for (const v of ['scarlet', 'violet']) expect(by(v)).toMatchObject({ status: 'species-and-levels-shared' });
    for (const v of ['the-teal-mask-scarlet', 'the-teal-mask-violet', 'the-indigo-disk-scarlet', 'the-indigo-disk-violet']) expect(by(v)).toMatchObject({ status: 'none' });
    for (const v of curated.versions.filter(e => WILD.has(e.status))) expect(v.notes?.every(n => n.cite === pin || n.cite === bulbapedia || /^PokeAPI\/pokeapi#\d+$/.test(n.cite) || n.cite === catchCite || n.cite === solaceon || n.cite === PLACES_CITE || n.cite === SPAWNS_CITE)).toBe(true);
    expect(curated.datasetNotes.map(n => n.cite)).toEqual(['PokeAPI/pokeapi#1451', 'PokeAPI/pokeapi#695']);
    expect(curated.versions.filter(v => v.status === 'partial').map(v => v.version)).toEqual(['omega-ruby', 'alpha-sapphire', 'brilliant-diamond', 'shining-pearl']);
    expect(new Set(curated.versions.map(v => v.version)).size).toBe(curated.versions.length);
  });

  test('the curated table lists every shipped game', () => {
    const { ids } = JSON.parse(readFileSync('manifests/ids.json', 'utf8')) as { ids: { games: string[] } };
    expect(curated.versions.map(v => v.version).sort()).toEqual([...ids.games].sort());
  });

  test('partialVersions lists the curated partial versions', () => {
    expect(partialVersions(coverage)).toContain('omega-ruby');
  });

  describe('spec 10.4 errors', () => {
    const withCoverage = (fn: (v: CoverageTable['versions']) => CoverageTable['versions']): CoverageTable => ({ ...coverage, versions: fn([...coverage.versions]) });

    test('a version with rows that is not in the coverage table', () => {
      const r = build({ coverage: withCoverage(v => v.filter(e => e.version !== 'red')) });
      expect(errors(r).some(f => f.check === 'encounter-coverage' && f.message.includes('red'))).toBe(true);
    });

    test('a version curated none that gains rows', () => {
      const r = build({ coverage: withCoverage(v => v.map(e => (e.version === 'red' ? { version: 'red', status: 'none' as const, added: '2026-12-02' } : e))) });
      expect(errors(r).some(f => f.message.includes('curated none'))).toBe(true);
    });

    test('a species-and-levels version with no wild level rows, and wild level rows for a version curated otherwise', () => {
      expect(errors(build({ wildLevelCounts: {} })).some(f => f.check === 'encounter-coverage' && f.message.includes('no wild level rows'))).toBe(true);
      const r = buildEncounters({ rawLocations, rawGames, formeIds, crosswalk: cw, coverage, heldItemCoverage, wildLevelCounts: { ...wildLevelCounts, 'the-teal-mask-scarlet': 3 }, wildPlaceCounts, wildZoneCounts });
      expect(errors(r).some(f => f.check === 'encounter-coverage' && f.message.includes('the-teal-mask-scarlet') && f.message.includes('not a species-and-levels state'))).toBe(true);
      expect(build().games['the-teal-mask-scarlet']!.encounterCoverage.status).toBe('none');
    });

    test('a species-and-levels version that has encounter rows', () => {
      const r = build({ coverage: withCoverage(v => v.map(e => (e.version === 'red' ? { version: 'red', status: 'species-and-levels' as const, notes: [{ note: 'x', cite: 'y' }], added: '2026-12-02' } : e))) });
      expect(errors(r).some(f => f.message.includes('red') && f.message.includes('encounter rows'))).toBe(true);
    });

    describe('a game with encounter rows and wild level rows', () => {
      const note = [{ note: 'wild file', cite: 'kwsch/PKHeX@cd20cbed02fb817663cd52ee711418a5d4563a4c' }];
      const both = (wildLevels?: 'own' | 'shared', notes: typeof note | null = note) =>
        withCoverage(v => v.map(e => (e.version === 'red' ? { version: 'red', status: 'present' as const, ...(wildLevels ? { wildLevels } : {}), ...(notes ? { notes } : {}), added: '2026-12-02' } : e)));
      const counts = { ...wildLevelCounts, red: 4 };

      test('is present with wildLevels and keeps its encounter rows and its status', () => {
        const r = build({ coverage: both('own'), wildLevelCounts: counts });
        expect(errors(r)).toEqual([]);
        const game = r.games['red']!;
        expect(game.encounterCoverage.status).toBe('present');
        expect(game.encounterCoverage.wildLevels).toBe('own');
        expect(() => GameSchema.parse(game)).not.toThrow();
        expect(r.versionCounts['red']).toBe(built.versionCounts['red']!);
        expect(Object.keys(game.encounterCoverage)).toEqual(['status', 'wildLevels', 'notes']);
        expect(game.encounterCoverage.notes).toEqual([...note, ...coverage.datasetNotes]);
      });

      test('a game without wildLevels keeps the shape it had', () => {
        expect(Object.keys(built.games['red']!.encounterCoverage)).toEqual(['status', 'notes']);
        expect('wildLevels' in built.games['red']!.encounterCoverage).toBe(false);
      });

      test('wild level rows on a present game need the wildLevels key', () => {
        const r = build({ coverage: both(undefined), wildLevelCounts: counts });
        expect(errors(r).some(f => f.check === 'encounter-coverage' && f.message.includes('red') && f.message.includes('wildLevels'))).toBe(true);
      });

      test('the wildLevels key needs wild level rows, encounter rows and a note', () => {
        expect(errors(build({ coverage: both('own'), wildLevelCounts })).some(f => f.message.includes('red') && f.message.includes('no wild level rows'))).toBe(true);
        const noRows = withCoverage(v => v.map(e => (e.version === 'legends-arceus' ? { version: 'legends-arceus', status: 'present' as const, wildLevels: 'own' as const, notes: note, added: '2026-12-02' } : e)));
        expect(errors(build({ coverage: noRows })).some(f => f.message.includes('legends-arceus') && f.message.includes('zero encounter rows'))).toBe(true);
        expect(errors(build({ coverage: both('shared', null), wildLevelCounts: counts })).some(f => f.message.includes('red') && f.message.includes('no note citing the wild file'))).toBe(true);
      });

      test('a partial game can hold both, and the curated state of a wild-only game still refuses encounter rows', () => {
        const r = build({ coverage: withCoverage(v => v.map(e => (e.version === 'red' ? { version: 'red', status: 'partial' as const, wildLevels: 'shared' as const, notes: note, added: '2026-12-02' } : e))), wildLevelCounts: counts });
        expect(errors(r)).toEqual([]);
        expect(r.games['red']!.encounterCoverage).toMatchObject({ status: 'partial', wildLevels: 'shared' });
        const wildOnly = build({ coverage: withCoverage(v => v.map(e => (e.version === 'red' ? { version: 'red', status: 'species-and-levels' as const, notes: note, added: '2026-12-02' } : e))), wildLevelCounts: counts });
        expect(errors(wildOnly).some(f => f.message.includes('red') && f.message.includes('present or partial with wildLevels'))).toBe(true);
      });
    });

    describe('a game with place rows', () => {
      const places = ['legends-arceus', 'brilliant-diamond', 'shining-pearl', 'scarlet', 'violet', 'the-teal-mask-scarlet', 'the-teal-mask-violet', 'the-indigo-disk-scarlet', 'the-indigo-disk-violet'];

      test('Brilliant Diamond, Shining Pearl, Legends: Arceus and the six Paldea games set wildPlaces, with a note, and keep the status they had', () => {
        expect(Object.keys(wildPlaceCounts)).toEqual(places);
        expect(errors(built)).toEqual([]);
        for (const id of places) {
          expect(built.games[id]!.encounterCoverage.wildPlaces).toBe(true);
          expect(() => GameSchema.parse(built.games[id])).not.toThrow();
          expect(built.games[id]!.encounterCoverage.notes!.some(n => n.note.startsWith('Place rows, not encounters'))).toBe(true);
        }
        expect(built.games['scarlet']!.encounterCoverage.status).toBe('species-and-levels-shared');
        expect(built.games['the-teal-mask-scarlet']!.encounterCoverage.status).toBe('none');
        expect('wildPlaces' in built.games['red']!.encounterCoverage).toBe(false);
      });

      test('place rows need the wildPlaces key, and the key needs place rows and a note', () => {
        expect(errors(build({ wildPlaceCounts: { ...wildPlaceCounts, red: 2 } })).some(f => f.check === 'encounter-coverage' && f.message.includes('red') && f.message.includes('does not set wildPlaces'))).toBe(true);
        expect(errors(build({ wildPlaceCounts: {} })).some(f => f.message.includes('scarlet') && f.message.includes('sets wildPlaces but has no place rows'))).toBe(true);
        const noNote = withCoverage(v => v.map(e => (e.version === 'violet' && e.status === 'species-and-levels-shared' ? { ...e, notes: [{ note: 'x', cite: 'y' }] } : e.version === 'the-teal-mask-violet' && e.status === 'none' ? { version: e.version, status: 'none' as const, wildPlaces: true as const, added: e.added } : e)));
        expect(errors(build({ coverage: noNote })).some(f => f.message.includes('the-teal-mask-violet') && f.message.includes('no note saying what the place rows are'))).toBe(true);
      });
    });

    test('a version with zero rows that is not in the coverage table', () => {
      const r = build({ coverage: withCoverage(v => v.filter(e => e.version !== 'legends-arceus')) });
      expect(errors(r).some(f => f.check === 'encounter-coverage' && f.message.includes('legends-arceus'))).toBe(true);
    });

    test('a version curated present with zero rows', () => {
      const r = build({ coverage: withCoverage(v => v.map(e => (e.version === 'legends-arceus' ? { version: 'legends-arceus', status: 'present' as const, added: '2026-12-02' } : e))) });
      expect(errors(r).some(f => f.message.includes('zero encounter rows'))).toBe(true);
    });

    test('a coverage entry for an unknown version', () => {
      const r = build({ coverage: withCoverage(v => [...v, { version: 'not-a-game', status: 'none' as const, added: '2026-12-02' }]) });
      expect(errors(r).some(f => f.message.includes('not a PokeAPI version'))).toBe(true);
    });

    test('a pokemon with no pkdex forme', () => {
      const r = buildEncounters({ rawLocations, rawGames, formeIds: new Set(), crosswalk: cw, coverage, heldItemCoverage });
      expect(errors(r).some(f => f.check === 'encounter-forme')).toBe(true);
    });

    test('an encounter row naming a version with no Game entry', () => {
      const r = buildEncounters({ rawLocations, rawGames: rawGames.slice(1), formeIds, crosswalk: cw, coverage, heldItemCoverage });
      expect(errors(r).some(f => f.check === 'encounter-game')).toBe(true);
    });

    test('a negative rarity', () => {
      const bad = structuredClone(rawLocations);
      bad.find(l => l.name === 'viridian-forest')!.locationareas[0]!.encounters[0]!.encounterslot.rarity = -1;
      expect(errors(build({ rawLocations: bad })).some(f => f.check === 'encounter-rows')).toBe(true);
    });

    test('two locations that collapse to one ID', () => {
      const dup = structuredClone(rawLocations);
      dup.push({ ...structuredClone(dup.find(l => l.name === 'menhir-trail')!), name: 'menhir--trail', id: 99999 });
      const r = build({ rawLocations: dup });
      expect(errors(r).some(f => f.check === 'encounter-ids')).toBe(true);
    });
  });

  test('golden records', () => {
    const l = golden({ ...built.locations, ...built.locationAreas, ...built.games }, GOLDEN_IDS);
    // PokeAPI has only the static row for Alpha Sapphire here. The build fills the water rows from PKHeX, which this builder alone does not read.
    const area = l.expected['team-aqua-hideout-area'];
    area.encounters = area.encounters.filter((e: { version: string; method: string }) => e.version !== 'alpha-sapphire' || e.method === 'static');
    expect(l.actual).toEqual(l.expected);
  });
});

describe('places of pkdex\'s own', () => {
  const withLocation = (name: string) => build({ rawLocations: [...rawLocations, { ...rawLocations[0]!, name, locationnames: [], locationareas: [] }] });
  const takenBy = (id: string) => `PokeAPI now has the location ${id}: drop pkdex's own record`;

  test('each of the ten ships with its region and no areas', () => {
    const own = OWN_LOCATIONS.map(([id]) => built.locations[id]!);
    expect(own.map(l => [l.id, l.region, l.areas])).toEqual([
      ...['great-crater-of-paldea', 'zero-gate', 'research-station-1', 'research-station-2', 'research-station-3', 'research-station-4', 'blueberry-academy', 'colonnade-hollow'].map(id => [id, 'paldea', []]),
      ...['crevasse-passage', 'secret-hollow'].map(id => [id, 'hisui', []]),
    ]);
  });

  test.each([
    ...OWN_LOCATIONS.map(([id]) => [id, id] as const),
    ['paldea-zero-gate', 'zero-gate'],
    ['paldea-colonnade-hollow', 'colonnade-hollow'],
    ['hisui-crevasse-passage', 'crevasse-passage'],
    ['hisui-secret-hollow', 'secret-hollow'],
    ['research-station-no-1', 'research-station-1'],
  ])('the build fails if PokeAPI adds %s', (name, own) => {
    expect(errors(withLocation(name)).map(f => f.message)).toContain(takenBy(own));
  });

  test('a PokeAPI location that only resembles one of them passes', () => {
    expect(errors(withLocation('hisui-crevasse-passage-north'))).toEqual([]);
  });
});
