import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { AbilityMapSchema, checkPret, FILLED_GAMES, FormeMapSchema, ItemMapSchema, Pret, wildItemPercents } from '../../scripts/history/pret';
import { AbilityMapSchema as PkhexAbilityMapSchema, FormeMapSchema as PkhexFormeMapSchema, Pkhex } from '../../scripts/history/pkhex';
import type { PkhexData } from '../../scripts/history/pkhexSource';
import {
  assemblyConstants, assemblyEquates, cDefines, cEnum, decodeGen1, decodeGen2, decodeGen3, decodeWildItemRule, extractPret, fetchPretSource, pretAdapter, PretFiles, PRET_COUNTS, PRET_PINS, PRET_REPOS,
  type PretData,
} from '../../scripts/history/pretSource';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SourceCache } from '../../scripts/pipeline/cache';
import { cleanupTempDirs, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const root = join(import.meta.dirname, '../..');
const read = (path: string) => JSON.parse(readFileSync(join(root, path), 'utf-8')) as unknown;
const gz = <T>(name: string) => JSON.parse(gunzipSync(readFileSync(join(root, `tests/fixtures/pipeline/${name}.json.gz`))).toString('utf-8')) as T;
const fixture = gz<PretData>('pret');
const formeMap = FormeMapSchema.parse(read('tables/pret-formes.json'));
const items = ItemMapSchema.parse(read('tables/pret-items.json'));
const abilities = AbilityMapSchema.parse(read('tables/pret-abilities.json'));
const pret = new Pret(fixture, formeMap, items, abilities);
const pkhex = new Pkhex(gz<PkhexData>('pkhex'), PkhexFormeMapSchema.parse(read('tables/pkhex-formes.json')), PkhexAbilityMapSchema.parse(read('tables/pkhex-abilities.json')));

const enc = (text: string) => new TextEncoder().encode(text);
const files = (record: Record<string, string>) => new PretFiles('pokegold', Object.fromEntries(Object.entries(record).map(([k, v]) => [k, enc(v)])));

/** A pokegold-shaped repository with `count` species. `over` replaces what one species file holds. */
function gen2Repo(count: number, over: Record<number, string> = {}): Record<string, string> {
  const names = Array.from({ length: count }, (_, i) => `SP${i + 1}`);
  const base = (n: string, extra = '') => `\tdb ${n} ; 001\n\n\tdb 45, 49, 49, 45, 65, 65\n\tdb GRASS, POISON ; type\n\tdb 45 ; catch rate\n\tdb 64 ; base exp\n\tdb NO_ITEM, BERRY ; items\n\tdb GENDER_F12_5 ; gender ratio\n\tdb 100 ; unknown 1\n\tdb 20 ; step cycles to hatch\n\tdb 5 ; unknown 2\nIF DEF(_GOLD)\n\tINCBIN "gfx/pokemon/x/front_gold.dimensions"\nELIF DEF(_SILVER)\n\tINCBIN "gfx/pokemon/x/front_silver.dimensions"\nENDC\n\tdw NULL, NULL ; unused\n\tdb GROWTH_MEDIUM_SLOW ; growth rate\n\tdn EGG_MONSTER, EGG_PLANT ; egg groups\n\n\t; tm/hm learnset\n\ttmhm HEADBUTT, CURSE, \\\n\t     TOXIC\n\t; end\n${extra}`;
  const out: Record<string, string> = {
    'constants/pokemon_constants.asm': `\tconst_def 1\n${names.map(n => `\tconst ${n}`).join('\n')}\n`,
    'constants/item_constants.asm': '\tconst_def\n\tconst NO_ITEM ; 00\n\tconst MASTER_BALL ; 01\n\tconst BERRY\n',
    'constants/type_constants.asm': '\tconst_def\n\tconst NORMAL\n\tconst_next 3\n\tconst POISON\n\tconst_next 22\n\tconst GRASS\n',
    'constants/pokemon_data_constants.asm': 'DEF BASE_HAPPINESS        EQU 70\nDEF GENDER_F12_5   EQU  12 percent + 1\n\tconst_def\n\tconst GROWTH_MEDIUM_FAST\n\tconst GROWTH_SLIGHTLY_FAST\n\tconst GROWTH_SLIGHTLY_SLOW\n\tconst GROWTH_MEDIUM_SLOW\n\tconst_def 1\n\tconst EGG_MONSTER\n\tconst EGG_WATER_1\n\tconst EGG_BUG\n\tconst EGG_FLYING\n\tconst EGG_GROUND\n\tconst EGG_FAIRY\n\tconst EGG_PLANT\n',
    'data/pokemon/base_stats.asm': `BaseData::\n${names.map(n => `INCLUDE "data/pokemon/base_stats/${n.toLowerCase()}.asm"`).join('\n')}\n`,
  };
  names.forEach((n, i) => { out[`data/pokemon/base_stats/${n.toLowerCase()}.asm`] = over[i + 1] ?? base(n); });
  return out;
}

describe('assembly and C constants', () => {
  test('reads const_def, const_next, const_skip and DEF equates', () => {
    expect([...assemblyConstants('const_def 5\n const A\n const B ; c\n const_next 20\n const C\n const_skip 2\n const D\n')]).toEqual([['A', 5], ['B', 6], ['C', 20], ['D', 23]]);
    const equates = assemblyEquates('DEF A EQU 70\nDEF B EQU 12 percent + 1\nDEF C EQU 100 percent - 1\nDEF D EQU -1\nDEF E EQU 25 percent\nDEF F EQU some_expression * 2\n');
    expect([...equates]).toEqual([['A', 70], ['B', 31], ['C', 254], ['D', 255], ['E', 63]]);
  });

  test('reads #define numbers and the first enum, and fails on an enum with a value', () => {
    expect([...cDefines('#define A 1\n#define B 0x10 // c\n#define C (A + 1)\n')]).toEqual([['A', 1], ['B', 16]]);
    expect([...cEnum('enum {\n ITEM_NONE,\n // x\n ITEM_A,\n};\nenum { OTHER };', 'items.h')]).toEqual([['ITEM_NONE', 0], ['ITEM_A', 1]]);
    expect(() => cEnum('enum { A = 3, B };', 'items.h')).toThrow('not a bare name');
  });
});

describe('decodeGen2', () => {
  const tiny = (over: Record<number, string> = {}) => files(gen2Repo(251, over));

  test('reads a species file into numbers and keeps no name', () => {
    const table = decodeGen2(tiny(), 'gold');
    const at = (name: string) => table.fields.indexOf(name);
    const row = table.rows[7]!;
    expect(table.rows).toHaveLength(PRET_COUNTS.gold + 1);
    expect([row[at('hp')], row[at('type1')], row[at('type2')], row[at('item1')], row[at('item2')], row[at('gender')], row[at('hatchCycles')], row[at('growth')], row[at('egg1')], row[at('egg2')]]).toEqual([45, 22, 3, 0, 2, 31, 20, 3, 1, 7]);
    expect(JSON.stringify(table)).not.toMatch(/SP\d|BERRY/);
  });

  test('records the files it read', () => {
    const f = tiny();
    decodeGen2(f, 'gold');
    expect(f.read.has('data/pokemon/base_stats/sp1.asm')).toBe(true);
    expect(f.read.size).toBe(251 + 5);
  });

  test('fails on an unfamiliar shape', () => {
    expect(() => decodeGen2(tiny({ 3: gen2Repo(251)['data/pokemon/base_stats/sp3.asm'] + '\tdb 1\n' }), 'gold')).toThrow('holds 13 data lines');
    expect(() => decodeGen2(tiny({ 3: gen2Repo(251)['data/pokemon/base_stats/sp3.asm']!.replace('db GRASS, POISON', 'db GRASS, WEIRD') }), 'gold')).toThrow('WEIRD');
    expect(() => decodeGen2(tiny({ 3: gen2Repo(251)['data/pokemon/base_stats/sp3.asm']!.replace('45, 49', '45, 300') }), 'gold')).toThrow('outside 0 to 255');
    expect(() => decodeGen2(tiny({ 3: gen2Repo(251)['data/pokemon/base_stats/sp3.asm']!.replace('db 45 ; catch', 'db BERRY ; catch') }), 'gold')).toThrow('not an integer');
    expect(() => decodeGen2(files(gen2Repo(250)), 'gold')).toThrow('no row for national number 251');
  });
});

/** An Emerald-shaped repository: `count` species, each with the 26 keys. */
function gen3Repo(count: number, patch: (block: string, n: number) => string = b => b): Record<string, string> {
  const names = Array.from({ length: count }, (_, i) => `SP${i + 1}`);
  const block = (n: number) => `    [SPECIES_SP${n}] =\n    {\n        .baseHP = 45,\n        .baseAttack = 49,\n        .baseDefense = 49,\n        .baseSpeed = 45,\n        .baseSpAttack = 65,\n        .baseSpDefense = 65,\n        .types = { TYPE_GRASS, TYPE_POISON },\n        .catchRate = 45,\n        .expYield = 64,\n        .evYield_HP = 0,\n        .evYield_Attack = 0,\n        .evYield_Defense = 0,\n        .evYield_Speed = 0,\n        .evYield_SpAttack = 1,\n        .evYield_SpDefense = 0,\n        .itemCommon = ITEM_NONE,\n        .itemRare   = ITEM_ORAN_BERRY,\n        .genderRatio = PERCENT_FEMALE(12.5),\n        .eggCycles = 20,\n        .friendship = STANDARD_FRIENDSHIP,\n        .growthRate = GROWTH_MEDIUM_SLOW,\n        .eggGroups = { EGG_GROUP_MONSTER, EGG_GROUP_GRASS },\n        .abilities = {ABILITY_OVERGROW, ABILITY_NONE},\n        .safariZoneFleeRate = 0,\n        .bodyColor = BODY_COLOR_GREEN,\n        .noFlip = FALSE,\n    },\n`;
  return {
    'include/constants/species.h': `#define SPECIES_NONE 0\n${names.map((n, i) => `#define SPECIES_${n} ${i + 1}`).join('\n')}\n`,
    'include/constants/pokedex.h': `enum {\n    NATIONAL_DEX_NONE,\n${names.map(n => `    NATIONAL_DEX_${n},`).join('\n')}\n};\n`,
    'include/constants/items.h': 'enum {\n    ITEM_NONE,\n    ITEM_ORAN_BERRY,\n};\n',
    'include/constants/abilities.h': '#define ABILITY_NONE 0\n#define ABILITY_OVERGROW 65\n',
    'include/constants/pokemon.h': '#define TYPE_GRASS 12\n#define TYPE_POISON 3\n#define STANDARD_FRIENDSHIP 70\n#define GROWTH_MEDIUM_SLOW 3\n#define EGG_GROUP_MONSTER 1\n#define EGG_GROUP_GRASS 7\n',
    'src/data/pokemon/species_info.h': `const struct SpeciesInfo gSpeciesInfo[] =\n{\n    [SPECIES_NONE] = {0},\n\n${names.map((_, i) => patch(block(i + 1), i + 1)).join('\n')}};\n`,
  };
}

describe('decodeGen3', () => {
  const emerald = (patch?: (block: string, n: number) => string, count = 386) => new PretFiles('pokeemerald', Object.fromEntries(Object.entries(gen3Repo(count, patch)).map(([k, v]) => [k, enc(v)])));

  test('reads a species block into numbers, evaluating the gender ratio and packing the effort yield', () => {
    const table = decodeGen3(emerald(), 'e');
    const at = (name: string) => table.fields.indexOf(name);
    const row = table.rows[386]!;
    expect([row[at('type1')], row[at('item2')], row[at('gender')], row[at('friendship')], row[at('ev')], row[at('ability1')], row[at('egg2')]]).toEqual([12, 1, 31, 70, 256, 65, 7]);
    expect(JSON.stringify(table)).not.toMatch(/SP\d|SPECIES|ITEM|GROW/);
  });

  test('fails on a changed key set, a preprocessor condition, an unknown constant or a wrong species count', () => {
    expect(() => decodeGen3(emerald(b => b.replace('.noFlip = FALSE,', '.noFlip = FALSE,\n        .newField = 1,')), 'e')).toThrow('holds keys');
    expect(() => decodeGen3(emerald((b, n) => (n === 5 ? `#if X\n${b}#endif\n` : b)), 'e')).toThrow('preprocessor');
    expect(() => decodeGen3(emerald((b, n) => (n === 5 ? b.replace('ITEM_ORAN_BERRY', 'ITEM_MYSTERY') : b)), 'e')).toThrow('ITEM_MYSTERY');
    expect(() => decodeGen3(emerald(undefined, 385), 'e')).toThrow('holds 385 species');
  });
});

describe('the wild held item rule', () => {
  const core = '.WildItem:\n\tld a, [wBattleType]\n\tcp BATTLETYPE_FORCEITEM\n\tcall BattleRandom\n\tcp 75 percent + 1\n\tcall BattleRandom\n\tcp 8 percent ; 8% of 25% = 2% Item2\n.UpdateItem:\n\tcp 1 percent + 1\n';
  test('reads the two compare values from the wild item section only', () => {
    expect(decodeWildItemRule(core, 'core')).toEqual({ none: 75, second: 8 });
    expect(() => decodeWildItemRule(core.replace(' ; 8% of 25% = 2% Item2', ''), 'core')).toThrow('once each');
    expect(() => decodeWildItemRule(core.replace('BATTLETYPE_FORCEITEM', 'X'), 'core')).toThrow('forced item');
    expect(() => decodeWildItemRule('nothing', 'core')).toThrow('not found');
  });

  test('is 25% held: Item 1 23% and Item 2 2%', () => {
    expect(wildItemPercents({ none: 75, second: 8 })).toEqual({ any: 25, item1: 23, item2: 2 });
  });
});

describe('the committed extract', () => {
  test('is the six pinned commits with their README hashes, and holds numbers only', () => {
    for (const repo of PRET_REPOS) {
      expect(fixture.repos[repo]).toMatchObject({ url: PRET_PINS[repo].url, commit: PRET_PINS[repo].commit, readmeSha256: PRET_PINS[repo].readmeSha256 });
      expect(fixture.repos[repo].filesSha256).toMatch(/^[0-9a-f]{64}$/);
    }
    for (const [name, table] of Object.entries(fixture.tables)) {
      expect(table.rows).toHaveLength(PRET_COUNTS[name as keyof typeof PRET_COUNTS] + 1);
      expect(table.rows.flat().every(v => typeof v === 'number')).toBe(true);
    }
    expect(fixture.baseHappiness).toEqual({ gold: 70, crystal: 70 });
    expect(fixture.wildItemRule.crystal).toEqual({ none: 75, second: 8 });
  });

  test('Pokémon Gold and Crystal hold the same base data, as the repositories do', () => {
    expect(fixture.tables.gold.rows).toEqual(fixture.tables.crystal.rows);
  });

  test('holds the price of an item by its constant name', () => {
    for (const prices of Object.values(fixture.prices)) expect(prices).toMatchObject({ pokeball: 200, potion: 300, tm01: 3000 });
  });

  test('extractPret fails when a repository is missing a file', () => {
    expect(() => extractPret({ pokered: {}, pokegold: {}, pokecrystal: {}, pokeemerald: {}, pokefirered: {}, pokeplatinum: {} })).toThrow('README.md');
  });
});

describe('Pret', () => {
  test('gives Generation 2 species the engine friendship and Generation 1 and 3 none from it', () => {
    expect(pret.baseFriendship('gold-silver')).toBe(70);
    expect(pret.baseFriendship('crystal')).toBe(70);
    expect(pret.baseFriendship('emerald')).toBeUndefined();
    expect(pret.baseFriendship('red-blue')).toBeUndefined();
  });

  test('reads a row in pkdex vocabulary', () => {
    const bulbasaur = pret.read('crystal', 'bulbasaur')!;
    expect(bulbasaur).toMatchObject({ types: ['grass', 'poison'], growthRate: 'medium-slow', genderRatio: { female: 1 }, hatchCycles: 20, eggGroups: ['grass', 'monster'], catchRate: 45, baseExperience: 64 });
    expect(pret.read('rb', 'bulbasaur')!.baseStats).toEqual({ hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 });
    expect(pret.read('e', 'bulbasaur')).toMatchObject({ baseFriendship: 70, evYield: { spa: 1 }, abilities: { '0': 'overgrow', '1': undefined } });
    expect(pret.read('rb', 'mew')).toBeDefined();
    expect(pret.read('rb', 'chikorita')).toBeUndefined();
  });

  test('leaves the Deoxys row unread and maps Air Lock at the game number', () => {
    expect(pret.read('e', 'deoxys')).toBeUndefined();
    expect(pret.read('fr', 'rayquaza')!.abilities).toEqual({ '0': 'air-lock', '1': undefined });
  });

  test('gives wild held items with the engine chances, a single row for one item in both slots, and Berserk Gene on Mewtwo', () => {
    const gold = (forme: string) => pret.heldItems(forme, 'gold');
    expect(gold('bulbasaur')).toEqual([]);
    expect(gold('snorlax')).toEqual([{ item: 'leftovers', game: 'gold', rarity: 25 }]);
    expect(gold('mew')).toEqual([{ item: 'miracle-berry', game: 'gold', rarity: 2 }]);
    expect(gold('mewtwo')).toEqual([{ item: 'berserk-gene', game: 'gold', rarity: 2 }]);
    expect(FILLED_GAMES.flatMap(game => pret.heldItems('vulpix', game))).toEqual([
      { item: 'burnt-berry', game: 'gold', rarity: 25 }, { item: 'burnt-berry', game: 'silver', rarity: 25 }, { item: 'burnt-berry', game: 'crystal', rarity: 25 },
    ]);
    const stardust = ['staryu', 'starmie'].flatMap(f => pret.heldItems(f, 'crystal'));
    expect(stardust).toEqual([{ item: 'stardust', game: 'crystal', rarity: 23 }, { item: 'star-piece', game: 'crystal', rarity: 2 }, { item: 'stardust', game: 'crystal', rarity: 23 }, { item: 'star-piece', game: 'crystal', rarity: 2 }]);
    expect(pret.heldItems('staryu', 'silver')).toEqual(pret.heldItems('staryu', 'gold').map(r => ({ ...r, game: 'silver' })));
  });

  test('gives Generation 3 held items as 50, 5 and 100 percent', () => {
    expect(pret.heldItems('butterfree', 'emerald')).toEqual([{ item: 'silver-powder', game: 'emerald', rarity: 5 }]);
    expect(pret.heldItems('chansey', 'firered')).toEqual([{ item: 'lucky-egg', game: 'firered', rarity: 5 }]);
    expect(pret.heldItems('chansey', 'leafgreen')).toEqual(pret.heldItems('chansey', 'firered').map(r => ({ ...r, game: 'leafgreen' })));
  });
});

const stubFormes = Object.fromEntries(formeMap.entries.map(e => [e.forme, { id: e.forme, species: e.forme, kind: 'default' }]));
const stubSpecies = Object.fromEntries(formeMap.entries.map(e => [e.forme, { id: e.forme, num: e.national }]));
const itemIds = new Set([...Object.values(items.games).flatMap(g => Object.values(g)), 'leftovers']);
/** PokeAPI's Generation 3 rows, as the built formes hold them. */
const heldOf = (alter?: (rows: Record<string, { heldItems: { item: string; game: string; rarity: number }[] }>) => void) => {
  const rows: Record<string, { heldItems: { item: string; game: string; rarity: number }[] }> = {};
  for (const { forme } of formeMap.entries) {
    const held = (['emerald', 'firered', 'leafgreen'] as const).flatMap(game => pret.heldItems(forme, game));
    if (held.length) rows[forme] = { heldItems: held };
  }
  alter?.(rows);
  return rows;
};

describe('checkPret', () => {
  test('finds no error and no disagreement with PKHeX or PokeAPI in the committed extract', () => {
    const result = checkPret({ pret, pkhex, formes: stubFormes, species: stubSpecies, itemIds, held: heldOf() });
    expect(result.findings).toEqual([]);
    expect(result.comparisons.filter(c => c.a.source === 'pret' && c.b.source === 'pkhex')).toEqual([]);
    expect(Object.values(result.compared).every(c => c.agreed === c.checked)).toBe(true);
    expect(result.compared['e:abilities']!.checked).toBe(2 * 385);
    expect(result.compared['held items in emerald']).toEqual({ checked: 386, agreed: 386 });
  });

  test('reports a changed catch rate and a changed held item as disagreements', () => {
    const rows = JSON.parse(JSON.stringify(fixture)) as PretData;
    const at = rows.tables.crystal.fields.indexOf('catchRate');
    rows.tables.crystal.rows[1]![at] = 46;
    const changed = new Pret(rows, formeMap, items, abilities);
    const result = checkPret({ pret: changed, pkhex, formes: stubFormes, species: stubSpecies, itemIds, held: heldOf(r => { r.butterfree!.heldItems[0]!.rarity = 6; }) });
    const keys = result.comparisons.map(c => `${c.kind}:${c.id}:${c.fieldPath}:${c.versionGroup}`);
    expect(keys).toContain('species:bulbasaur:catchRate:crystal');
    expect(keys).toContain('forme:butterfree:heldItems.emerald:emerald');
  });

  test('fails the map checks on a missing forme, an item number with no id and an id that is no item', () => {
    const noForme = new Pret(fixture, { ...formeMap, entries: formeMap.entries.slice(1) }, items, abilities);
    expect(checkPret({ pret: noForme, pkhex, formes: stubFormes, species: stubSpecies, itemIds, held: {} }).findings.map(f => f.message)).toContain('national number 1 has no forme');
    const { '152': _berserkGene, ...gold } = items.games.gold!;
    const noItem = new Pret(fixture, formeMap, { ...items, games: { ...items.games, gold } }, abilities);
    expect(checkPret({ pret: noItem, pkhex, formes: stubFormes, species: stubSpecies, itemIds, held: {} }).findings.some(f => f.check === 'pret:item-map' && f.message.includes('152'))).toBe(true);
    expect(checkPret({ pret, pkhex, formes: stubFormes, species: stubSpecies, itemIds: new Set(), held: {} }).findings.some(f => f.message.includes('is no pkdex item'))).toBe(true);
  });
});

describe('fetchPretSource and the source manifest', () => {
  test('fetches once, reads the cache after, and refuses another commit, README hash or table length', async () => {
    const dir = await tempDir();
    let calls = 0;
    const fetchPret = async () => { calls++; return fixture; };
    await fetchPretSource({ cache: new SourceCache({ dir }), fetchPret });
    const again = await fetchPretSource({ cache: new SourceCache({ dir, mode: 'offline' }), fetchPret });
    expect(again.value.repos.pokered.commit).toBe(PRET_PINS.pokered.commit);
    expect(calls).toBe(1);
    const bad: PretData[] = [
      { ...fixture, repos: { ...fixture.repos, pokegold: { ...fixture.repos.pokegold, commit: 'x' } } },
      { ...fixture, repos: { ...fixture.repos, pokeemerald: { ...fixture.repos.pokeemerald, readmeSha256: 'x' } } },
      { ...fixture, tables: { ...fixture.tables, rb: { ...fixture.tables.rb, rows: fixture.tables.rb.rows.slice(1) } } },
    ];
    for (const value of bad) {
      const cache = new SourceCache({ dir: await tempDir() });
      expect(() => pretAdapter.check(value)).toThrow('pret');
    }
  });

  test('the manifest records each pin, its README hash, and that there is no licence file', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {}, pret: { value: fixture, fetchedAt: '2026-12-09T00:00:00.000Z' } } as never);
    expect(manifest.pret?.fetched).toBe('2026-12-09');
    expect(manifest.pret?.license.spdx).toBe('none');
    expect(Object.keys(manifest.pret!.repos)).toEqual([...PRET_REPOS].sort());
    expect(manifest.pret!.repos.pokered).toMatchObject({ commit: PRET_PINS.pokered.commit, readmeSha256: PRET_PINS.pokered.readmeSha256 });
  });
});
