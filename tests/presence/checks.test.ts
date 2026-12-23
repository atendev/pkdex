import { describe, expect, test } from 'bun:test';
import { checkShadowPage, checkPresence, PRESENCE_CHECKS, takesGenerationPresence, type CheckRecord, type LearnRow, type PresenceCheckInput } from '../../scripts/checks/presence';
import { DLC_BASE, hasCitation } from '../../scripts/presence/build';
import { ExceptionSet, loadExceptions } from '../../scripts/pipeline/exceptions';
import { exceptionKey, parsePresenceKey, type PresenceKind, type Roster } from '../../scripts/presence/rosters';

const rec = (id: string, extra: Partial<CheckRecord> = {}): CheckRecord => ({ key: id, id, introducedIn: 1, availability: 'standard', sourceIds: { showdown: id.replaceAll('-', ''), pokeapi: id }, ...extra });

const GROUPS = [
  { id: 'red-blue', generation: 1 },
  { id: 'colosseum', generation: 3 },
  { id: 'xd', generation: 3 },
  { id: 'diamond-pearl', generation: 4 },
  { id: 'legends-za', generation: 9 },
  { id: 'scarlet-violet', generation: 9 },
  { id: 'the-teal-mask', generation: 9 },
];

const SOURCED = { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' } as const;
const SHADOW_SIDE = { formes: 'not-in-sources', moves: 'partial', abilities: 'sourced', items: 'not-in-sources' } as const;
const ZA = { ...SOURCED, items: 'not-in-sources' } as const;

const kindRoster = (present: string[], extra: { unobtainable?: string[]; unknown?: string[] } = {}) => ({ present, ...extra });

/** A small world every check passes on. Each test breaks one thing. A fresh one per call, since tests mutate it. */
type Mutable<T> = { -readonly [K in keyof T]: T[K] };
type Fixture = Mutable<Omit<PresenceCheckInput, 'records' | 'learnRows'>> & { records: Record<PresenceKind, CheckRecord[]>; learnRows: LearnRow[] };

function fixture(): Fixture {
  const sv: Roster = {
    formes: kindRoster(['bulbasaur', 'giratina-origin', 'oddish'], { unobtainable: ['giratina-origin'] }),
    moves: kindRoster(['nihil-light', 'tackle']),
    abilities: kindRoster(['stench']),
    items: kindRoster(['potion']),
  };
  const rosters: Record<string, Roster> = {
    'red-blue': { formes: kindRoster(['bulbasaur', 'oddish']), moves: kindRoster(['tackle']), abilities: kindRoster([]), items: kindRoster(['potion']) },
    colosseum: { moves: kindRoster(['shadow-rush'], { unknown: ['nihil-light', 'tackle'] }), abilities: kindRoster(['stench']) },
    xd: { moves: kindRoster(['shadow-rush'], { unknown: ['nihil-light', 'tackle'] }), abilities: kindRoster(['stench']) },
    'diamond-pearl': { formes: kindRoster(['bulbasaur', 'oddish'], { unknown: ['giratina-origin'] }), moves: kindRoster(['tackle']), abilities: kindRoster(['stench']), items: kindRoster(['potion']) },
    'legends-za': { formes: kindRoster(['bulbasaur']), moves: kindRoster(['nihil-light', 'tackle']), abilities: kindRoster(['stench']) },
    'scarlet-violet': sv,
    'the-teal-mask': structuredClone(sv),
  };
  const rows = (group: string, ...names: string[]): LearnRow[] => names.map(name => ({ pokemon: { name }, move: { name: 'tackle' }, versiongroup: { name: group } }));
  return {
    groups: GROUPS,
    coverage: {
      'red-blue': SOURCED, colosseum: SHADOW_SIDE, xd: SHADOW_SIDE, 'diamond-pearl': SOURCED, 'legends-za': ZA, 'scarlet-violet': SOURCED, 'the-teal-mask': SOURCED,
    },
    abilitiesMechanic: { 'red-blue': { state: 'absent' }, 'legends-za': { state: 'present' } },
    rosters,
    records: {
      formes: [rec('bulbasaur'), rec('giratina-origin', { introducedIn: 4, availability: 'unobtainable' }), rec('oddish'), rec('pikachu-gmax', { introducedIn: 8, availability: 'past', kind: 'gmax' })],
      moves: [rec('nihil-light', { introducedIn: 9 }), rec('shadow-rush', { introducedIn: 3, availability: 'past', type: 'shadow' }), rec('tackle')],
      abilities: [rec('stench', { introducedIn: 3 })],
      items: [rec('old-berry', { availability: 'past', sourceIds: { showdown: 'oldberry' } }), rec('potion')],
    },
    exceptions: new Map([
      [exceptionKey('formes', 'giratina-origin', 'diamond-pearl', 'unknown'), 'unknown'],
      [exceptionKey('moves', 'nihil-light', 'legends-za', 'present'), 'present'],
    ]),
    dlcBase: DLC_BASE,
    shadowMoves: { colosseum: new Set(['shadow-rush']), xd: new Set(['shadow-rush']) },
    inScope: (_group, kind, record) => kind === 'moves' && record.type === 'shadow',
    learnRows: [
      ...rows('red-blue', 'bulbasaur', 'oddish'),
      ...rows('diamond-pearl', 'bulbasaur', 'oddish'),
      { pokemon: { name: 'bulbasaur' }, move: { name: 'tackle' }, versiongroup: { name: 'legends-za' } },
      { pokemon: { name: 'bulbasaur' }, move: { name: 'nihil-light' }, versiongroup: { name: 'legends-za' } },
    ],
    itemPkmnOnly: ['old-berry'],
    conflicts: new ExceptionSet('history-conflicts', []),
  };
}

const failing = (input: PresenceCheckInput): string[] => [...new Set(checkPresence(input).map(f => f.check))].sort();
const put = (input: Fixture, group: string, kind: PresenceKind, id: string): void => { input.rosters[group]![kind]!.present.push(id); input.rosters[group]![kind]!.present.sort(); };

describe('checkPresence', () => {
  test('a consistent world passes', () => {
    expect(checkPresence(fixture())).toEqual([]);
  });

  test('check 20: an entity present before its introducedIn', () => {
    const input = fixture();
    input.rosters['red-blue']!.formes!.present = ['bulbasaur', 'giratina-origin', 'oddish'];
    input.rosters['red-blue']!.formes!.present.sort();
    expect(failing(input)).toContain(PRESENCE_CHECKS.beforeIntroduced);
    expect(checkPresence(input).find(f => f.check === PRESENCE_CHECKS.beforeIntroduced)!.message).toContain('giratina-origin (4)');
  });

  test('check 20: a marker introducedIn is never early', () => {
    const input = fixture();
    input.records.formes[0] = rec('bulbasaur', { introducedIn: { marker: 'no-source' } });
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.beforeIntroduced);
  });

  test('check 21: availability and presence in scarlet-violet must agree', () => {
    const input = fixture();
    input.records.formes[0]!.availability = 'past';
    expect(failing(input)).toContain(PRESENCE_CHECKS.availability);
  });

  test('check 21: the unobtainable mark must match', () => {
    const input = fixture();
    input.rosters['scarlet-violet']!.formes!.unobtainable = [];
    expect(failing(input)).toContain(PRESENCE_CHECKS.availability);
  });

  test('check 21: a Gigantamax forme is past', () => {
    const input = fixture();
    input.records.formes[3]!.availability = 'standard';
    input.rosters['scarlet-violet']!.formes!.present.push('pikachu-gmax');
    input.rosters['scarlet-violet']!.formes!.present.sort();
    const found = checkPresence(input).filter(f => f.check === PRESENCE_CHECKS.availability);
    expect(found.some(f => f.message.includes('Gigantamax'))).toBe(true);
  });

  test('check 22: a present forme with no learnset row and no entry', () => {
    const input = fixture();
    input.learnRows = input.learnRows.filter(r => !(r.versiongroup.name === 'diamond-pearl' && r.pokemon.name === 'oddish'));
    const found = checkPresence(input).filter(f => f.check === PRESENCE_CHECKS.noLearnsetRow);
    expect(found).toHaveLength(1);
    expect(found[0]!.message).toContain('diamond-pearl');
    expect(found[0]!.message).toContain('oddish');
  });

  test('check 22: an entry, or a borrowed learnset, clears it', () => {
    const input = fixture();
    input.learnRows = input.learnRows.filter(r => !(r.versiongroup.name === 'diamond-pearl' && r.pokemon.name === 'oddish'));
    input.records.formes[2]!.learnsetFrom = ['bulbasaur'];
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.noLearnsetRow);
    const entry = fixture();
    entry.learnRows = input.learnRows;
    entry.rosters['diamond-pearl']!.formes = kindRoster(['bulbasaur'], { unknown: ['giratina-origin', 'oddish'] });
    entry.exceptions = new Map([...entry.exceptions, [exceptionKey('formes', 'oddish', 'diamond-pearl', 'unknown'), 'unknown']]);
    expect(failing(entry)).not.toContain(PRESENCE_CHECKS.noLearnsetRow);
  });

  test('check 22 never runs at reference groups, groups without rows, or sub-mod groups', () => {
    expect(takesGenerationPresence({ id: 'scarlet-violet', generation: 9 }, DLC_BASE)).toBe(false);
    expect(takesGenerationPresence({ id: 'platinum', generation: 4 }, DLC_BASE)).toBe(false);
    expect(takesGenerationPresence({ id: 'the-teal-mask', generation: 9 }, DLC_BASE)).toBe(false);
    expect(takesGenerationPresence({ id: 'diamond-pearl', generation: 4 }, DLC_BASE)).toBe(true);
    const input = fixture();
    input.learnRows = input.learnRows.filter(r => r.versiongroup.name !== 'diamond-pearl');
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.noLearnsetRow);
  });

  test('check 23: the Platinum-debut formes need an entry at diamond-pearl', () => {
    const input = fixture();
    input.rosters['diamond-pearl']!.formes = kindRoster(['bulbasaur', 'giratina-origin', 'oddish']);
    input.exceptions = new Map([[exceptionKey('moves', 'nihil-light', 'legends-za', 'present'), 'present']]);
    const found = failing(input);
    expect(found).toContain(PRESENCE_CHECKS.knownFormes);
    expect(found).not.toContain(PRESENCE_CHECKS.noLearnsetRow);
  });

  test('checks 22, 23 and 30 accept an absent entry', () => {
    const input = fixture();
    input.rosters['diamond-pearl']!.formes = kindRoster(['bulbasaur', 'oddish']);
    input.rosters.xd!.moves = kindRoster(['shadow-rush'], { unknown: ['nihil-light'] });
    input.exceptions = new Map([
      [exceptionKey('formes', 'giratina-origin', 'diamond-pearl', 'absent'), 'absent'],
      [exceptionKey('moves', 'nihil-light', 'legends-za', 'present'), 'present'],
      [exceptionKey('moves', 'tackle', 'xd', 'absent'), 'absent'],
    ]);
    expect(checkPresence(input).filter(f => f.check !== PRESENCE_CHECKS.shadow)).toEqual([]);
  });

  test('check 31 holds each game to its own move list', () => {
    const input = fixture();
    input.shadowMoves = { colosseum: new Set(), xd: new Set(['shadow-rush']) };
    expect(failing(input)).toContain(PRESENCE_CHECKS.shadow);
  });

  test('check 107: a Shadow Pokémon holds only Shadow moves present in its game', () => {
    const input = fixture();
    input.records.formes[0]!.shadowPokemon = [{ game: 'colosseum', moves: ['shadow-rush'], purificationMoves: ['tackle'] }];
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.shadowPokemon);
    input.rosters.colosseum!.moves = kindRoster([], { unknown: ['nihil-light', 'tackle'] });
    expect(failing(input)).toContain(PRESENCE_CHECKS.shadowPokemon);
  });

  test("the Bulbapedia page must give each game its list's Shadow moves", () => {
    const lists = { colosseum: new Set(['shadow-rush']), xd: new Set(['shadow-rush', 'shadow-blast']) };
    const row = (game: 'colosseum' | 'xd') => ({ game, power: 55, accuracy: 100 });
    const page = { 'colosseum/shadow-rush': row('colosseum'), 'xd/shadow-rush': row('xd'), 'xd/shadow-blast': row('xd') };
    const ids = ['shadow-blast', 'shadow-rush'];
    expect(checkShadowPage(lists, ids, page)).toEqual([]);
    expect(checkShadowPage(lists, ids, { ...page, 'colosseum/shadow-blast': row('colosseum') }).map(f => f.severity)).toEqual(['error']);
    expect(checkShadowPage({ ...lists, xd: new Set(['shadow-rush']) }, ids, page).map(f => f.severity)).toEqual(['error']);
    expect(checkShadowPage(lists, ids, undefined).map(f => f.severity)).toEqual(['warn']);
  });

  test('check 28: a collision, a stray key, a generation in an id, a missing crosswalk row', () => {
    const collision = fixture();
    collision.records.formes.push(rec('bulbasaur', { key: 'bulbasaur-two' }));
    expect(failing(collision)).toContain(PRESENCE_CHECKS.ids);

    const key = fixture();
    key.records.moves[2]!.key = 'tackle-2';
    expect(failing(key)).toContain(PRESENCE_CHECKS.ids);

    const generation = fixture();
    generation.records.moves.push(rec('tackle-gen2', { sourceIds: { showdown: 'tacklegen2', pokeapi: 'tackle-gen2' } }));
    expect(checkPresence(generation).some(f => f.check === PRESENCE_CHECKS.ids && f.message.includes('generation or game'))).toBe(true);

    const game = fixture();
    game.records.formes.push(rec('pikachu-red-blue', { sourceIds: { showdown: 'pikachuredblue', pokeapi: 'pikachu-red-blue' } }));
    expect(checkPresence(game).some(f => f.check === PRESENCE_CHECKS.ids && f.message.includes('generation or game'))).toBe(true);

    const crosswalk = fixture();
    crosswalk.itemPkmnOnly = [];
    expect(failing(crosswalk)).toContain(PRESENCE_CHECKS.ids);

    const stray = fixture();
    stray.itemPkmnOnly = ['old-berry', 'potion'];
    expect(failing(stray)).toContain(PRESENCE_CHECKS.ids);
  });

  test('check 29: a DLC roster must be byte-equal to its base', () => {
    const input = fixture();
    input.rosters['the-teal-mask']!.items!.present.push('old-berry');
    expect(failing(input)).toContain(PRESENCE_CHECKS.dlcRoster);
  });

  test('check 30: a DLC roster follows its base game for exception entries', () => {
    const input = fixture();
    for (const id of ['scarlet-violet', 'the-teal-mask']) input.rosters[id]!.moves = kindRoster(['nihil-light'], { unknown: ['tackle'] });
    input.exceptions = new Map([...input.exceptions, [exceptionKey('moves', 'tackle', 'scarlet-violet', 'unknown'), 'unknown' as const]]);
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.rosterShape);
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.dlcRoster);
  });

  test('check 30: roster shape', () => {
    const key = fixture();
    key.rosters.colosseum!.formes = kindRoster([]);
    expect(failing(key)).toContain(PRESENCE_CHECKS.rosterShape);

    const missing = fixture();
    delete missing.rosters['red-blue']!.items;
    expect(failing(missing)).toContain(PRESENCE_CHECKS.rosterShape);

    const unsorted = fixture();
    unsorted.rosters['red-blue']!.formes!.present = ['oddish', 'bulbasaur'];
    expect(failing(unsorted)).toContain(PRESENCE_CHECKS.rosterShape);

    const unobtainable = fixture();
    unobtainable.rosters['scarlet-violet']!.items!.unobtainable = ['potion', 'old-berry'];
    unobtainable.rosters['the-teal-mask']!.items!.unobtainable = ['potion', 'old-berry'];
    expect(failing(unobtainable)).toContain(PRESENCE_CHECKS.rosterShape);

    const stray = fixture();
    stray.rosters['red-blue']!.items!.unknown = ['potion'];
    expect(failing(stray)).toContain(PRESENCE_CHECKS.rosterShape);

    const scope = fixture();
    scope.rosters.xd!.moves!.unknown = ['nihil-light'];
    expect(failing(scope)).toContain(PRESENCE_CHECKS.rosterShape);
  });

  test('check 43: an absent abilities mechanic means no present ability', () => {
    expect(failing(fixture())).not.toContain(PRESENCE_CHECKS.absentMechanic);
    const present = fixture();
    present.rosters['red-blue']!.abilities = kindRoster(['stench']);
    expect(failing(present)).toContain(PRESENCE_CHECKS.absentMechanic);
  });

  test('a not-in-sources abilities mechanic means no abilities roster key', () => {
    const keyed = fixture();
    keyed.abilitiesMechanic = { ...keyed.abilitiesMechanic, 'legends-za': { state: 'not-in-sources' } };
    expect(failing(keyed)).toContain(PRESENCE_CHECKS.unsourcedMechanic);
    const keyless = fixture();
    keyless.abilitiesMechanic = { ...keyless.abilitiesMechanic, 'legends-za': { state: 'not-in-sources' } };
    keyless.coverage = { ...keyless.coverage, 'legends-za': { ...ZA, abilities: 'not-in-sources' } };
    delete keyless.rosters['legends-za']!.abilities;
    expect(failing(keyless)).not.toContain(PRESENCE_CHECKS.unsourcedMechanic);
  });

  test('check 31: Shadow moves are present only in Colosseum and XD', () => {
    const leaked = fixture();
    put(leaked, 'red-blue', 'moves', 'shadow-rush');
    expect(failing(leaked)).toContain(PRESENCE_CHECKS.shadow);

    const dropped = fixture();
    dropped.rosters.xd!.moves = kindRoster([], { unknown: ['nihil-light', 'shadow-rush', 'tackle'] });
    expect(failing(dropped)).toContain(PRESENCE_CHECKS.shadow);
  });

  test('Z-A: a PokeAPI legends-za move the mod marks absent fails, unless excused', () => {
    const input = fixture();
    input.records.moves.push(rec('stray-move', { introducedIn: 9 }));
    input.learnRows.push({ pokemon: { name: 'bulbasaur' }, move: { name: 'stray-move' }, versiongroup: { name: 'legends-za' } });
    const found = checkPresence(input).filter(f => f.check === PRESENCE_CHECKS.zaListing);
    expect(found).toHaveLength(1);
    expect(found[0]!.message).toContain('stray-move');

    input.conflicts = new ExceptionSet('history-conflicts', [{ key: 'move:stray-move:presence:legends-za', reason: 'The mod keeps its absence.', added: '2026-12-05' }]);
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.zaListing);
    expect(input.conflicts.stale()).toEqual([]);
  });

  test('Z-A: a PokeAPI legends-za forme the mod marks absent fails', () => {
    const input = fixture();
    input.records.formes.push(rec('hidden', { introducedIn: 9 }));
    input.learnRows.push({ pokemon: { name: 'hidden' }, move: { name: 'tackle' }, versiongroup: { name: 'legends-za' } });
    const found = checkPresence(input).filter(f => f.check === PRESENCE_CHECKS.zaListing);
    expect(found).toHaveLength(1);
    expect(found[0]!.message).toContain('hidden');
  });

  test('Z-A: Nihil Light fails without its cited present entry', () => {
    const input = fixture();
    input.rosters['legends-za']!.moves = kindRoster(['tackle']);
    expect(checkPresence(input).some(f => f.check === PRESENCE_CHECKS.zaListing && f.message.includes('nihil-light'))).toBe(true);
  });
});

describe("Let's Go listing", () => {
  const LG = 'lets-go-pikachu-lets-go-eevee';

  test("a PokeAPI Let's Go move the mod's learnsets lack fails, unless excused", () => {
    const input = fixture();
    input.rosters = { ...input.rosters, [LG]: { moves: kindRoster(['tackle']) } };
    input.learnRows.push({ pokemon: { name: 'bulbasaur' }, move: { name: 'tackle' }, versiongroup: { name: LG } });
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.letsGoListing);
    input.learnRows.push({ pokemon: { name: 'bulbasaur' }, move: { name: 'nihil-light' }, versiongroup: { name: LG } });
    const found = checkPresence(input).filter(f => f.check === PRESENCE_CHECKS.letsGoListing);
    expect(found).toHaveLength(1);
    expect(found[0]!.message).toContain('nihil-light');
    input.conflicts = new ExceptionSet('history-conflicts', [{ key: `move:nihil-light:presence:${LG}`, reason: 'Cited.', added: '2026-12-07' }]);
    expect(failing(input)).not.toContain(PRESENCE_CHECKS.letsGoListing);
  });
});

describe('exceptions/presence-unknown.json', () => {
  test("holds Struggle as a cited present entry for Let's Go", async () => {
    const set = await loadExceptions('presence-unknown', new URL('../../exceptions', import.meta.url).pathname);
    const entry = set.entries().find(e => e.key === 'move:struggle:lets-go-pikachu-lets-go-eevee:present');
    expect(entry?.reason).toContain('PP');
  });

  test('holds Struggle as a cited present entry for Legends: Arceus', async () => {
    const set = await loadExceptions('presence-unknown', new URL('../../exceptions', import.meta.url).pathname);
    const entry = set.entries().find(e => e.key === 'move:struggle:legends-arceus:present');
    expect(hasCitation(entry?.reason ?? '')).toBe(true);
    expect(entry?.reason).toContain('MoveInfo8a');
    expect(parsePresenceKey(entry!.key, new Set(['legends-arceus']))).toEqual({ kind: 'moves', id: 'struggle', group: 'legends-arceus', state: 'present' });
  });

  test('holds Nihil Light as a cited present entry for legends-za', async () => {
    const set = await loadExceptions('presence-unknown', 'exceptions');
    expect(set.errors).toEqual([]);
    const entry = set.entries().find(e => e.key === 'move:nihil-light:legends-za:present');
    expect(entry).toBeDefined();
    expect(entry!.reason).toContain('PokeAPI');
    expect(parsePresenceKey(entry!.key, new Set(['legends-za']))).toEqual({ kind: 'moves', id: 'nihil-light', group: 'legends-za', state: 'present' });
  });
});
