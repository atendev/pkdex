import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { FormeMapSchema, ZaTextport } from '../../scripts/history/zaTextport';
import { pastEfforts } from '../../scripts/history/pokeapiRows';
import { buildVersionGroups } from '../../scripts/build/versionGroups';
import { checkMechanics, MECHANIC_PROOFS, mechanicStates, MechanicsTableSchema, type MechanicsInput, type MechanicsTable } from '../../scripts/checks/mechanics';
import { coverageStates, PresenceCoverageTableSchema } from '../../scripts/presence/coverage';
import { MECHANIC_STATES, type MechanicKey } from '../../scripts/schema/world';
import { Bulbapedia } from '../../scripts/history/bulbapedia';
import { AbilityMapSchema as PkhexAbilityMapSchema, FormeMapSchema as PkhexFormeMapSchema, Pkhex } from '../../scripts/history/pkhex';
import type { PkhexData } from '../../scripts/history/pkhexSource';
import { bulbapediaOf } from '../history/bulbapediaOf';

const root = join(import.meta.dirname, '../..');
const rows = <T>(name: string): T => JSON.parse(gunzipSync(readFileSync(join(root, `tests/fixtures/pipeline/${name}.json.gz`))).toString('utf-8')) as T;

const table_ = (name: string) => JSON.parse(readFileSync(join(root, `tables/${name}.json`), 'utf-8')) as unknown;

const raw = JSON.parse(readFileSync(join(root, 'tables/mechanics.json'), 'utf-8')) as unknown;
const table = MechanicsTableSchema.parse(raw);
const input: MechanicsInput = {
  table,
  rawGames: rows('games'),
  pokemon: rows('species'),
  statPast: rows('statPast'),
  learnRows: rows('learnsets'),
  formes: { pikachu: {} },
  pkhex: new Pkhex(rows('pkhex'), PkhexFormeMapSchema.parse(table_('pkhex-formes')), PkhexAbilityMapSchema.parse(table_('pkhex-abilities'))),
  zat: new ZaTextport(rows('zatextport'), FormeMapSchema.parse(JSON.parse(readFileSync(join(root, 'tables/za-textport-formes.json'), 'utf-8')))),
  bulbapedia: new Bulbapedia(rows('bulbapedia')),
};

const errors = async (over: Partial<MechanicsInput>) => (await checkMechanics({ ...input, ...over })).filter(f => f.severity === 'error');

type Cell = { state: string; source?: string; check?: string };

function edited(group: string, key: MechanicKey, edit: (cell: Cell) => void): MechanicsTable {
  const copy = structuredClone(table);
  edit(copy.entries.find(e => e.key === group)!.mechanics[key] as Cell);
  return copy;
}

const GEN1 = ['red-green-japan', 'blue-japan', 'red-blue', 'yellow'];
const GEN12 = [...GEN1, 'gold-silver', 'crystal'];
const SHADOW = ['colosseum', 'xd'];
const GEN3 = ['ruby-sapphire', 'emerald', ...SHADOW, 'firered-leafgreen'];
const GEN4 = ['diamond-pearl', 'platinum', 'heartgold-soulsilver'];
const LETS_GO = 'lets-go-pikachu-lets-go-eevee';
const LEGENDS = ['legends-arceus', 'legends-za', 'mega-dimension'];
const ARCEUS = ['legends-arceus'];
const ZA = ['legends-za', 'mega-dimension'];

const NON_DEFAULT: Record<MechanicKey, { default: string; rows: Record<string, string[]> }> = {
  abilities: { default: 'present', rows: { absent: GEN12, stored: [LETS_GO, ...LEGENDS] } },
  hiddenAbilities: { default: 'present', rows: { absent: [...GEN12, ...GEN3, ...GEN4], stored: [LETS_GO, ...LEGENDS] } },
  natures: { default: 'present', rows: { absent: GEN12 } },
  heldItems: { default: 'present', rows: { absent: GEN1, 'not-in-sources': [LETS_GO, ...LEGENDS] } },
  specialStat: { default: 'split', rows: { combined: GEN1 } },
  moveCategory: { default: 'per-move', rows: { 'by-type': [...GEN12, ...GEN3] } },
  evolution: { default: 'present', rows: { 'not-in-sources': ['champions'] } },
  breeding: { default: 'present', rows: { absent: GEN1, stored: [LETS_GO, ...LEGENDS], 'not-in-sources': SHADOW } },
  effortYield: { default: 'present', rows: { stored: [LETS_GO, ...ARCEUS], 'not-in-sources': GEN12 } },
  accuracy: { default: 'present', rows: { absent: ZA } },
  pp: { default: 'present', rows: { absent: ZA } },
};

describe('tables/mechanics.json', () => {
  const states = mechanicStates(table);

  test('has one row for each of the 32 version groups', () => {
    const groups = new Set((input.rawGames).map(g => g.versiongroup.name));
    expect(groups.size).toBe(32);
    expect(table.entries.map(e => e.key).sort()).toEqual([...groups].sort());
  });

  test.each(Object.keys(MECHANIC_STATES) as MechanicKey[])('holds the expected %s rows', key => {
    const expected: Record<string, string> = Object.fromEntries(Object.keys(states).map(id => [id, NON_DEFAULT[key].default]));
    for (const [state, ids] of Object.entries(NON_DEFAULT[key].rows)) for (const id of ids) expected[id] = state;
    const held: Record<string, string> = Object.fromEntries(Object.entries(states).map(([id, m]) => [id, m[key]]));
    expect(held).toEqual(expected);
  });

  test('names the Shadow exception on the by-type rows of Colosseum and XD', () => {
    for (const id of SHADOW) expect(table.entries.find(e => e.key === id)!.mechanics.moveCategory.reason).toContain('Shadow');
  });

  test('refuses a new key, a missing key, a state of another key and a row without a reason', () => {
    const broken = (edit: (m: Record<string, Record<string, unknown>>) => void) => {
      const copy = structuredClone(raw) as { entries: { mechanics: Record<string, Record<string, unknown>> }[] };
      edit(copy.entries[0]!.mechanics);
      return MechanicsTableSchema.safeParse(copy).success;
    };
    expect(broken(() => {})).toBe(true);
    expect(broken(m => { m.mega = { ...m.abilities }; })).toBe(false);
    expect(broken(m => { delete m.breeding; })).toBe(false);
    expect(broken(m => { m.effortYield!.state = 'absent'; })).toBe(false);
    expect(broken(m => { delete m.abilities!.reason; })).toBe(false);
    expect(broken(m => { m.abilities!.source = 'pret'; })).toBe(false);
  });
});

describe('checkMechanics', () => {
  test('proves every cited row on the fixtures and lists the citations', async () => {
    const findings = await checkMechanics(input);
    expect(findings.filter(f => f.severity === 'error')).toEqual([]);
    expect(findings).toContainEqual({ severity: 'report', check: 'mechanics', message: `specialStat combined, cited by @pkmn/dex through mechanics:special-combined: ${GEN1.join(', ')}` });
    expect(findings).toContainEqual({ severity: 'report', check: 'mechanics', message: 'evolution not-in-sources: champions' });
  });

  test('fails a missing row, a second row and a row of no version group', async () => {
    const yellow = table.entries.find(e => e.key === 'yellow')!;
    const without = table.entries.filter(e => e !== yellow);
    expect((await errors({ table: { entries: without } })).map(f => f.message)).toEqual(['yellow has no row']);
    expect((await errors({ table: { entries: [...table.entries, yellow] } })).map(f => f.message)).toEqual(['yellow is listed twice']);
    expect((await errors({ table: { entries: [...table.entries, { ...yellow, key: 'green' }] } })).map(f => f.message)).toEqual(['green is not a PokeAPI version group']);
  });

  test.each([
    ['no check', 'yellow', 'natures', (c: Cell) => { delete c.check; }, 'needs a source and a check'],
    ['a citation on not-in-sources', 'champions', 'evolution', (c: Cell) => { c.source = '@pkmn/dex'; }, 'must carry no source or check'],
    ['an unknown check', 'yellow', 'natures', (c: Cell) => { c.check = 'mechanics:nope'; }, 'cites the unknown check mechanics:nope'],
    ['an inherited name as a check', 'yellow', 'natures', (c: Cell) => { c.check = 'toString'; }, 'cites the unknown check toString'],
    ['a check of another state', 'yellow', 'natures', (c: Cell) => { c.check = 'mechanics:natures-standard'; }, 'which does not prove it'],
    ['a check of another generation', 'ruby-sapphire', 'natures', (c: Cell) => { c.state = 'absent'; c.check = 'mechanics:natures-future'; }, 'which does not speak for this group'],
    ['a check of another group', 'sun-moon', 'abilities', (c: Cell) => { c.state = 'stored'; c.source = '@pkmn/mods'; c.check = 'mechanics:lets-go-no-ability'; }, 'which does not speak for this group'],
    ['a source the check does not read', 'yellow', 'natures', (c: Cell) => { c.source = 'pokeapi'; }, 'names the source pokeapi, but mechanics:natures-future reads @pkmn/dex'],
  ] as const)('fails a row with %s', async (_, group, key, edit, message) => {
    const found = await errors({ table: edited(group, key, edit) });
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ check: 'mechanics:table' });
    expect(found[0]!.message).toContain(message);
  });

  test.each([
    ['mechanics:held-items-none', { formes: { pikachu: { heldItems: [{ game: 'yellow' }] } } }, 'forme pikachu has a wild held item in yellow', 1],
    ['mechanics:effort-yields', { pokemon: [] }, 'no Pokémon has a nonzero effort yield', 22],
    ['mechanics:egg-learns', { learnRows: input.learnRows.filter(r => r.movelearnmethod.name !== 'egg') }, '0 PokeAPI egg rows', 22],
    ['mechanics:arceus-effort-values', { bulbapedia: bulbapediaOf({ effortValues: { gaining: [] } }) }, 'does not say the game adds effort values', 1],
  ] as const)('fails %s under its own ID when the data contradicts it', async (check, over, message, count) => {
    const found = await errors(over);
    expect(found.map(f => f.check)).toEqual(Array(count).fill(check));
    expect(found[0]!.message).toContain(message);
  });
});

describe('version group mechanics', () => {
  const coverage = coverageStates(PresenceCoverageTableSchema.parse(JSON.parse(readFileSync(join(root, 'tables/presence-coverage.json'), 'utf-8'))));

  test('puts the states, without citations, on every version group', () => {
    const { versionGroups } = buildVersionGroups(input.rawGames, {}, mechanicStates(table), coverage);
    expect(Object.values(versionGroups).map(g => g.mechanics)).toHaveLength(32);
    expect(versionGroups.yellow!.mechanics).toEqual({
      abilities: 'absent', hiddenAbilities: 'absent', natures: 'absent', heldItems: 'absent', specialStat: 'combined',
      moveCategory: 'by-type', evolution: 'present', breeding: 'absent', effortYield: 'not-in-sources', accuracy: 'present', pp: 'present',
    });
  });

  test('refuses a version group without a row', () => {
    expect(() => buildVersionGroups(input.rawGames, {}, {}, coverage)).toThrow('has no row in tables/mechanics.json');
  });
});

describe('the proofs behind the cited rows', () => {
  const group = (generation: number) => ({ id: `generation-${generation}`, generation, versions: new Set<string>() });
  const noEvidence = { pkmnEggSpecies: async (): Promise<number> => 0, pokeapiEggRows: () => 0, yielding: () => 0, formes: {} };

  test.each([
    ['mechanics:abilities-standard', 1], ['mechanics:abilities-placeholder', 5], ['mechanics:hidden-slot', 3], ['mechanics:no-hidden-slot', 5],
    ['mechanics:natures-standard', 1], ['mechanics:natures-future', 5], ['mechanics:held-items-standard', 1], ['mechanics:held-items-none', 2],
    ['mechanics:special-split', 1], ['mechanics:special-combined', 5], ['mechanics:category-per-move', 3], ['mechanics:category-by-type', 5],
    ['mechanics:egg-learns', 5], ['mechanics:no-egg-learns', 5], ['mechanics:effort-yields', 5],
  ] as const)('%s fails on the generation that contradicts it (%d)', async (check, generation) => {
    const proof = MECHANIC_PROOFS[check]!;
    const evidence = check === 'mechanics:no-egg-learns' ? { ...noEvidence, pkmnEggSpecies: async (): Promise<number> => 3 } : noEvidence;
    const verdict = await proof.holds(group(generation), evidence);
    expect(verdict).toEqual(expect.any(String));
  });

  test.each([
    ['mechanics:hidden-slot', 5], ['mechanics:no-hidden-slot', 3], ['mechanics:abilities-standard', 3], ['mechanics:abilities-placeholder', 1],
    ['mechanics:natures-standard', 3], ['mechanics:natures-future', 1], ['mechanics:held-items-standard', 2], ['mechanics:special-split', 2],
    ['mechanics:special-combined', 1], ['mechanics:category-per-move', 4], ['mechanics:category-by-type', 3], ['mechanics:evolution-prevo', 1],
  ] as const)('%s holds on the generation it speaks for (%d)', async (check, generation) => {
    expect(await MECHANIC_PROOFS[check]!.holds(group(generation), noEvidence)).toBeUndefined();
  });

  test.each([
    ['mechanics:held-items-none', 1, noEvidence],
    ['mechanics:egg-learns', 2, { ...noEvidence, pkmnEggSpecies: async (): Promise<number> => 105, pokeapiEggRows: (): number => 478 }],
    ['mechanics:no-egg-learns', 1, noEvidence],
    ['mechanics:effort-yields', 3, { ...noEvidence, yielding: (): number => 5 }],
  ] as const)('%s holds on the generation it speaks for (%d) when the evidence agrees', async (check, generation, evidence) => {
    expect(await MECHANIC_PROOFS[check]!.holds(group(generation), evidence)).toBeUndefined();
  });
});

describe('pastEfforts', () => {
  const past = [
    { generation_id: 5, base_stat: 50, effort: 1, pokemon: { name: 'a' }, stat: { name: 'speed' } },
    { generation_id: 1, base_stat: 50, effort: 0, pokemon: { name: 'a' }, stat: { name: 'special' } },
  ];
  const current = [{ base_stat: 50, effort: 2, stat: { name: 'speed' } }, { base_stat: 40, effort: 0, stat: { name: 'hp' } }];
  const at = pastEfforts(past);

  test('holds a past row up to its generation, so Gen 4 takes a Gen 5 row', () => {
    expect(at('a', current, 4).speed).toBe(1);
    expect(at('a', current, 5).speed).toBe(1);
    expect(at('a', current, 6).speed).toBe(2);
  });

  test('keeps the current yield for a Pokémon without a row, and never reads a special row', () => {
    expect(at('b', current, 4)).toEqual({ speed: 2, hp: 0 });
    expect(at('a', current, 1)).not.toHaveProperty('special');
  });

  test('reads no effort from a row that records another base stat', () => {
    const changed = pastEfforts([{ generation_id: 5, base_stat: 30, effort: 0, pokemon: { name: 'a' }, stat: { name: 'speed' } }]);
    expect(changed('a', current, 5).speed).toBe(2);
  });

  test('compares a row with the base stat that followed it, not with the current one', () => {
    const both = pastEfforts([
      { generation_id: 5, base_stat: 30, effort: 0, pokemon: { name: 'a' }, stat: { name: 'speed' } },
      { generation_id: 3, base_stat: 30, effort: 1, pokemon: { name: 'a' }, stat: { name: 'speed' } },
    ]);
    expect(both('a', current, 3).speed).toBe(1);
    expect(both('a', current, 4).speed).toBe(2);
  });

  test('reads the real fixture rows', () => {
    const real = pastEfforts(input.statPast);
    const yields = (name: string, generation: number) => Object.fromEntries(
      Object.entries(real(name, input.pokemon.find(p => p.name === name)!.pokemonstats, generation)).filter(([, effort]) => effort > 0),
    );
    expect(yields('delcatty', 6)).toEqual({ hp: 1, speed: 1 });
    expect(yields('alakazam', 5)).toEqual({ 'special-attack': 3 });
    expect(yields('blissey', 3)).toEqual({ hp: 2 });
    expect(yields('dusclops', 3)).toEqual({ defense: 1, 'special-defense': 2 });
  });

  test('never lets a past row push a fixture Pokémon over 3 EVs', () => {
    const real = pastEfforts(input.statPast);
    const withRows = new Set(input.statPast.map(r => r.pokemon.name));
    const over = input.pokemon.filter(p => withRows.has(p.name)).flatMap(p => [3, 4, 5, 6, 7, 8, 9]
      .filter(g => Object.values(real(p.name, p.pokemonstats, g)).reduce((a, b) => a + b, 0) > 3)
      .map(g => `${p.name}:${g}`));
    expect(over).toEqual([]);
  });
});
