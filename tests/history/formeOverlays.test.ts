import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { checkFormeHistory } from '../../scripts/checks/formeHistory';
import { settled, type PlainValues } from './fixture';
import { buildFormeHistory, type FormeHistoryInput } from '../../scripts/history/formeOverlays';
import { hiddenIsUnreleased, unreleasedHidden, unreleasedHiddenKey } from '../../scripts/history/hiddenAbility';
import type { Mechanics } from '../../scripts/schema/world';
import type { HistoryInput, HistoryValues } from '../../scripts/history/compare';
import { settleOwn } from '../../scripts/history/settleEntities';
import { ExceptionSet, loadExceptions } from '../../scripts/pipeline/exceptions';
import { marker } from '../../scripts/history/markers';
import { PKMN_MODS } from '../../scripts/history/mods';
import { FormeMapSchema as ZaFormeMapSchema, ZaTextport } from '../../scripts/history/zaTextport';
import type { ZaTextportData } from '../../scripts/history/zaTextportSource';
import { AbilityMapSchema, FormeMapSchema, Pkhex } from '../../scripts/history/pkhex';
import type { PkhexData } from '../../scripts/history/pkhexSource';

type FormeGroup = { generation: number; mechanics: Pick<Mechanics, 'abilities' | 'hiddenAbilities' | 'breeding' | 'effortYield'> };
const present = { abilities: 'present', hiddenAbilities: 'present', breeding: 'present', effortYield: 'present' } as const;
const gen1: FormeGroup = { generation: 1, mechanics: { abilities: 'absent', hiddenAbilities: 'absent', breeding: 'absent', effortYield: 'not-in-sources' } };
const emerald: FormeGroup = { generation: 3, mechanics: { ...present, hiddenAbilities: 'absent' } };
const za: FormeGroup = { generation: 9, mechanics: { abilities: 'not-in-sources', hiddenAbilities: 'not-in-sources', breeding: 'not-in-sources', effortYield: 'not-in-sources' } };

const zaPresent: FormeGroup = { generation: 9, mechanics: { ...present, hiddenAbilities: 'present' } };
const zat = new ZaTextport({
  repo: 'r', commit: 'c', files: {}, moves: [], items: [], timings: [],
  personal: [
    { national: 308, form: 0, debut: 1, types: [1, 13], abilities: [74, 74, 140], eggGroups: [8, 8], evYield: [0, 0, 0, 0, 0, 2], baseStats: [60, 100, 75, 60, 75, 80], evoStage: 1, baseExpAddend: 0, catchRate: 180, baseFriendship: 50 },
    { national: 308, form: 1, debut: 52, types: [1, 13], abilities: [74, 74, 140], eggGroups: [8, 8], evYield: [0, 0, 0, 0, 0, 0], baseStats: [60, 100, 85, 80, 85, 100], evoStage: 1, baseExpAddend: 0, catchRate: 45, baseFriendship: 0 },
  ],
}, { entries: [{ forme: 'medicham', national: 308, form: 0 }], unmapped: [] });

const root = join(import.meta.dirname, '../..');
const pkhex = new Pkhex(
  JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/pkhex.json.gz'))).toString('utf-8')) as PkhexData,
  FormeMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/pkhex-formes.json'), 'utf-8'))),
  AbilityMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/pkhex-abilities.json'), 'utf-8'))),
);
const zaFixture = new ZaTextport(
  JSON.parse(gunzipSync(readFileSync(join(root, 'tests/fixtures/pipeline/zatextport.json.gz'))).toString('utf-8')) as ZaTextportData,
  ZaFormeMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/za-textport-formes.json'), 'utf-8'))),
);
const arceus: FormeGroup = { generation: 8, mechanics: { abilities: 'not-in-sources', hiddenAbilities: 'not-in-sources', breeding: 'not-in-sources', effortYield: 'not-in-sources' } };

const stats = { hp: 60, atk: 60, def: 75, spa: 60, spd: 75, spe: 80 };
const forme = (id: string, over: Record<string, unknown> = {}) => ({
  id, name: id, species: id, introducedIn: 1, types: ['fighting', 'psychic'], baseStats: stats,
  abilities: { '0': 'pure-power', H: 'telepathy' }, evYield: { spe: 2 }, sourceIds: { showdown: id, pokeapi: id }, ...over,
}) as never;
const species = (id: string) => ({ id, name: id, introducedIn: 1, eggGroups: ['human-like'] }) as never;

type BuildOver = Partial<Omit<FormeHistoryInput, 'settled' | 'snapshot' | 'groups'> & Pick<HistoryInput, 'zat' | 'pkhex' | 'xd' | 'almars' | 'pret' | 'unreleasedHidden'>> & {
  groups?: Record<string, FormeGroup>;
  forme?: PlainValues;
  speciesValues?: PlainValues;
  pokemon?: HistoryInput['pokeapi']['pokemon'];
  statPast?: HistoryInput['pokeapi']['statPast'];
};

const build = ({
  formes = { medicham: forme('medicham') }, species: held = { medicham: species('medicham') }, groups = {}, rosters = {},
  forme: layers, speciesValues, statPast = [],
  pokemon = [{ name: 'medicham', pokemonstats: [{ base_stat: 80, effort: 2, stat: { name: 'speed' } }] }],
  ...tables
}: BuildOver = {}) => {
  const values = { forme: settled(layers), species: settled(speciesValues) };
  const snapshot = settleOwn({ ...tables, formes, species: held, rosters, mechanics: Object.fromEntries(Object.entries(groups).map(([id, g]) => [id, g.mechanics as Mechanics])), pokeapi: { pokemon, statPast } },
    Object.entries(groups).map(([id, { generation }]) => ({ id, generation })), values);
  return buildFormeHistory({ formes, species: held, groups, rosters, settled: values, snapshot });
};
const overlayOf = (record: unknown, group: string) => (record as { history?: Record<string, Record<string, unknown>> }).history?.[group];

describe('buildFormeHistory', () => {
  test('the Japanese groups take the catch rate of the Red and Blue table', () => {
    const groups = { 'red-green-japan': gen1, 'blue-japan': gen1 };
    const raticate = { id: 'raticate', name: 'raticate', introducedIn: 1, eggGroups: ['ground'], catchRate: 127, formes: ['raticate'] } as never;
    const built = build({ formes: { raticate: forme('raticate') }, species: { raticate }, groups, pkhex });
    expect(overlayOf(built.species.raticate, 'red-green-japan')?.catchRate).toBe(90);
    expect(overlayOf(built.species.raticate, 'blue-japan')?.catchRate).toBe(90);
  });

  test('the Japanese groups take the base experience of the Red and Blue table', () => {
    const groups = { 'red-green-japan': gen1, 'blue-japan': gen1 };
    const built = build({ formes: { raticate: forme('raticate', { baseExperience: 145 }) }, species: {}, groups, pkhex });
    expect(overlayOf(built.formes.raticate, 'red-green-japan')?.baseExperience).toBe(116);
    expect(overlayOf(built.formes.raticate, 'blue-japan')?.baseExperience).toBe(116);
  });

  test('the 151 Generation 1 formes resolve to the Red and Blue base experience in both Japanese groups', () => {
    const groups = { 'red-green-japan': gen1, 'blue-japan': gen1 };
    const ids = FormeMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/pkhex-formes.json'), 'utf-8')))
      .entries.filter(e => e.form === 0 && e.national <= 151).map(e => e.forme);
    expect(ids).toHaveLength(151);
    const built = build({ formes: Object.fromEntries(ids.map(id => [id, forme(id, { baseExperience: 0 })])), species: {}, groups, pkhex });
    for (const group of Object.keys(groups)) {
      for (const id of ids) {
        const record = built.formes[id]!;
        expect(overlayOf(record, group)?.baseExperience ?? record.baseExperience, `${id} in ${group}`).toBe(pkhex.forme(id, 'red-blue')!.baseExperience!);
      }
    }
  });

  test('Yellow ships the catch rate of Pikachu and Kadabra, not the item number of the PKHeX table', () => {
    const groups = { yellow: gen1, 'scarlet-violet': { ...arceus, generation: 9 } };
    for (const [id, catchRate] of [['pikachu', 190], ['kadabra', 100]] as const) {
      const record = { id, name: id, introducedIn: 1, eggGroups: ['field'], catchRate: 1, formes: [id] } as never;
      const built = build({ formes: { [id]: forme(id) }, species: { [id]: record }, groups, pkhex }).species[id]!;
      expect(overlayOf(built, 'yellow')?.catchRate ?? built.catchRate).toBe(catchRate);
    }
  });

  test('every mapped forme takes the base experience of personal_za in both Z-A groups, and a new Mega at the top level too', () => {
    const groups = { 'legends-za': zaPresent, 'mega-dimension': zaPresent };
    const rows = zaFixture.map.entries.map(({ forme: id }) => ({ id, row: zaFixture.forme(id)! }));
    const formes = Object.fromEntries(rows.map(({ id, row }) => [id, forme(id, { baseExperience: row.newMega ? marker('no-source') : 1 })]));
    const built = build({ formes, species: {}, groups, zat: zaFixture, pkhex }).formes as Record<string, { baseExperience?: unknown }>;
    const expected = rows.map(({ id, row }) => [id, pkhex.zaBaseExperience(row.national, row.form)]);
    expect(rows).toHaveLength(514);
    for (const group of Object.keys(groups)) {
      expect(rows.map(({ id }) => [id, overlayOf(built[id], group)?.baseExperience ?? built[id]!.baseExperience])).toEqual(expected);
    }
    const megas = rows.filter(({ row }) => row.newMega);
    expect(megas).toHaveLength(49);
    expect(megas.map(({ id }) => [id, built[id]!.baseExperience])).toEqual(megas.map(({ id, row }) => [id, pkhex.zaBaseExperience(row.national, row.form)]));
  });

  test('a mechanic the game lacks gets its marker and no @pkmn value', () => {
    const built = build({ groups: { 'red-blue': gen1 }, forme: { medicham: { 'red-blue': { 'abilities.0': 'no-ability' } } } });
    expect(overlayOf(built.formes.medicham, 'red-blue')).toEqual({
      abilities: marker('did-not-exist'),
      hiddenAbilityUnreleased: marker('did-not-exist'),
      evYield: marker('no-source'),
    });
    expect(overlayOf(built.species.medicham, 'red-blue')).toEqual({ eggGroups: marker('did-not-exist') });
  });

  test('before hidden abilities, the H slot holds a marker beside the other slots', () => {
    const built = build({ groups: { emerald }, forme: { medicham: { emerald: { 'abilities.0': 'pure-power' } } } });
    expect(overlayOf(built.formes.medicham, 'emerald')?.abilities).toEqual({ '0': 'pure-power', H: marker('did-not-exist') });
  });

  test('Meditite and Medicham Attack is no-source in Z-A, and other stats keep their values', () => {
    const built = build({ groups: { 'legends-za': za } });
    expect(overlayOf(built.formes.medicham, 'legends-za')?.baseStats).toEqual({ ...stats, atk: marker('no-source') });
    expect(overlayOf(built.formes.medicham, 'legends-za')?.abilities).toEqual(marker('no-source'));
  });

  test('the datamine row stands in for the Attack marker of a Z-A group, and leaves the hidden flag with no source', () => {
    const built = build({ groups: { 'legends-za': zaPresent }, zat, species: { medicham: { id: 'medicham', name: 'medicham', introducedIn: 1, eggGroups: ['human-like'], formes: ['medicham'] } as never } });
    const overlay = overlayOf(built.formes.medicham, 'legends-za');
    expect(overlay?.baseStats).toEqual({ ...stats, atk: 100 });
    expect(overlay?.hiddenAbilityUnreleased).toEqual(marker('no-source'));
    expect(overlay).not.toHaveProperty('evYield');
  });

  test('a Z-A group takes catch rate and friendship from the datamine row of the default forme', () => {
    const medicham = { id: 'medicham', name: 'medicham', introducedIn: 1, eggGroups: ['human-like'], formes: ['medicham'], catchRate: 180, baseFriendship: 70 } as never;
    const built = build({ groups: { 'legends-za': za, emerald }, zat, species: { medicham } });
    expect(overlayOf(built.species.medicham, 'legends-za')).toEqual({ baseFriendship: 50 });
    expect(overlayOf(built.species.medicham, 'emerald')).toBeUndefined();
  });

  test('a Z-A forme takes its own friendship only where it differs from the species\'', () => {
    const medicham = { id: 'medicham', name: 'medicham', introducedIn: 1, eggGroups: ['human-like'], formes: ['medicham', 'medicham-mega'], baseFriendship: 70 } as never;
    const personal = zat.data.personal.map(row => (row.form === 1 ? { ...row, baseFriendship: 35 } : row));
    const mapped = new ZaTextport({ ...zat.data, personal }, { entries: [{ forme: 'medicham', national: 308, form: 0 }, { forme: 'medicham-mega', national: 308, form: 1 }], unmapped: [] });
    const built = build({ formes: { medicham: forme('medicham'), 'medicham-mega': forme('medicham-mega', { species: 'medicham' }) }, species: { medicham }, groups: { 'legends-za': zaPresent }, zat: mapped });
    expect(overlayOf(built.formes['medicham-mega'], 'legends-za')?.baseFriendship).toBe(35);
    expect(overlayOf(built.formes.medicham, 'legends-za')).not.toHaveProperty('baseFriendship');
  });

  test('Legends: Arceus takes the yield of PKHeX\'s table, and a forme the table gives none is no-source, never did-not-exist', () => {
    const built = build({
      formes: { kleavor: forme('kleavor', { evYield: { atk: 3 } }), bulbasaur: forme('bulbasaur', { evYield: { spa: 1 } }) },
      species: { kleavor: species('kleavor'), bulbasaur: species('bulbasaur') },
      groups: { 'legends-arceus': { ...arceus, mechanics: { ...arceus.mechanics, effortYield: 'present' } } }, pkhex,
      pokemon: [{ name: 'kleavor', pokemonstats: [] }, { name: 'bulbasaur', pokemonstats: [{ base_stat: 65, effort: 1, stat: { name: 'special-attack' } }] }],
    });
    expect(overlayOf(built.formes.kleavor, 'legends-arceus')?.evYield).toEqual({ atk: 2 });
    expect(overlayOf(built.formes.bulbasaur, 'legends-arceus')?.evYield).toEqual(marker('no-source'));
  });

  test('a marker the snapshot already holds is not repeated', () => {
    const built = build({ formes: { medicham: forme('medicham', { evYield: marker('no-source') }) }, groups: { 'legends-za': za } });
    expect(overlayOf(built.formes.medicham, 'legends-za')).not.toHaveProperty('evYield');
  });

  test('a past base stat row with no effort leaves the snapshot yield to stand', () => {
    const statPast = [{ pokemon: { name: 'medicham' }, generation_id: 5, effort: 0, base_stat: 70, stat: { name: 'speed' } }] as never;
    const built = build({ groups: { x: { generation: 5, mechanics: present } }, statPast });
    expect(built.formes.medicham).not.toHaveProperty('history');
  });

  test('a past base stat row with no effort does not drop one of several yields', () => {
    const pokemon = [{ name: 'medicham', pokemonstats: [
      { base_stat: 60, effort: 1, stat: { name: 'hp' } },
      { base_stat: 80, effort: 1, stat: { name: 'speed' } },
    ] }];
    const statPast = [{ pokemon: { name: 'medicham' }, generation_id: 5, effort: 0, base_stat: 70, stat: { name: 'speed' } }] as never;
    const formes = { medicham: forme('medicham', { evYield: { hp: 1, spe: 1 } }) };
    const built = build({ formes, groups: { x: { generation: 5, mechanics: present } }, pokemon, statPast });
    expect(built.formes.medicham).not.toHaveProperty('history');
  });

  test('a forme without a PokeAPI row keeps the snapshot yield', () => {
    const formes = { medicham: forme('medicham', { sourceIds: { showdown: 'medicham' } }) };
    const built = build({ formes, groups: { x: { generation: 5, mechanics: present } } });
    expect(built.formes.medicham).not.toHaveProperty('history');
  });

  test('a group equal to the snapshot writes no overlay', () => {
    const built = build({ groups: { 'scarlet-violet': { generation: 9, mechanics: present } } });
    expect(built.formes.medicham).not.toHaveProperty('history');
    expect(built.species.medicham).not.toHaveProperty('history');
  });

  test('egg groups are written when they differ as a set', () => {
    const groups = { x: { generation: 6, mechanics: present } };
    expect(overlayOf(build({ groups, speciesValues: { medicham: { x: { eggGroups: ['human-like'] } } } }).species.medicham, 'x')).toBeUndefined();
    expect(overlayOf(build({ groups, speciesValues: { medicham: { x: { eggGroups: ['flying'] } } } }).species.medicham, 'x')).toEqual({ eggGroups: ['flying'] });
  });
});

describe('unreleasedHidden', () => {
  test('reads the flag of the group, not of the snapshot', () => {
    expect(unreleasedHidden('heatran', 7, 'ultra-sun-ultra-moon')).toBe(true);
    expect(unreleasedHidden('heatran', 9, 'scarlet-violet')).toBe(false);
  });

  test('a flag that is not a boolean fails, in a group without hidden abilities too', () => {
    const mods = PKMN_MODS as Record<string, unknown>;
    mods['past-test'] = { data: { Species: { medicham: { unreleasedHidden: 'Past' } } } };
    try {
      expect(() => build({ groups: { 'past-test': emerald } })).toThrow('unreleasedHidden');
    } finally {
      delete mods['past-test'];
    }
  });

  test('a group without the flag clears a snapshot mark with none-in-this-game', () => {
    const formes = { medicham: forme('medicham', { hiddenAbilityUnreleased: true }) };
    const built = build({ formes, groups: { x: { generation: 6, mechanics: present } } });
    expect(overlayOf(built.formes.medicham, 'x')).toEqual({ hiddenAbilityUnreleased: marker('none-in-this-game') });
  });
});

describe('exceptions/unreleased-hidden.json', () => {
  const listed = () => new ExceptionSet('unreleased-hidden', [{ key: unreleasedHiddenKey('medicham', 'x'), reason: 'r', added: '2026-12-10' }]);

  test('a listed forme and group carries the mark with no @pkmn flag, and no other group does', () => {
    const set = listed();
    const built = build({ groups: { x: { generation: 7, mechanics: present }, y: { generation: 7, mechanics: present } }, unreleasedHidden: set });
    expect(overlayOf(built.formes.medicham, 'x')).toEqual({ hiddenAbilityUnreleased: true });
    expect(overlayOf(built.formes.medicham, 'y')).toBeUndefined();
    expect(set.stale()).toEqual([]);
  });

  test('an entry for a group the forme is not in stays stale', () => {
    const set = listed();
    build({ groups: { y: { generation: 7, mechanics: present } }, unreleasedHidden: set });
    expect(set.stale().map(e => e.key)).toEqual([unreleasedHiddenKey('medicham', 'x')]);
  });

  test('the check wants the mark where an entry lists the group, and a hidden slot to mark', () => {
    const vg = { id: 'x', generation: 7, mechanics: present };
    const run = (record: object) => checkFormeHistory(new Map<string, unknown>([['formes', [record]], ['versionGroups', [vg]]]), listed()).map(f => f.check);
    expect(run(forme('medicham'))).toEqual(['history:hidden-mark']);
    expect(run(forme('medicham', { history: { x: { hiddenAbilityUnreleased: true } } }))).toEqual([]);
    const noSlot = { abilities: { '0': 'pure-power' } };
    expect(run(forme('medicham', { ...noSlot, history: { x: { hiddenAbilityUnreleased: true } } }))).toEqual(['history:hidden-mark']);
  });

  test('the committed file lists the four Tapus, the small and large Pumpkaboo and Gourgeist sizes and Vivillon Fancy, each with a PKHeX citation, and no other forme', async () => {
    const set = await loadExceptions('unreleased-hidden', new URL('../../exceptions', import.meta.url).pathname);
    expect(set.errors).toEqual([]);
    const tapus = ['tapu-koko', 'tapu-lele', 'tapu-bulu', 'tapu-fini'];
    const sizes = ['pumpkaboo-small', 'pumpkaboo-large', 'gourgeist-small', 'gourgeist-large'];
    const generation7 = ['sun-moon', 'ultra-sun-ultra-moon'];
    const generations6And7 = ['x-y', 'omega-ruby-alpha-sapphire', ...generation7];
    const expected = [
      ...tapus.flatMap(id => generation7.map(g => unreleasedHiddenKey(id, g))),
      ...[...sizes, 'vivillon-fancy'].flatMap(id => generations6And7.map(g => unreleasedHiddenKey(id, g))),
    ];
    expect(set.entries().map(e => e.key).sort()).toEqual(expected.sort());
    for (const entry of set.entries()) expect(entry.reason).toMatch(/PKHeX cd20cbe, /);
    for (const entry of set.entries().filter(e => e.key.startsWith('forme:tapu-'))) expect(entry.reason).toMatch(/Encounters7(SM|USUM)\.cs line \d+/);
    for (const entry of set.entries().filter(e => /^forme:(pumpkaboo|gourgeist)-/.test(e.key))) expect(entry.reason).toMatch(/AbilityBreedLegality\.cs line (51|68)/);
    for (const entry of set.entries().filter(e => e.key.startsWith('forme:vivillon-fancy:'))) expect(entry.reason).toMatch(/FormVerifier\.cs lines 98 to 105/);
    for (const entry of set.entries().filter(e => e.key.startsWith('forme:gourgeist-'))) expect(entry.reason).toContain('an inference for Gourgeist');
    for (const entry of set.entries().filter(e => e.key.startsWith('forme:vivillon-fancy:'))) expect(entry.reason).toContain('rests on PKHeX alone');
    // The flag alone does not mark these formes, so the entries are what does.
    for (const id of tapus) expect(hiddenIsUnreleased(id, id.replaceAll('-', ''), 7, 'sun-moon')).toBe(false);
    expect(hiddenIsUnreleased('tapu-koko', 'tapukoko', 7, 'sun-moon', set)).toBe(true);
    expect(hiddenIsUnreleased('tapu-koko', 'tapukoko', 9, 'scarlet-violet', set)).toBe(false);
    expect(hiddenIsUnreleased('pumpkaboo-small', 'pumpkaboosmall', 6, 'x-y', set)).toBe(true);
    expect(hiddenIsUnreleased('pumpkaboo', 'pumpkaboo', 6, 'x-y', set)).toBe(false);
    expect(hiddenIsUnreleased('pumpkaboo-small', 'pumpkaboosmall', 8, 'sword-shield', set)).toBe(false);
    expect(hiddenIsUnreleased('vivillon-fancy', 'vivillonfancy', 7, 'ultra-sun-ultra-moon', set)).toBe(true);
    expect(hiddenIsUnreleased('vivillon', 'vivillon', 7, 'ultra-sun-ultra-moon', set)).toBe(false);
  });
});

describe('checkFormeHistory', () => {
  const group = (id: string, generation: number, mechanics: object) => ({ id, generation, mechanics });
  const run = (record: object, vg: object) => checkFormeHistory(new Map<string, unknown>([['formes', [record]], ['versionGroups', [vg]]])).map(f => f.check);

  test('a combined Special with unequal spa and spd fails history:gen1-special', () => {
    const vg = group('red-blue', 1, { ...gen1.mechanics, specialStat: 'combined' });
    const history = { 'red-blue': { abilities: marker('did-not-exist'), hiddenAbilityUnreleased: marker('did-not-exist') } };
    expect(run(forme('medicham', { history, baseStats: { ...stats, spa: 75 } }), vg)).toEqual([]);
    expect(run(forme('medicham', { history }), vg)).toEqual(['history:gen1-special']);
  });

  test('a mark the @pkmn flag does not back, or false, fails history:hidden-mark', () => {
    const vg = group('scarlet-violet', 9, present);
    expect(run(forme('medicham'), vg)).toEqual([]);
    expect(run(forme('medicham', { hiddenAbilityUnreleased: true }), vg)).toEqual(['history:hidden-mark']);
    expect(run(forme('medicham', { hiddenAbilityUnreleased: false }), vg)).toEqual(['history:hidden-mark']);
  });

  test('a flagged forme without the mark fails history:hidden-mark', () => {
    expect(run(forme('heatran'), group('ultra-sun-ultra-moon', 7, present))).toEqual(['history:hidden-mark']);
  });

  test('a group without hidden abilities needs the marker on the field and on abilities.H', () => {
    const vg = group('emerald', 3, emerald.mechanics);
    expect(run(forme('medicham'), vg)).toEqual(['history:hidden-mark', 'history:hidden-mark']);
    const history = { emerald: { abilities: { '0': 'pure-power', H: marker('did-not-exist') }, hiddenAbilityUnreleased: marker('did-not-exist') } };
    expect(run(forme('medicham', { history }), vg)).toEqual([]);
  });
});
