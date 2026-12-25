import { describe, expect, test } from 'bun:test';
import { buildCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { buildLearnsets, checkDlcGroups, checkMachineJoin, type LearnsetsInput } from '../../scripts/build/learnsets.ts';
import { crossCheckLearnsets, type PkmnGen9Forme } from '../../scripts/build/learnsetCrossCheck.ts';
import { ExceptionSet } from '../../scripts/pipeline/exceptions.ts';
import type { RawLearnsetSupplement, RawMachine } from '../../scripts/pipeline/rawTypes.ts';
import { LearnsetFileSchema, MachinesSchema } from '../../scripts/schema/learnset.ts';
import type { Forme } from '../../scripts/schema/species.ts';
import golden from '../golden/learnsets.json';

type Method = RawLearnsetSupplement['movelearnmethod']['name'];

let nextId = 1;
const row = (pokemon: string, move: string, method: Method, vg: string, level: number | null = 0, order: number | null = null, enhancement: number | null = null): RawLearnsetSupplement => ({
  id: nextId++, pokemon: { name: pokemon }, move: { name: move }, movelearnmethod: { name: method },
  versiongroup: { name: vg, generation: { id: vg === 'scarlet-violet' ? 9 : 7 }, versions: [] },
  level: method === 'level-up' ? level : 0, order, enhancement_level: enhancement,
});
const machine = (item: string, move: string, vg: string): RawMachine => ({ id: nextId++, machine_number: 1, item: { name: item }, move: { name: move }, versiongroup: { name: vg } });
const forme = (id: string, extra: Partial<Forme> = {}): Forme => ({ id, species: id.split('-')[0]!, ...extra }) as Forme;

const MOVES = new Set(['flamethrower', 'ember', 'scratch', 'surf', 'swords-dance', 'moongeist-beam', 'sunsteel-strike', 'earthquake', 'hyper-beam']);
const ITEMS = new Set(['tm35', 'tm01', 'tm02']);
const crosswalk = buildCrosswalk({ entries: [] });

const FORMES = {
  charizard: forme('charizard'),
  'charizard-mega-x': forme('charizard-mega-x', { species: 'charizard', revertsTo: ['charizard'] }),
  arceus: forme('arceus'),
  'arceus-fire': forme('arceus-fire', { species: 'arceus', changesFrom: 'arceus' }),
  necrozma: forme('necrozma'),
  'necrozma-dusk-mane': forme('necrozma-dusk-mane', { species: 'necrozma', changesFrom: 'necrozma' }),
  'necrozma-dawn-wings': forme('necrozma-dawn-wings', { species: 'necrozma', changesFrom: 'necrozma' }),
  'necrozma-ultra': forme('necrozma-ultra', { species: 'necrozma', revertsTo: ['necrozma-dusk-mane', 'necrozma-dawn-wings'] }),
  ditto: forme('ditto'),
};

const ROWS: RawLearnsetSupplement[] = [
  row('charizard', 'ember', 'level-up', 'scarlet-violet', 1, 1),
  row('charizard', 'flamethrower', 'level-up', 'scarlet-violet', 34, 1),
  row('charizard', 'flamethrower', 'machine', 'scarlet-violet'),
  row('charizard', 'surf', 'machine', 'scarlet-violet'),
  row('charizard', 'ember', 'level-up', 'sun-moon', 1, 1),
  row('charizard-mega-x', 'ember', 'level-up', 'scarlet-violet', 1, 1),
  row('charizard-mega-x', 'flamethrower', 'level-up', 'scarlet-violet', 34, 1),
  row('charizard-mega-x', 'flamethrower', 'machine', 'scarlet-violet'),
  row('charizard-mega-x', 'surf', 'machine', 'scarlet-violet'),
  row('necrozma-dusk-mane', 'sunsteel-strike', 'level-up', 'sun-moon', 1, 1),
  row('necrozma-dawn-wings', 'moongeist-beam', 'level-up', 'sun-moon', 1, 1),
  row('arceus', 'hyper-beam', 'machine', 'scarlet-violet'),
];
const MACHINES: RawMachine[] = [machine('tm35', 'flamethrower', 'scarlet-violet'), machine('tm01', 'surf', 'scarlet-violet'), machine('tm02', 'earthquake', 'sun-moon'), machine('tm02', 'hyper-beam', 'scarlet-violet')];

const input = (extra: Partial<LearnsetsInput> = {}): LearnsetsInput => ({
  learnRows: ROWS, machineRows: MACHINES, formes: FORMES, moveIds: MOVES, itemIds: ITEMS, crosswalk, ...extra,
});
const errors = (r: ReturnType<typeof buildLearnsets>, check?: string) => r.findings.filter(f => f.severity === 'error' && (!check || f.check === check));

describe('DLC groups', () => {
  const BASE = { 'the-teal-mask': 'scarlet-violet' };
  const tm = (vg: string, number = 1, item = 'tm01', move = 'surf'): RawMachine => ({ ...machine(item, move, vg), machine_number: number });
  const messages = (learn: RawLearnsetSupplement[], machines: RawMachine[]) => checkDlcGroups(learn, machines, BASE).map(f => `${f.severity} ${f.check}: ${f.message}`);

  test('passes when the DLC group has no learnset rows and its machines are in the table of the group it expands', () => {
    expect(messages([row('ember', 'ember', 'level-up', 'scarlet-violet')], [tm('scarlet-violet'), tm('the-teal-mask'), tm('scarlet-violet', 2, 'tm02', 'earthquake')])).toEqual([]);
  });

  test('fails on learnset rows of a DLC group', () => {
    const rows = [row('ember', 'ember', 'level-up', 'the-teal-mask'), row('ember', 'scratch', 'level-up', 'the-teal-mask')];
    expect(messages(rows, [])).toEqual(['error dlc-learnsets: the-teal-mask has 2 PokeAPI learnset row(s), which a query for it would never read: it reads scarlet-violet']);
  });

  test.each([
    ['number', tm('the-teal-mask', 2)],
    ['item', tm('the-teal-mask', 1, 'tm02')],
    ['move', tm('the-teal-mask', 1, 'tm01', 'ember')],
  ])('fails on a DLC machine that differs by %s', (_, dlc) => {
    expect(messages([], [tm('scarlet-violet'), dlc])).toEqual([`error dlc-machines: the-teal-mask machine ${dlc.machine_number} (${dlc.item.name}, ${dlc.move.name}) is not in the scarlet-violet table`]);
  });
});

describe('learnsets', () => {
  const built = buildLearnsets(input());

  test('matches the golden records', () => {
    expect({
      charizard: built.learnsets.charizard,
      'charizard-mega-x': built.learnsets['charizard-mega-x'],
      machines: built.machines,
    }).toEqual(golden as never);
  });

  test('a clean fixture has no errors, and every file passes its schema', () => {
    expect(errors(built)).toEqual([]);
    for (const file of Object.values(built.learnsets)) expect(LearnsetFileSchema.safeParse(file).success).toBe(true);
    expect(MachinesSchema.safeParse(built.machines).success).toBe(true);
    expect(checkMachineJoin(built.learnsets, built.machines)).toEqual([]);
  });

  test('level-up entries carry level and order, other methods are bare moves, order stays absent when PokeAPI has none', () => {
    const sv = built.learnsets.charizard!.versionGroups['scarlet-violet']!;
    expect(sv['level-up']).toEqual([['ember', 1, 1], ['flamethrower', 34, 1]]);
    expect(sv.machine).toEqual(['flamethrower', 'surf']);
  });

  test('a mega whose rows match its revert target drops them and borrows marked copies', () => {
    const mega = built.learnsets['charizard-mega-x']!;
    expect(mega.borrowedFrom).toEqual({ 'scarlet-violet': ['charizard'], 'sun-moon': ['charizard'] });
    expect(mega.versionGroups).toEqual(built.learnsets.charizard!.versionGroups);
    expect(built.formes['charizard-mega-x']!.learnsetFrom).toEqual(['charizard']);
    expect(built.formes.charizard!.learnsetFrom).toBeUndefined();
  });

  test('a mega row that differs from the revert target is an error unless an exception lists forme and group', () => {
    const rows = [...ROWS, row('charizard-mega-x', 'scratch', 'level-up', 'sun-moon', 5, 1), row('charizard-mega-x', 'ember', 'level-up', 'sun-moon', 1, 1)];
    const bad = buildLearnsets(input({ learnRows: rows }));
    expect(errors(bad, 'learnset-battle-only-rows').map(f => f.message)).toEqual([expect.stringContaining('charizard-mega-x in sun-moon')]);

    const allowed = new ExceptionSet('learnset-battle-only-rows', [{ key: 'charizard-mega-x:sun-moon', reason: 'test', added: '2026-12-02' }]);
    const ok = buildLearnsets(input({ learnRows: rows, keptRowExceptions: allowed }));
    expect(errors(ok)).toEqual([]);
    expect(ok.learnsets['charizard-mega-x']!.versionGroups['sun-moon']!['level-up']).toEqual([['ember', 1, 1], ['scratch', 5, 1]]);
    expect(ok.learnsets['charizard-mega-x']!.borrowedFrom).toEqual({ 'scarlet-violet': ['charizard'] });
    expect(allowed.stale()).toEqual([]);
  });

  test('a mega row that matches on move, method and level but differs in order is an error', () => {
    const copies = ROWS.filter(r => r.pokemon.name === 'charizard' && r.versiongroup.name === 'sun-moon')
      .map(r => ({ ...r, id: nextId++, pokemon: { name: 'charizard-mega-x' }, order: r.move.name === 'ember' ? 9 : r.order }));
    const bad = buildLearnsets(input({ learnRows: [...ROWS, ...copies] }));
    expect(errors(bad, 'learnset-battle-only-rows')).toHaveLength(1);
  });

  test('a forme with no rows borrows from changesFrom, and one with neither rows nor a pointer has nothing', () => {
    expect(built.learnsets['arceus-fire']).toEqual({ versionGroups: built.learnsets.arceus!.versionGroups, borrowedFrom: { 'scarlet-violet': ['arceus'] } });
    expect(built.learnsets.ditto).toBeUndefined();
    expect(built.formes.ditto!.learnsetFrom).toBeUndefined();
  });

  test('a forme with its own rows keeps them despite changesFrom', () => {
    const r = buildLearnsets(input());
    expect(r.learnsets['necrozma-dusk-mane']!.borrowedFrom).toBeUndefined();
  });

  test('a battle-only forme with two revert targets borrows the union of their learnsets', () => {
    const ultra = built.learnsets['necrozma-ultra']!;
    expect(ultra.borrowedFrom).toEqual({ 'sun-moon': ['necrozma-dawn-wings', 'necrozma-dusk-mane'] });
    expect(ultra.versionGroups['sun-moon']!['level-up']).toEqual([['moongeist-beam', 1, 1], ['sunsteel-strike', 1, 1]]);
    expect(built.formes['necrozma-ultra']!.learnsetFrom).toEqual(['necrozma-dawn-wings', 'necrozma-dusk-mane']);
  });

  test('a pointer cycle is an error', () => {
    const formes = { ...FORMES, a: forme('a', { revertsTo: ['b'] }), b: forme('b', { revertsTo: ['a'] }) };
    expect(errors(buildLearnsets(input({ formes })), 'learnset-pointers')[0]!.message).toContain('a → b → a');
  });

  test('exact duplicates and conflicting rows fail the build', () => {
    const dup = buildLearnsets(input({ learnRows: [...ROWS, row('charizard', 'ember', 'level-up', 'sun-moon', 1, 1)] }));
    expect(errors(dup, 'learnset-duplicates')).toHaveLength(1);
    const conflict = buildLearnsets(input({ learnRows: [...ROWS, row('charizard', 'ember', 'level-up', 'sun-moon', 1, 2)] }));
    expect(errors(conflict, 'learnset-conflicts')).toHaveLength(1);
  });

  test('the same move at several levels or by several methods stays as several records', () => {
    const r = buildLearnsets(input({ learnRows: [...ROWS, row('ditto', 'ember', 'level-up', 'scarlet-violet', 1, 1), row('ditto', 'ember', 'level-up', 'scarlet-violet', 10, null), row('ditto', 'ember', 'machine', 'scarlet-violet')] }));
    expect(errors(r)).toEqual([]);
    const sv = r.learnsets.ditto!.versionGroups['scarlet-violet']!;
    expect(sv['level-up']).toEqual([['ember', 1, 1], ['ember', 10, null]]);
    expect(sv.machine).toEqual(['ember']);
  });

  test('an unknown learn method fails instead of being cast', () => {
    const r = buildLearnsets(input({ learnRows: [...ROWS, row('charizard', 'ember', 'teleport' as Method, 'sun-moon')] }));
    expect(errors(r, 'learnset-methods')).toHaveLength(1);
  });

  test('an enhancement level appears only in the two enhancement groups and stays above the level', () => {
    const outside = buildLearnsets(input({ learnRows: [...ROWS, row('charizard', 'scratch', 'level-up', 'scarlet-violet', 5, 1, 9)] }));
    expect(errors(outside, 'learnset-enhancement')).toHaveLength(1);
    const inside = buildLearnsets(input({ learnRows: [...ROWS, row('charizard', 'scratch', 'level-up', 'legends-za', 5, 1, 9), row('charizard', 'surf', 'reminder', 'legends-za', 0, null, 4)] }));
    expect(errors(inside)).toEqual([]);
    expect(inside.learnsets.charizard!.versionGroups['legends-za']).toEqual({ 'level-up': [['scratch', 5, 1, 9]], reminder: [['surf', null, null, 4]] });
    const low = buildLearnsets(input({ learnRows: [...ROWS, row('charizard', 'scratch', 'level-up', 'legends-za', 5, 1, 5)] }));
    expect(errors(low, 'learnset-enhancement')).toHaveLength(1);
  });

  test('a row with no forme or move match is an error', () => {
    expect(errors(buildLearnsets(input({ learnRows: [...ROWS, row('missingno', 'ember', 'level-up', 'sun-moon', 1, 1)] })), 'learnset-rows')).toHaveLength(1);
    expect(errors(buildLearnsets(input({ learnRows: [...ROWS, row('charizard', 'nonmove', 'level-up', 'sun-moon', 1, 1)] })), 'learnset-rows')).toHaveLength(1);
  });

  test('two machines for one (version group, move) fail the build', () => {
    const r = buildLearnsets(input({ machineRows: [...MACHINES, machine('tm02', 'flamethrower', 'scarlet-violet')] }));
    expect(errors(r, 'learnset-machines')).toHaveLength(1);
  });

  test('the machine join fails a machine learn entry with no machine for its version group and move', () => {
    const r = buildLearnsets(input({ machineRows: MACHINES.filter(m => m.move.name !== 'surf') }));
    const join = checkMachineJoin(r.learnsets, r.machines);
    expect(join.map(f => f.check)).toEqual(['learnset-machine-join']);
    expect(join[0]!.message).toContain('scarlet-violet/surf (2 forme(s))');
  });
});

describe('learnset cross-check', () => {
  const learnsets = buildLearnsets(input()).learnsets;
  const sv = (moves: PkmnGen9Forme['moves'], extra: Partial<PkmnGen9Forme> = {}): PkmnGen9Forme => ({ own: true, moves, ...extra });
  const matching = {
    charizard: sv({ ember: { methods: ['level-up'], levels: [1] }, flamethrower: { methods: ['level-up', 'machine'], levels: [34] }, surf: { methods: ['machine'], levels: [] } }),
  };
  const run = (pkmn: Record<string, PkmnGen9Forme>, allow: ExceptionSet = new ExceptionSet('learnset-cross-check', [])) =>
    crossCheckLearnsets({ learnsets, formes: FORMES, pkmn, allowlist: allow });

  test('@pkmn 9L1 matches a PokeAPI level-up 1 row or, when PokeAPI lists reminder instead, that reminder row', () => {
    expect(run(matching).deltas).toEqual([]);
    const withReminder = buildLearnsets(input({ learnRows: [...ROWS.filter(x => !(x.pokemon.name === 'charizard' && x.move.name === 'ember' && x.versiongroup.name === 'scarlet-violet')), row('charizard', 'ember', 'reminder', 'scarlet-violet')] })).learnsets;
    const ok = crossCheckLearnsets({ learnsets: withReminder, formes: FORMES, pkmn: { charizard: sv({ ...matching.charizard.moves, ember: { methods: ['level-up'], levels: [1] } }) } });
    expect(ok.deltas).toEqual([]);
  });

  test('reports only-showdown, only-pokeapi, methods and level deltas, and compares own rows only', () => {
    const r = run({
      charizard: sv({
        ember: { methods: ['level-up'], levels: [1] },
        flamethrower: { methods: ['level-up', 'machine'], levels: [36] },
        'swords-dance': { methods: ['machine'], levels: [] },
      }),
      'charizard-mega-x': sv({ scratch: { methods: ['egg'], levels: [] } }),
    });
    expect(r.deltas.map(d => `${d.forme}:${d.move}:${d.kind}`)).toEqual(['charizard:flamethrower:level', 'charizard:surf:only-pokeapi', 'charizard:swords-dance:only-showdown']);
    expect(r.findings).toHaveLength(1);
    expect(r.findings[0]!.severity).toBe('report');
    expect(r.compared).toBe(1);
    expect(r.report).toContain('## charizard');
  });

  test('a delta-only @pkmn forme is resolved through changesFrom before the comparison', () => {
    const rows = [row('arceus-fire', 'surf', 'machine', 'scarlet-violet'), row('arceus', 'hyper-beam', 'machine', 'scarlet-violet')];
    const l = buildLearnsets(input({ learnRows: rows })).learnsets;
    const pkmn = {
      arceus: sv({ 'hyper-beam': { methods: ['machine'], levels: [] } }),
      'arceus-fire': sv({ surf: { methods: ['machine'], levels: [] } }, { changesFrom: 'arceus' }),
    };
    expect(l['arceus-fire']!.versionGroups['scarlet-violet']!.machine).toEqual(['surf']);
    const r = crossCheckLearnsets({ learnsets: l, formes: FORMES, pkmn });
    expect(r.deltas.map(d => `${d.forme}:${d.move}:${d.kind}`)).toEqual(['arceus-fire:hyper-beam:only-showdown']);
  });

  test('allowlist keys silence deltas, a wildcard silences a kind for a forme, and unused keys stay stale', () => {
    const allow = new ExceptionSet('learnset-cross-check', [
      { key: 'charizard:flamethrower:level', reason: 'r', added: '2026-12-02' },
      { key: 'charizard:*:only-pokeapi', reason: 'r', added: '2026-12-02' },
      { key: 'charizard:ember:methods', reason: 'r', added: '2026-12-02' },
    ]);
    const r = run({ charizard: sv({ ember: { methods: ['level-up'], levels: [1] }, flamethrower: { methods: ['level-up', 'machine'], levels: [36] }, 'swords-dance': { methods: ['machine'], levels: [] } }) }, allow);
    expect(r.deltas.map(d => d.kind)).toEqual(['only-showdown']);
    expect(allow.stale().map(e => e.key)).toEqual(['charizard:ember:methods']);
  });

  test('formes without own scarlet-violet rows or without an @pkmn learnset are skipped', () => {
    const r = run({ 'charizard-mega-x': sv({ scratch: { methods: ['egg'], levels: [] } }), ditto: { own: false, moves: {} } });
    expect(r.deltas).toEqual([]);
    expect(r.compared).toBe(0);
  });
});

describe('Champions mod learnsets (ticket 096)', () => {
  const rows = (...moves: string[]) => ({ learnset: Object.fromEntries(moves.map(m => [m.replaceAll('-', ''), ['9M']])) });
  const CHAMPIONS_FORMES = {
    ...FORMES,
    'charizard-alt': forme('charizard-alt', { species: 'charizard' }),
    'charizard-cap': forme('charizard-cap', { species: 'charizard' }),
    ditto: forme('ditto'),
    'ditto-alt': forme('ditto-alt', { species: 'ditto' }),
    'ditto-alt-mega': forme('ditto-alt-mega', { species: 'ditto', revertsTo: ['ditto-alt'] }),
  };
  const championsMod = (table: Record<string, { learnset?: Record<string, string[]> }>, inGame: string[] = []) => ({
    table,
    formeByShowdown: new Map(Object.keys(CHAMPIONS_FORMES).map(id => [id.replaceAll('-', ''), id])),
    moveByShowdown: new Map([...MOVES].map(id => [id.replaceAll('-', ''), id])),
    inGame: (id: string) => inGame.includes(id),
  });
  const build = (table: Record<string, { learnset?: Record<string, string[]> }>, inGame: string[] = [], extraRows: RawLearnsetSupplement[] = []) =>
    buildLearnsets(input({ formes: CHAMPIONS_FORMES, learnRows: [...ROWS, ...extraRows], championsMod: championsMod(table, inGame) }));

  test('a forme with no PokeAPI Champions rows takes its mod rows as `train` entries, with no level or order', () => {
    const built = build({ ditto: rows('scratch', 'swords-dance') });
    expect(built.learnsets.ditto!.versionGroups.champions).toEqual({ train: ['scratch', 'swords-dance'] });
    expect(built.learnsets.ditto!.borrowedFrom).toBeUndefined();
    expect(errors(built)).toEqual([]);
    expect(LearnsetFileSchema.safeParse(built.learnsets.ditto).success).toBe(true);
  });

  test('PokeAPI rows win: a forme with its own Champions rows ignores the mod', () => {
    const own = [row('charizard', 'ember', 'train', 'champions')];
    const built = build({ charizard: rows('scratch', 'surf') }, [], own);
    expect(built.learnsets.charizard!.versionGroups.champions).toEqual({ train: ['ember'] });
    expect(built.findings.find(f => f.check === 'learnset-champions-mod')!.message).toContain('1 formes the mod also lists keep their PokeAPI rows');
  });

  test('a listed forme with no rows takes its species\' Champions learnset in that group only', () => {
    const built = build({ ditto: rows('scratch') }, ['ditto-alt']);
    expect(built.learnsets['ditto-alt']!.versionGroups).toEqual({ champions: { train: ['scratch'] } });
    expect(built.learnsets['ditto-alt']!.borrowedFrom).toEqual({ champions: ['ditto'] });
    expect(built.formes['ditto-alt']!.learnsetFrom).toEqual(['ditto']);
    expect(errors(built)).toEqual([]);
  });

  test('a forme the mod does not list stays empty, and so does one whose species has no Champions rows', () => {
    const built = build({ ditto: rows('scratch') }, []);
    expect(built.learnsets['ditto-alt']).toBeUndefined();
    const none = build({}, ['ditto-alt']);
    expect(none.learnsets['ditto-alt']).toBeUndefined();
  });

  test('the fallback does not borrow in other groups, where the forme has no rows', () => {
    const built = build({ charizard: rows('scratch') }, ['charizard-alt']);
    expect(Object.keys(built.learnsets['charizard-alt']!.versionGroups)).toEqual(['champions']);
    expect(built.learnsets['charizard-cap']).toBeUndefined();
  });

  test('a mega borrows the mod rows of its base through its revertsTo pointer', () => {
    const built = build({ ditto: rows('scratch'), charizard: rows('surf') });
    expect(built.learnsets['charizard-mega-x']!.borrowedFrom!.champions).toEqual(['charizard']);
    expect(built.learnsets['charizard-mega-x']!.versionGroups.champions).toEqual({ train: ['surf'] });
  });

  test('a mega of a fallback forme chains through it to the species rows, as tatsugiri-droopy-mega does', () => {
    const built = build({ ditto: rows('scratch') }, ['ditto-alt']);
    expect(built.learnsets['ditto-alt-mega']!.borrowedFrom).toEqual({ champions: ['ditto'] });
    expect(built.learnsets['ditto-alt-mega']!.versionGroups).toEqual({ champions: { train: ['scratch'] } });
    expect(built.formes['ditto-alt-mega']!.learnsetFrom).toEqual(['ditto']);
    expect(errors(built)).toEqual([]);
  });

  test('a mod move that matches no pkdex move and a source code other than 9M fail the build', () => {
    expect(errors(build({ ditto: rows('nosuchmove') }), 'learnset-mod-rows')[0]!.message).toContain('nosuchmove');
    expect(errors(build({ ditto: { learnset: { scratch: ['8M'] } } }), 'learnset-mod-rows')[0]!.message).toContain('8M');
  });

  test('a mod key that matches no forme is reported, not fatal, and an empty entry is skipped', () => {
    const built = build({ nosuchforme: rows('scratch'), ditto: {} });
    expect(errors(built)).toEqual([]);
    expect(built.findings.some(f => f.severity === 'report' && f.check === 'learnset-mod-rows' && f.message.includes('nosuchforme'))).toBe(true);
    expect(built.learnsets.ditto).toBeUndefined();
  });
});

describe('look formes (ticket 059)', () => {
  const formes = { vivillon: forme('vivillon'), 'vivillon-fancy': forme('vivillon-fancy'), 'raichu': forme('raichu'), 'raichu-alola': forme('raichu-alola') };
  const learnRows = [row('vivillon', 'surf', 'machine', 'scarlet-violet'), row('raichu', 'surf', 'machine', 'scarlet-violet')];

  test('a look forme with no rows borrows its species, and no other rowless forme does', () => {
    const built = buildLearnsets(input({ formes, learnRows, machineRows: [], lookFormes: new Set(['vivillon-fancy']) }));
    expect(built.learnsets['vivillon-fancy']!.borrowedFrom).toEqual({ 'scarlet-violet': ['vivillon'] });
    expect(built.formes['vivillon-fancy']!.learnsetFrom).toEqual(['vivillon']);
    expect(built.learnsets['raichu-alola']).toBeUndefined();
  });
});
