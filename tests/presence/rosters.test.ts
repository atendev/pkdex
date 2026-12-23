import { Dex } from '@pkmn/dex';
import { describe, expect, test } from 'bun:test';
import { buildRosters, citedOverrides, exceptionKey, parsePresenceKey, type PresenceEntity, type RosterInput } from '../../scripts/presence/rosters';
import { createScope, createVerdict, demoteBattleOnly, hasOwnPresenceSource, verdictOf } from '../../scripts/presence/sources';
import { PKMN_MODS } from '../../scripts/history/mods';
import type { ZaMod } from '../../scripts/history/zaMod';
import presenceExceptions from '../../exceptions/presence-unknown.json';

const za: ZaMod = { formes: new Map([['pikachu', true], ['hidden', false]]), learnsets: new Map(), moves: new Set(['thunderbolt']), baseStats: new Map() };
const verdict = createVerdict({ za, shadowMoves: { colosseum: new Set(['shadow-rush']), xd: new Set(['shadow-rush', 'shadow-blast']) } });
const g = (id: string, generation: number) => ({ id, generation });
const e = (showdown: string, extra: Partial<PresenceEntity> = {}): PresenceEntity => ({ id: showdown, showdown, ...extra });

describe('createVerdict', () => {
  test('mainline groups use the generation filter', () => {
    expect(verdict(g('yellow', 1), 'formes', e('bulbasaur'))).toBe('present');
    expect(verdict(g('yellow', 1), 'formes', e('chikorita'))).toBe('absent');
    expect(verdict(g('sword-shield', 8), 'formes', e('chikorita'))).toBe('absent');
    expect(verdict(g('ultra-sun-ultra-moon', 7), 'abilities', e('intrepidsword'))).toBe('absent');
  });

  test('sub-mods give their groups their own presence', () => {
    expect(verdict(g('platinum', 4), 'formes', e('giratinaorigin'))).toBe('present');
    // Diamond-Pearl has no sub-mod, so it takes the generation's value: the known case of check 23.
    expect(verdict(g('diamond-pearl', 4), 'formes', e('giratinaorigin'))).toBe('present');
    expect(verdict(g('ruby-sapphire', 3), 'formes', e('giratinaorigin'))).toBe('absent');
  });

  test.each([
    ['ruby-sapphire', 3, 6],
    ['firered-leafgreen', 3, 35],
    ['black-white', 5, 10],
  ] as const)('%s item marks come from its sub-mod and move no item between present and absent', (id, generation, marks) => {
    const gen = Dex.forGen(generation);
    const ids = new Set([...gen.items.all().map(item => item.id as string), ...Object.keys(PKMN_MODS[id]!.data.Items!)]);
    let added = 0;
    for (const item of ids) {
      const before = verdictOf(gen.items.get(item), generation);
      const after = verdict(g(id, generation), 'items', e(item));
      if (after === before) continue;
      expect([item, before, after]).toEqual([item, 'present', 'unobtainable']);
      added++;
    }
    expect(added).toBe(marks);
    expect(hasOwnPresenceSource(id, 'items', za)).toBe(true);
  });

  test.each([
    ['x-y', 6, 'altarianite audinite beedrillite blueorb cameruptite diancite galladite glalitite lopunnite metagrossite pidgeotite redorb sablenite salamencite sceptilite sharpedonite slowbronite steelixite swampertite', 'custapberry jabocaberry latiasite latiosite micleberry rowapberry'],
    ['sun-moon', 7, 'kommoniumz lunaliumz lycaniumz mimikiumz solganiumz ultranecroziumz', ''],
  ] as const)('%s item rows come from its mod: later items are absent and unobtainable ones marked', (id, generation, absent, marked) => {
    const gen = Dex.forGen(generation);
    const ids = new Set([...gen.items.all().map(item => item.id as string), ...Object.keys(PKMN_MODS[id]!.data.Items!)]);
    const changed: Record<string, string[]> = { absent: [], unobtainable: [] };
    for (const item of ids) {
      const before = verdictOf(gen.items.get(item), generation);
      const after = verdict(g(id, generation), 'items', e(item));
      if (after === before) continue;
      expect([item, before]).toEqual([item, 'present']);
      changed[after]!.push(item);
    }
    expect(changed.absent!.sort().join(' ')).toBe(absent);
    expect(changed.unobtainable!.sort().join(' ')).toBe(marked);
    expect(hasOwnPresenceSource(id, 'items', za)).toBe(true);
  });

  test('Champions ability marks come from its mod', () => {
    const gen = Dex.forGen(9);
    const ids = new Set([...gen.abilities.all().map(ability => ability.id as string), ...Object.keys(PKMN_MODS.champions!.data.Abilities!)]);
    const changed: string[] = [];
    for (const ability of ids) {
      const before = verdictOf(gen.abilities.get(ability), 9);
      const after = verdict(g('champions', 9), 'abilities', e(ability));
      if (after === before) continue;
      expect([ability, before, after]).toEqual([ability, 'absent', 'present']);
      changed.push(ability);
    }
    expect(changed.sort()).toEqual(['auraguard', 'dragonize', 'eelevate', 'firemane', 'megasol', 'piercingdrill', 'spicyspray']);
    expect(hasOwnPresenceSource('champions', 'abilities', za)).toBe(true);
    expect(hasOwnPresenceSource('scarlet-violet', 'abilities', za)).toBe(false);
  });

  test('an absent abilities mechanic a mod sets is the group\'s own presence source, a generation-wide one is not', () => {
    const lets = 'lets-go-pikachu-lets-go-eevee';
    expect(hasOwnPresenceSource(lets, 'abilities', za)).toBe(false);
    expect(hasOwnPresenceSource(lets, 'abilities', za, { state: 'absent', source: '@pkmn/mods' })).toBe(true);
    expect(hasOwnPresenceSource('crystal', 'abilities', za, { state: 'absent', source: '@pkmn/dex' })).toBe(false);
    expect(hasOwnPresenceSource('legends-za', 'abilities', za, { state: 'not-in-sources' })).toBe(false);
    expect(hasOwnPresenceSource(lets, 'items', za, { state: 'absent', source: '@pkmn/mods' })).toBe(false);
  });

  test('BDSP ability marks come from its mod, and no species its learnsets hold carries a marked ability', () => {
    const gen = Dex.forGen(8);
    const bdsp = g('brilliant-diamond-shining-pearl', 8);
    const changed: string[] = [];
    for (const ability of gen.abilities.all().map(entry => entry.id as string)) {
      const before = verdictOf(gen.abilities.get(ability), 8);
      const after = verdict(bdsp, 'abilities', e(ability));
      if (after === before) continue;
      expect([ability, before, after]).toEqual([ability, 'present', 'absent']);
      changed.push(ability);
    }
    expect(changed.sort()).toEqual(['asoneglastrier', 'asonespectrier', 'chillingneigh', 'curiousmedicine', 'dragonsmaw', 'grimneigh', 'quickdraw', 'transistor', 'unseenfist']);
    expect(hasOwnPresenceSource('brilliant-diamond-shining-pearl', 'abilities', za)).toBe(true);
    const learnsets = PKMN_MODS['brilliant-diamond-shining-pearl']!.data.Learnsets!;
    const carriers = gen.species.all().filter(species => Object.values(species.abilities).some(name => changed.includes(gen.abilities.get(name as string).id as string)));
    expect(carriers.length).toBeGreaterThan(0);
    expect(carriers.filter(species => species.id in learnsets).map(species => species.id)).toEqual([]);
    expect(carriers.filter(species => verdict(bdsp, 'formes', e(species.id)) !== 'absent').map(species => species.id)).toEqual([]);
  });

  test('BDSP formes are the mod\'s learnset and FormatsData rows, its three Past marks, and the formes that follow a listed species', () => {
    const bdsp = g('brilliant-diamond-shining-pearl', 8);
    const data = PKMN_MODS['brilliant-diamond-shining-pearl']!.data;
    const gen = Dex.forGen(8);
    const marked = ['beedrillmega', 'eternatuseternamax', 'pidgeotmega'];
    const cap = new Set(gen.species.all().filter(species => species.isNonstandard === 'CAP').map(species => species.id as string));
    const rows = [...new Set([...Object.keys(data.Learnsets!), ...Object.keys(data.FormatsData!)])].filter(id => !marked.includes(id) && !cap.has(id));
    // Gastrodon-East, Cherrim-Sunshine and the Burmy cloaks have no row of their own and follow their listed base species.
    const following = ['burmysandy', 'burmytrash', 'cherrimsunshine', 'gastrodoneast', 'shelloseast'];
    const present = gen.species.all().map(species => species.id as string).filter(id => verdict(bdsp, 'formes', e(id)) === 'present');
    expect(Object.entries(data.FormatsData!).filter(([, row]) => row.isNonstandard).map(([id]) => id).sort()).toEqual(marked);
    expect(present.sort()).toEqual([...rows.filter(id => gen.species.get(id).exists), ...following].sort());
    expect(present.length).toBe(530);
    for (const id of [...marked, ...cap]) expect([id, verdict(bdsp, 'formes', e(id))]).toEqual([id, 'absent']);
    // Species the games lack, and Galar, Alola, Gigantamax and cap formes of species they have.
    for (const id of ['calyrex', 'urshifu', 'regieleki', 'slowbrogalar', 'meowthgalar', 'raichualola', 'venusaurgmax', 'pikachuhoenn', 'pichuspikyeared']) expect([id, verdict(bdsp, 'formes', e(id))]).toEqual([id, 'absent']);
    // Battle formes the games have sit in FormatsData with no learnset row of their own.
    for (const id of ['giratinaorigin', 'shayminsky', 'deoxysattack', 'arceusfire', 'castformsunny', 'rotomwash', 'garchomp']) expect([id, verdict(bdsp, 'formes', e(id))]).toEqual([id, 'present']);
  });

  // The mod has no Special Order row, so its dex keeps Future while the three Tatsugiri Megas carry it there.
  test('Special Order is the one ability a Champions forme carries that the mod reads absent, and a cited entry holds it', () => {
    const gen = Dex.forGen(9);
    const champions = g('champions', 9);
    const abilitiesOf = (species: { abilities: object }) => Object.values(species.abilities).filter(Boolean).map(name => gen.abilities.get(name as string).id as string);
    const present = gen.species.all().filter(species => verdict(champions, 'formes', e(species.id)) === 'present');
    const carried = new Set(present.flatMap(abilitiesOf));
    expect([...carried].filter(ability => verdict(champions, 'abilities', e(ability)) !== 'present')).toEqual(['specialorder']);
    expect(present.filter(species => abilitiesOf(species).includes('specialorder')).map(species => species.id as string).sort())
      .toEqual(['tatsugiricurlymega', 'tatsugiridroopymega', 'tatsugiristretchymega']);
    expect(presenceExceptions.entries.map(entry => entry.key)).toContain('ability:special-order:champions:present');
  });

  test('a Champions battle forme with no mod row is absent when the formes it battles from are', () => {
    const rows = PKMN_MODS.champions!.data.FormatsData!;
    const gen = Dex.forGen(9);
    const champions = g('champions', 9);
    const changed = gen.species.all()
      .filter(species => species.battleOnly && !(species.id in rows) && verdict(champions, 'formes', e(species.id)) !== verdictOf(species, 9))
      .map(species => species.id as string);
    expect(changed.sort()).toEqual([
      'cramorantgorging', 'cramorantgulping', 'eiscuenoice', 'meloettapirouette', 'miniormeteor', 'ogerponcornerstonetera',
      'ogerponhearthflametera', 'ogerpontealtera', 'ogerponwellspringtera', 'terapagosterastal',
    ]);
    for (const id of changed) expect([id, verdict(champions, 'formes', e(id))]).toEqual([id, 'absent']);
    // Floette-Mega battles from Floette-Eternal, which the mod lists, not from the absent plain Floette.
    expect(verdict(champions, 'formes', e('floette'))).toBe('absent');
    expect(verdict(champions, 'formes', e('floettemega'))).toBe('present');
    expect(verdict(g('scarlet-violet', 9), 'formes', e('terapagosterastal'))).toBe('present');
  });

  test.each([
    ['present', ['a'], 'absent'],
    ['unobtainable', 'a', 'absent'],
    ['present', ['a', 'b'], 'absent'],
    ['present', ['a', 'here'], 'present'],
    ['unobtainable', 'here', 'unobtainable'],
    ['absent', 'here', 'absent'],
    ['present', undefined, 'present'],
  ] as const)('a %s forme that battles from %p reads %s', (own, battleOnly, expected) => {
    expect(demoteBattleOnly(own, battleOnly, name => (name === 'here' ? 'present' : 'absent'))).toBe(expected);
  });

  test('G-Max moves are present in Generation 8 only', () => {
    expect(verdict(g('sword-shield', 8), 'moves', e('gmaxwildfire'))).toBe('present');
    expect(verdict(g('scarlet-violet', 9), 'moves', e('gmaxwildfire'))).toBe('absent');
  });

  test("Let's Go lists its formes in FormatsData and Legends: Arceus its own", () => {
    const lg = g('lets-go-pikachu-lets-go-eevee', 7);
    expect(verdict(lg, 'formes', e('meltan'))).toBe('present');
    expect(verdict(lg, 'formes', e('chikorita'))).toBe('unlisted');
    expect(verdict(g('legends-arceus', 8), 'formes', e('wyrdeer'))).toBe('present');
    expect(verdict(g('legends-arceus', 8), 'formes', e('bulbasaur'))).toBe('absent');
  });

  test("Let's Go lists a move when its mod learnsets hold it, not every Generation 7 move", () => {
    const lg = g('lets-go-pikachu-lets-go-eevee', 7);
    for (const move of ['tackle', 'visegrip', 'zippyzap', 'pikapapow', 'veeveevolley']) expect(verdict(lg, 'moves', e(move))).toBe('present');
    for (const move of ['fling', 'naturalgift', 'hiddenpower', 'catastropika']) expect(verdict(lg, 'moves', e(move))).toBe('absent');
    expect(hasOwnPresenceSource('lets-go-pikachu-lets-go-eevee', 'moves', za)).toBe(true);
  });

  test('Legends: Arceus lists a move when its mod learnsets hold it', () => {
    const la = g('legends-arceus', 8);
    expect(verdict(la, 'moves', e('barbbarrage'))).toBe('present');
    expect(verdict(la, 'moves', { ...e('barbbarrage'), introducedIn: 8 })).toBe('present');
    expect(verdict(la, 'moves', e('tackle'))).toBe('present');
    expect(verdict(la, 'moves', e('surf'))).toBe('absent');
  });

  test('Z-A and Mega Dimension read the gen9legends mod', () => {
    expect(verdict(g('legends-za', 9), 'formes', e('pikachu'))).toBe('present');
    expect(verdict(g('legends-za', 9), 'formes', e('hidden'))).toBe('absent');
    expect(verdict(g('legends-za', 9), 'moves', e('thunderbolt'))).toBe('present');
    expect(verdict(g('mega-dimension', 9), 'moves', e('tackle'))).toBe('absent');
  });

  test('Shadow moves are present in Colosseum and XD only; PokeAPI-only items follow itemgameindex', () => {
    const shadow: PresenceEntity = { id: 'shadow-rush', type: 'shadow' };
    expect(verdict(g('xd', 3), 'moves', shadow)).toBe('present');
    expect(verdict(g('emerald', 3), 'moves', shadow)).toBe('absent');
    const blast: PresenceEntity = { id: 'shadow-blast', type: 'shadow' };
    expect(verdict(g('xd', 3), 'moves', blast)).toBe('present');
    expect(verdict(g('colosseum', 3), 'moves', blast)).toBe('absent');
    expect(verdict(g('emerald', 3), 'items', { id: 'odd-item', gameGenerations: [3, 4] })).toBe('present');
    expect(verdict(g('platinum', 5), 'items', { id: 'odd-item', gameGenerations: [3, 4] })).toBe('absent');
    expect(verdict(g('emerald', 3), 'formes', { id: 'nothing-known' })).toBe('unlisted');
  });

  test('BDSP items are partial: the scope is the mod item table', () => {
    const scope = createScope();
    const bd = g('brilliant-diamond-shining-pearl', 8);
    expect(scope(bd, 'items', e('assaultvest'))).toBe(true);
    expect(scope(bd, 'items', e('oldrod'))).toBe(false);
    expect(scope(g('xd', 3), 'moves', { id: 'shadow-rush', type: 'shadow' })).toBe(true);
    expect(scope(g('xd', 3), 'moves', e('tackle'))).toBe(false);
  });

  test('Arceus items are partial: the scope is the bag list', () => {
    const scope = createScope({ formes: [], arceusBag: new Set(['potion']) });
    expect(scope(g('legends-arceus', 8), 'items', { id: 'potion' })).toBe(true);
    expect(scope(g('legends-arceus', 8), 'items', { id: 'choice-band' })).toBe(false);
  });
});

const base = (over: Partial<RosterInput> = {}): RosterInput => ({
  groups: [g('a', 3), g('b', 3), g('a-dlc', 3), g('c', 4)],
  coverage: {
    a: { formes: 'sourced', moves: 'partial', abilities: 'sourced', items: 'not-in-sources' },
    b: { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' },
    'a-dlc': { formes: 'sourced', moves: 'partial', abilities: 'sourced', items: 'not-in-sources' },
    c: { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' },
  },
  entities: {
    formes: [{ id: 'z' }, { id: 'b-forme' }, { id: 'a-forme' }],
    moves: [{ id: 'm1', type: 'shadow' }, { id: 'm2' }],
    abilities: [{ id: 'ab' }],
    items: [{ id: 'i' }],
  },
  dlcBase: { 'a-dlc': 'a' },
  verdict: (group, kind, entity) => (entity.id === 'z' && group.id === 'c' ? 'unobtainable' : entity.id === 'a-forme' || entity.id === 'z' || entity.id === 'm1' || entity.id === 'ab' || entity.id === 'i' ? 'present' : 'absent'),
  inScope: (_g, _k, entity) => entity.type === 'shadow',
  exceptions: new Map(),
  ...over,
});

describe('buildRosters', () => {
  test('sorts IDs, lists unobtainable IDs inside present and drops not-in-sources kinds', () => {
    const rosters = buildRosters(base());
    expect(rosters.c!.formes).toEqual({ present: ['a-forme', 'z'], unobtainable: ['z'] });
    expect(rosters.a!.items).toBeUndefined();
    expect(Object.keys(rosters.a!)).toEqual(['formes', 'moves', 'abilities']);
  });

  test('a partial kind lists entities outside its scope as unknown', () => {
    expect(buildRosters(base()).a!.moves).toEqual({ present: ['m1'], unknown: ['m2'] });
  });

  test('a present exception reads present outside a partial scope', () => {
    const exceptions = new Map([[exceptionKey('moves', 'm2', 'a', 'present'), 'present' as const]]);
    expect(buildRosters(base({ exceptions })).a!.moves).toEqual({ present: ['m1', 'm2'] });
  });

  test('a DLC group copies its base game and shares no object with it', () => {
    const rosters = buildRosters(base());
    expect(JSON.stringify(rosters['a-dlc'])).toBe(JSON.stringify(rosters.a));
    expect(rosters['a-dlc']).not.toBe(rosters.a);
  });

  test('exceptions make one pair unknown or present', () => {
    const exceptions = new Map<string, 'unknown' | 'present'>([[exceptionKey('formes', 'a-forme', 'b', 'unknown'), 'unknown'], [exceptionKey('formes', 'b-forme', 'b', 'present'), 'present']]);
    expect(buildRosters(base({ exceptions })).b!.formes).toEqual({ present: ['b-forme', 'z'], unknown: ['a-forme'] });
  });

  test('an absent exception leaves the cell out of every list, whatever the source says', () => {
    const exceptions = new Map([
      [exceptionKey('formes', 'z', 'c', 'absent'), 'absent' as const],
      [exceptionKey('moves', 'm2', 'a', 'absent'), 'absent' as const],
    ]);
    const rosters = buildRosters(base({ exceptions }));
    expect(rosters.c!.formes).toEqual({ present: ['a-forme'] });
    expect(rosters.a!.moves).toEqual({ present: ['m1'] });
    expect(rosters['a-dlc']!.moves).toEqual({ present: ['m1'] });
  });

  test('a group with no coverage row fails', () => {
    expect(() => buildRosters(base({ coverage: {} }))).toThrow('presence coverage');
  });
});

describe('parsePresenceKey', () => {
  const groups = new Set(['xd', 'legends-za']);
  test('accepts a well-formed key and names a malformed one', () => {
    expect(parsePresenceKey('forme:nihil-light:legends-za:present', groups)).toEqual({ kind: 'formes', id: 'nihil-light', group: 'legends-za', state: 'present' });
    expect(parsePresenceKey('move:x:nope:unknown', groups)).toContain('unknown version group');
    expect(parsePresenceKey('thing:x:xd:unknown', groups)).toContain('unknown kind');
    expect(parsePresenceKey('forme:x:xd:maybe', groups)).toContain('bad state');
    expect(parsePresenceKey('forme:x:xd:absent', groups)).toEqual({ kind: 'formes', id: 'x', group: 'xd', state: 'absent' });
  });
});

describe('citedOverrides', () => {
  test('keeps present and absent entries, which a source settles, and drops unknown and malformed ones', () => {
    const keys = ['move:a:xd:present', 'forme:b:legends-za:absent', 'item:c:xd:unknown', 'forme:d:nowhere:present'];
    expect(citedOverrides(keys, new Set(['xd', 'legends-za'])).map(o => `${o.kind}:${o.group}`)).toEqual(['moves:xd', 'formes:legends-za']);
  });
});

describe('the Champions abilities scope', () => {
  const champions = g('champions', 9);
  const gen = Dex.forGen(9);
  const formeEntities = gen.species.all().map(species => e(species.id as string));
  // pkdex has no record for these four, which the generation marks Past or leaves unnamed.
  const NO_RECORD = new Set(['noability', 'mountaineer', 'rebound', 'persistent']);
  const abilityIds = [...new Set([...gen.abilities.all().map(ability => ability.id as string), ...Object.keys(PKMN_MODS.champions!.data.Abilities!)])].filter(id => !NO_RECORD.has(id));
  /** `rows` stand in for mod ability rows: the scope and the verdict both read them. */
  const roster = (rows: Record<string, { isNonstandard?: string | null }> = {}) => buildRosters({
    groups: [champions],
    coverage: { champions: { formes: 'sourced', moves: 'not-in-sources', abilities: 'partial', items: 'not-in-sources' } },
    entities: { formes: formeEntities, moves: [], abilities: abilityIds.map(id => e(id, id === 'specialorder' ? { id: 'special-order' } : {})), items: [] },
    dlcBase: {},
    verdict: (group, kind, entity) => (kind === 'abilities' && entity.showdown !== undefined && entity.showdown in rows ? verdictOf(rows[entity.showdown], 9) : verdict(group, kind, entity)),
    inScope: createScope({ formes: formeEntities, abilityRows: { champions: { ...PKMN_MODS.champions!.data.Abilities as Record<string, { isNonstandard?: string | null }>, ...rows } } }),
    exceptions: new Map(presenceExceptions.entries.filter(entry => entry.key.includes(':champions:')).map(entry => [entry.key, entry.key.split(':').pop() as 'present' | 'absent'])),
  }).champions!;
  const modDex = Dex.mod(PKMN_MODS.champions!.id as never, JSON.parse(JSON.stringify(PKMN_MODS.champions!.data)) as never);
  const carriedBy = (present: readonly string[]) => new Set(present.flatMap(id => Object.values(modDex.species.get(id).abilities).filter(Boolean).map(name => modDex.abilities.get(name as string).id as string)));

  test('an ability no present forme carries reads unknown, and a carried one reads present', () => {
    const built = roster();
    const carried = carriedBy(built.formes!.present);
    const unknown = built.abilities!.unknown!;
    expect(unknown).toHaveLength(90);
    expect(unknown.filter(id => carried.has(id))).toEqual([]);
    expect([...carried].filter(id => id !== 'specialorder' && !built.abilities!.present.includes(id))).toEqual([]);
    expect(built.abilities!.present).toHaveLength(abilityIds.length - 90);
  });

  test('the seven abilities the mod adds and Special Order read present', () => {
    const present = new Set(roster().abilities!.present);
    for (const id of ['auraguard', 'dragonize', 'eelevate', 'firemane', 'megasol', 'piercingdrill', 'spicyspray', 'special-order']) expect([id, present.has(id)]).toEqual([id, true]);
  });

  test('an uncarried ability with a Past row in the mod reads absent, and one with a null mark stays unknown', () => {
    const built = roster({ ballfetch: { isNonstandard: 'Past' }, battery: { isNonstandard: null } });
    expect(roster().abilities!.unknown).toContain('ballfetch');
    expect(built.abilities!.unknown).not.toContain('ballfetch');
    expect(built.abilities!.present).not.toContain('ballfetch');
    expect(built.abilities!.unknown).toContain('battery');
  });

  test('the scope follows the forme roster and needs it', () => {
    const scope = createScope({ formes: formeEntities });
    expect(() => scope(champions, 'abilities', e('static'), {})).toThrow('forme roster');
    expect(scope(champions, 'abilities', e('static'), { formes: { present: ['pikachu'] } })).toBe(true);
    expect(scope(champions, 'abilities', e('ballfetch'), { formes: { present: ['pikachu'] } })).toBe(false);
    expect(scope(champions, 'abilities', e('static'), { formes: { present: ['bulbasaur'] } })).toBe(false);
  });
});

describe('the BDSP abilities scope', () => {
  const BDSP_ID = 'brilliant-diamond-shining-pearl';
  const bdsp = g(BDSP_ID, 8);
  const gen = Dex.forGen(9);
  const formeEntities = gen.species.all().map(species => e(species.id as string));
  const NO_RECORD = new Set(['noability', 'mountaineer', 'rebound', 'persistent']);
  const abilityIds = [...new Set([...gen.abilities.all().map(ability => ability.id as string), ...Object.keys(PKMN_MODS[BDSP_ID]!.data.Abilities!)])].filter(id => !NO_RECORD.has(id));
  const bdspRows = PKMN_MODS[BDSP_ID]!.data.Abilities as Record<string, { isNonstandard?: string | null }>;
  const roster = (rows: Record<string, { isNonstandard?: string | null }> = {}) => buildRosters({
    groups: [bdsp],
    coverage: { [BDSP_ID]: { formes: 'sourced', moves: 'not-in-sources', abilities: 'partial', items: 'not-in-sources' } },
    entities: { formes: formeEntities, moves: [], abilities: abilityIds.map(id => e(id)), items: [] },
    dlcBase: {},
    verdict: (group, kind, entity) => (kind === 'abilities' && entity.showdown !== undefined && entity.showdown in rows ? verdictOf(rows[entity.showdown], 8) : verdict(group, kind, entity)),
    inScope: createScope({ formes: formeEntities, abilityRows: { [BDSP_ID]: { ...bdspRows, ...rows } } }),
    exceptions: new Map(presenceExceptions.entries.filter(entry => entry.key.includes(`:${BDSP_ID}:`)).map(entry => [entry.key, entry.key.split(':').pop() as 'present' | 'absent'])),
  })[BDSP_ID]!;
  const modDex = Dex.mod(PKMN_MODS[BDSP_ID]!.id as never, JSON.parse(JSON.stringify(PKMN_MODS[BDSP_ID]!.data)) as never);
  const carriedBy = (present: readonly string[]) => new Set(present.flatMap(id => Object.values(modDex.species.get(id).abilities).filter(Boolean).map(name => modDex.abilities.get(name as string).id as string)));
  const MARKED = ['asoneglastrier', 'asonespectrier', 'chillingneigh', 'curiousmedicine', 'dragonsmaw', 'grimneigh', 'quickdraw', 'transistor', 'unseenfist'];

  test('the nine marked abilities read absent', () => {
    const built = roster();
    for (const id of MARKED) expect([id, built.abilities!.present.includes(id), built.abilities!.unknown?.includes(id)]).toEqual([id, false, false]);
  });

  test('an ability no present forme carries reads unknown, and a carried one reads present', () => {
    const built = roster();
    const carried = carriedBy(built.formes!.present);
    const unknown = built.abilities!.unknown!;
    expect(unknown.filter(id => carried.has(id))).toEqual([]);
    expect([...carried].filter(id => !built.abilities!.present.includes(id))).toEqual([]);
    for (const id of ['aerilate', 'battlebond', 'comatose', 'dancer', 'dazzling', 'deltastream', 'desolateland', 'galvanize', 'grasspelt', 'neuroforce', 'parentalbond', 'powerofalchemy', 'primordialsea', 'shieldsdown']) expect([id, unknown.includes(id)]).toEqual([id, true]);
    // 51 abilities are Generation 9, which a query reads `future`; the other 99 are the gap row's count.
    expect(unknown.filter(id => gen.abilities.get(id).gen === 9)).toHaveLength(51);
    expect(unknown.filter(id => gen.abilities.get(id).gen <= 8)).toHaveLength(99);
    expect(unknown).toHaveLength(150);
    expect(built.abilities!.present).toHaveLength(159);
  });

  test('an uncarried ability with a Past row in the mod reads absent, and one with a null mark stays unknown', () => {
    const built = roster({ ballfetch: { isNonstandard: 'Past' }, battery: { isNonstandard: null } });
    expect(roster().abilities!.unknown).toContain('ballfetch');
    expect(built.abilities!.unknown).not.toContain('ballfetch');
    expect(built.abilities!.present).not.toContain('ballfetch');
    expect(built.abilities!.unknown).toContain('battery');
  });

  test('the scope follows the forme roster and needs it', () => {
    const scope = createScope({ formes: formeEntities });
    expect(() => scope(bdsp, 'abilities', e('static'), {})).toThrow('forme roster');
    expect(scope(bdsp, 'abilities', e('static'), { formes: { present: ['pikachu'] } })).toBe(true);
    expect(scope(bdsp, 'abilities', e('comatose'), { formes: { present: ['pikachu'] } })).toBe(false);
    expect(scope(bdsp, 'abilities', e('quickdraw'), { formes: { present: ['pikachu'] } })).toBe(true);
  });
});
