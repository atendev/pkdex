import { execFile } from 'node:child_process';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { dateOf, sortKeys, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { decodeEmeraldBerries, decodeEmeraldContests, decodePlatinum, type PretContestData } from './pretContests';

const execFileAsync = promisify(execFile);

/** The six pret disassemblies read. pokeyellow, pokeruby, pokesapphire and the other pret projects are not. */
export const PRET_REPOS = ['pokered', 'pokegold', 'pokecrystal', 'pokeemerald', 'pokefirered', 'pokeplatinum'] as const;
export type PretRepo = (typeof PRET_REPOS)[number];

export interface PretPin {
  url: string;
  commit: string;
  /** SHA-256 of the repository's `README.md` at the pin. None of the five has a licence file, so the README is the licence evidence (it names no terms). */
  readmeSha256: string;
  /** What the pinned commit's title was, and its date. */
  note: string;
}

export const PRET_PINS: Readonly<Record<PretRepo, PretPin>> = {
  pokered: { url: 'https://github.com/pret/pokered.git', commit: '1982c0c7c5fee5ce28c6e3406cca1f4dc6b2b9c7', readmeSha256: '84a3c89fc54d7e5bedf8f2c8b61a6c4a9efccde611de2235f626dc43c347d243', note: 'Replace magic numbers with correct BASE_STAT_LEVEL and MAX_STAT_LEVEL constants (#606), 2026-11-24' },
  pokegold: { url: 'https://github.com/pret/pokegold.git', commit: '5141f8d2348550609e7a9d181fb4c82007254805', readmeSha256: '3eea4c3d473423751b7b173cacef300fe1b418fbd8572e1d2a097d7447aafaf2', note: 'Minor cleanup in some map scripts (#155), 2026-11-29' },
  pokecrystal: { url: 'https://github.com/pret/pokecrystal.git', commit: '96e5274b540c3b7f82be6622c18b6c419ea81f72', readmeSha256: '94ef6e9d391b4d65c2f3f1d8c39aee7350a9b17ea062a824c01d8b19ceba6298', note: "Document Buena's midnight radio sign-off glitch (#1275), 2026-11-26" },
  pokeemerald: { url: 'https://github.com/pret/pokeemerald.git', commit: '6794a61d4d2d1efdc5a8002bd0fd05ac2a06f516', readmeSha256: '5ed60cb1aaa9ec6f7c01bea7f166a8208d287799d566dec550d2ed5d067426dd', note: 'GFLib improvements (#2390), 2026-12-07' },
  pokefirered: { url: 'https://github.com/pret/pokefirered.git', commit: 'ce6406d8c2eaf46d543c8a2606de0c3cb1951982', readmeSha256: 'ab59004406fa7c682aed5f7d034e527ac9b9c8cf4a0257920b1340bc25e99f3d', note: 'Fix Various Doubles-related AI Bugs (#772), 2026-10-20' },
  pokeplatinum: { url: 'https://github.com/pret/pokeplatinum.git', commit: 'e57ce1b02786345c7f8f21adde44befb5820a96d', readmeSha256: 'bc566a8fe093c14d9a5b0fffa7f5c22a7917250926e8c51425297c09b5e57001', note: 'Fix SDAT naix values (#1362), 2026-12-29' },
};

export const PRET_README = 'README.md';

/** The games the tables describe. `gold` also stands for Silver: pokegold builds both from one table. `fr` also stands for LeafGreen. */
export const PRET_TABLES = ['rb', 'gold', 'crystal', 'e', 'fr'] as const;
export type PretTableName = (typeof PRET_TABLES)[number];

export const PRET_REPO_OF: Readonly<Record<PretTableName, PretRepo>> = { rb: 'pokered', gold: 'pokegold', crystal: 'pokecrystal', e: 'pokeemerald', fr: 'pokefirered' };

/** The columns each table keeps, in order. Numbers only. Egg groups are in the order the source writes them. `ev` packs six 2-bit counts from the low bit: HP, Attack, Defense, Speed, Special Attack, Special Defense. */
export const PRET_FIELDS = {
  rb: ['hp', 'atk', 'def', 'spe', 'spc', 'type1', 'type2', 'catchRate', 'baseExp', 'growth'],
  gold: ['hp', 'atk', 'def', 'spe', 'spa', 'spd', 'type1', 'type2', 'catchRate', 'baseExp', 'item1', 'item2', 'gender', 'hatchCycles', 'growth', 'egg1', 'egg2'],
  crystal: ['hp', 'atk', 'def', 'spe', 'spa', 'spd', 'type1', 'type2', 'catchRate', 'baseExp', 'item1', 'item2', 'gender', 'hatchCycles', 'growth', 'egg1', 'egg2'],
  e: ['hp', 'atk', 'def', 'spe', 'spa', 'spd', 'type1', 'type2', 'catchRate', 'baseExp', 'ev', 'item1', 'item2', 'gender', 'hatchCycles', 'friendship', 'growth', 'egg1', 'egg2', 'ability1', 'ability2'],
  fr: ['hp', 'atk', 'def', 'spe', 'spa', 'spd', 'type1', 'type2', 'catchRate', 'baseExp', 'ev', 'item1', 'item2', 'gender', 'hatchCycles', 'friendship', 'growth', 'egg1', 'egg2', 'ability1', 'ability2'],
} as const satisfies Record<PretTableName, readonly string[]>;
export type PretField = (typeof PRET_FIELDS)[PretTableName][number];

/** Species in each table. `rows[n]` is national number `n`, and `rows[0]` is empty. */
export const PRET_COUNTS: Readonly<Record<PretTableName, number>> = { rb: 151, gold: 251, crystal: 251, e: 386, fr: 386 };

export interface PretTable {
  fields: string[];
  rows: number[][];
}

/** The compact extract that the cache holds and the build reads. Numbers only. */
export interface PretData extends PretContestData {
  repos: Record<PretRepo, { url: string; commit: string; readmeSha256: string; /** SHA-256 over the names and hashes of the files read, sorted. */ filesSha256: string }>;
  tables: Record<PretTableName, PretTable>;
  /** The Pokédollar price of every item that has one, by the item's constant name in lower case without underscores. */
  prices: Record<PretTableName, Record<string, number>>;
  /** The engine's constant for a new Pokémon's friendship in Generation 2. Every species holds it: the base data has no friendship byte. */
  baseHappiness: { gold: number; crystal: number };
  /** The two rolls of the wild held item rule, as the engine's compare values: the chance of holding nothing, and the chance of the second item among those that hold one, both in percent. */
  wildItemRule: { gold: { none: number; second: number }; crystal: { none: number; second: number } };
}

export interface PretDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commits. */
  fetchPret?: () => Promise<PretData>;
}

const fail = (where: string, why: string): never => { throw new Error(`pret ${where}: ${why}`); };

/** A repo's files as text, by path. Reading a path records it, so the digest covers exactly the files used. */
export class PretFiles {
  readonly read = new Map<string, string>();
  constructor(readonly repo: PretRepo, private readonly files: Readonly<Record<string, Uint8Array>>) {}
  text(path: string): string {
    const bytes = this.files[path];
    if (bytes === undefined) return fail(`${this.repo}/${path}`, 'is missing');
    this.read.set(path, sha256(bytes));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  }
  digest(): string {
    return sha256([...this.read].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([path, hash]) => `${path}\t${hash}`).join('\n'));
  }
}

/** `;` comments removed. Blank lines are kept out by the callers. */
const code = (line: string): string => line.split(';')[0]!.trim();

const int = (text: string, where: string, min: number, max: number): number => {
  if (!/^-?\d+$/.test(text.trim())) return fail(where, `${JSON.stringify(text)} is not an integer`);
  const value = Number(text);
  if (value < min || value > max) return fail(where, `${value} is outside ${min} to ${max}`);
  return value;
};

/** RGBDS `const_def`, `const`, `const_next` and `const_skip`: names to values. */
export function assemblyConstants(text: string): Map<string, number> {
  const out = new Map<string, number>();
  let value = 0;
  for (const raw of text.split('\n')) {
    const line = code(raw);
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^const_def(?:\s+(\d+))?$/))) value = Number(m[1] ?? 0);
    else if ((m = line.match(/^const_next\s+(\d+)$/))) value = Number(m[1]);
    else if ((m = line.match(/^const_skip(?:\s+(\d+))?$/))) value += Number(m[1] ?? 1);
    else if ((m = line.match(/^const\s+(\w+)$/))) { out.set(m[1]!, value); value++; }
  }
  return out;
}

/** `DEF NAME EQU n`, `n percent`, `n percent + k`, `n percent - k` (a percent of $ff, rounded down) and `-1` read as a byte. */
export function assemblyEquates(text: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const raw of text.split('\n')) {
    const m = code(raw).match(/^DEF\s+(\w+)\s+EQU\s+(.+)$/);
    if (!m) continue;
    const rhs = m[2]!.trim();
    let r: RegExpMatchArray | null;
    if ((r = rhs.match(/^(\d+)$/))) out.set(m[1]!, Number(r[1]));
    else if (rhs === '-1') out.set(m[1]!, 255);
    else if ((r = rhs.match(/^(\d+) percent(?:\s*([+-])\s*(\d+))?$/))) out.set(m[1]!, Math.floor((Number(r[1]) * 255) / 100) + (r[2] === undefined ? 0 : r[2] === '+' ? Number(r[3]) : -Number(r[3])));
  }
  return out;
}

/** C `#define NAME n` with a decimal or hexadecimal number. */
export function cDefines(text: string): Map<string, number> {
  const out = new Map<string, number>();
  for (const raw of text.replace(/\/\/.*$/gm, '').split('\n')) {
    const m = raw.trim().match(/^#define\s+(\w+)\s+(0x[0-9A-Fa-f]+|\d+)$/);
    if (m) out.set(m[1]!, Number(m[2]));
  }
  return out;
}

/** The first C `enum { A, B, C }` of a file: names to values. An `=` in it fails, because the extract counts. */
export function cEnum(text: string, where: string): Map<string, number> {
  const stripped = text.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const start = stripped.indexOf('enum');
  const open = stripped.indexOf('{', start);
  const close = stripped.indexOf('}', open);
  if (start < 0 || open < 0 || close < 0) return fail(where, 'holds no enum');
  const out = new Map<string, number>();
  let value = 0;
  for (const token of stripped.slice(open + 1, close).split(',').map(t => t.trim()).filter(Boolean)) {
    if (!/^\w+$/.test(token)) return fail(where, `enum entry ${JSON.stringify(token)} is not a bare name`);
    out.set(token, value++);
  }
  return out;
}

const lookup = (table: ReadonlyMap<string, number>, name: string, where: string): number => {
  const value = table.get(name.trim());
  return value === undefined ? fail(where, `${JSON.stringify(name)} is not a constant the extract knows`) : value;
};

/** A table of `count` rows, each a number list in the field order, indexed by national number. */
function newTable(name: PretTableName): { table: PretTable; set: (national: number, values: number[], where: string) => void } {
  const rows: number[][] = Array.from({ length: PRET_COUNTS[name] + 1 }, () => []);
  return {
    table: { fields: [...PRET_FIELDS[name]], rows },
    set(national, values, where) {
      if (national < 1 || national > PRET_COUNTS[name]) fail(where, `national number ${national} is outside 1 to ${PRET_COUNTS[name]}`);
      if (rows[national]!.length > 0) fail(where, `national number ${national} is read twice`);
      if (values.length !== PRET_FIELDS[name].length) fail(where, `holds ${values.length} values, not ${PRET_FIELDS[name].length}`);
      rows[national] = values;
    },
  };
}

function checkComplete(name: PretTableName, table: PretTable): void {
  for (let n = 1; n <= PRET_COUNTS[name]; n++) if (table.rows[n]!.length === 0) fail(name, `no row for national number ${n}`);
}

/** Lines of a base stats file with comments, blanks, graphics (`INCBIN`, `dw`) and the Gold and Silver `IF DEF` wrappers removed. A `tmhm` list with its continuations is dropped whole. */
function baseStatsLines(text: string): string[] {
  const joined = text.replace(/\\\s*\n/g, ' ');
  const out: string[] = [];
  for (const raw of joined.split('\n')) {
    const line = code(raw);
    if (!line) continue;
    if (/^(IF DEF\(_(GOLD|SILVER)\)|ELIF DEF\(_SILVER\)|ENDC)$/.test(line)) continue;
    if (/^INCBIN "gfx\/pokemon\/[\w./]+\.(dimensions|pic)"(, 0, 1)?$/.test(line)) continue;
    if (/^dw (NULL, NULL|\w+PicFront, \w+PicBack)$/.test(line)) continue;
    if (/^tmhm(\s|$)/.test(line)) continue;
    out.push(line);
  }
  return out;
}

const bytes = (line: string, label: string, count: number, where: string): string[] => {
  const m = line.match(/^db\s+(.+)$/);
  if (!m) return fail(where, `${label}: ${JSON.stringify(line)} is not a db line`);
  const parts = m[1]!.split(',').map(s => s.trim());
  if (parts.length !== count) return fail(where, `${label}: ${parts.length} values, not ${count}`);
  return parts;
};

/** Pokémon Red and Blue: one file per species, keyed by the Pokédex constant. */
export function decodeGen1(files: PretFiles): PretTable {
  const dex = assemblyConstants(files.text('constants/pokedex_constants.asm'));
  const types = assemblyConstants(files.text('constants/type_constants.asm'));
  const growth = assemblyConstants(files.text('constants/pokemon_data_constants.asm'));
  const names = [...files.text('data/pokemon/base_stats.asm').matchAll(/^INCLUDE "data\/pokemon\/base_stats\/(\w+)\.asm"$/gm)].map(m => m[1]!);
  // Mew's data sits in its own file, outside the table.
  const all = [...names, 'mew'];
  const { table, set } = newTable('rb');
  for (const name of all) {
    const where = `pokered base_stats/${name}.asm`;
    const l = baseStatsLines(files.text(`data/pokemon/base_stats/${name}.asm`));
    // species, stats, types, catch rate, base exp, level 1 moves, growth rate, padding
    if (l.length !== 8) fail(where, `holds ${l.length} data lines, not 8`);
    const national = lookup(dex, bytes(l[0]!, 'species', 1, where)[0]!, where);
    const stats = bytes(l[1]!, 'stats', 5, where).map(s => int(s, where, 0, 255));
    const [t1, t2] = bytes(l[2]!, 'types', 2, where).map(s => lookup(types, s, where));
    const catchRate = int(bytes(l[3]!, 'catch rate', 1, where)[0]!, where, 0, 255);
    const baseExp = int(bytes(l[4]!, 'base exp', 1, where)[0]!, where, 0, 255);
    bytes(l[5]!, 'level 1 moves', 4, where);
    const growthRate = lookup(growth, bytes(l[6]!, 'growth rate', 1, where)[0]!, where);
    if (l[7] !== 'db 0' && l[7] !== 'db %11111111') fail(where, `ends with ${JSON.stringify(l[7])}, not the padding byte`);
    set(national, [...stats, t1!, t2!, catchRate, baseExp, growthRate], where);
  }
  checkComplete('rb', table);
  return table;
}

/** Gold, Silver and Crystal: one file per species, in national order. */
export function decodeGen2(files: PretFiles, name: 'gold' | 'crystal'): PretTable {
  const repo = PRET_REPO_OF[name];
  const species = assemblyConstants(files.text('constants/pokemon_constants.asm'));
  const items = assemblyConstants(files.text('constants/item_constants.asm'));
  const types = assemblyConstants(files.text('constants/type_constants.asm'));
  const data = files.text('constants/pokemon_data_constants.asm');
  const enums = assemblyConstants(data);
  const gender = assemblyEquates(data);
  const order = [...files.text('data/pokemon/base_stats.asm').matchAll(/^INCLUDE "data\/pokemon\/base_stats\/(\w+)\.asm"$/gm)].map(m => m[1]!);
  const { table, set } = newTable(name);
  for (const file of order) {
    const where = `${repo} base_stats/${file}.asm`;
    const l = baseStatsLines(files.text(`data/pokemon/base_stats/${file}.asm`));
    // species, stats, types, catch rate, base exp, items, gender, unknown, egg cycles, unknown, growth rate, egg groups
    if (l.length !== 12) fail(where, `holds ${l.length} data lines, not 12`);
    const national = lookup(species, bytes(l[0]!, 'species', 1, where)[0]!, where);
    const s = bytes(l[1]!, 'stats', 6, where).map(v => int(v, where, 0, 255));
    const [t1, t2] = bytes(l[2]!, 'types', 2, where).map(v => lookup(types, v, where));
    const catchRate = int(bytes(l[3]!, 'catch rate', 1, where)[0]!, where, 0, 255);
    const baseExp = int(bytes(l[4]!, 'base exp', 1, where)[0]!, where, 0, 255);
    const [i1, i2] = bytes(l[5]!, 'items', 2, where).map(v => lookup(items, v, where));
    const g = lookup(gender, bytes(l[6]!, 'gender', 1, where)[0]!, where);
    // The two bytes the source leaves unlabelled (100 and 5 for every species). They are validated as bytes and not kept.
    int(bytes(l[7]!, 'unknown 1', 1, where)[0]!, where, 0, 255);
    const hatch = int(bytes(l[8]!, 'egg cycles', 1, where)[0]!, where, 0, 255);
    int(bytes(l[9]!, 'unknown 2', 1, where)[0]!, where, 0, 255);
    const growthRate = lookup(enums, bytes(l[10]!, 'growth rate', 1, where)[0]!, where);
    const eggLine = l[11]!.match(/^dn\s+(\w+),\s*(\w+)$/);
    if (!eggLine) fail(where, `egg groups: ${JSON.stringify(l[11])} is not a dn line`);
    const [e1, e2] = [lookup(enums, eggLine![1]!, where), lookup(enums, eggLine![2]!, where)];
    set(national, [s[0]!, s[1]!, s[2]!, s[3]!, s[4]!, s[5]!, t1!, t2!, catchRate, baseExp, i1!, i2!, g, hatch, growthRate, e1, e2], where);
    if (lookup(species, bytes(l[0]!, 'species', 1, where)[0]!, where) !== order.indexOf(file) + 1) fail(where, `is row ${order.indexOf(file) + 1} of the table but its species constant is ${national}`);
  }
  checkComplete(name, table);
  return table;
}

const GEN3_KEYS = [
  'abilities', 'baseAttack', 'baseDefense', 'baseHP', 'baseSpAttack', 'baseSpDefense', 'baseSpeed', 'bodyColor', 'catchRate', 'eggCycles', 'eggGroups', 'evYield_Attack',
  'evYield_Defense', 'evYield_HP', 'evYield_SpAttack', 'evYield_SpDefense', 'evYield_Speed', 'expYield', 'friendship', 'genderRatio', 'growthRate', 'itemCommon', 'itemRare', 'noFlip',
  'safariZoneFleeRate', 'types',
];

/** Emerald and FireRed: the species info array, keyed by species constant, joined to national numbers by the Pokédex constant of the same name. */
export function decodeGen3(files: PretFiles, name: 'e' | 'fr'): PretTable {
  const repo = PRET_REPO_OF[name];
  const speciesH = cDefines(files.text('include/constants/species.h'));
  const dexEnum = cEnum(files.text('include/constants/pokedex.h'), `${repo} pokedex.h`);
  const itemsText = files.text('include/constants/items.h');
  const items = cDefines(itemsText).has('ITEM_NONE') ? cDefines(itemsText) : cEnum(itemsText, `${repo} items.h`);
  const abilities = cDefines(files.text('include/constants/abilities.h'));
  const pokemonH = cDefines(files.text('include/constants/pokemon.h'));
  const text = files.text('src/data/pokemon/species_info.h');
  if (/^\s*#\s*(if|ifdef|ifndef|elif|else)\b/m.test(text.split('gSpeciesInfo[] =')[1] ?? '')) fail(`${repo} species_info.h`, 'holds a preprocessor condition inside the table');
  const body = (text.split('gSpeciesInfo[] =')[1] ?? fail(`${repo} species_info.h`, 'holds no gSpeciesInfo table')).replace(/\/\/.*$/gm, '');
  const parts = body.split(/\n\s*\[(SPECIES_\w+)\]\s*=/);
  const { table, set } = newTable(name);
  let counted = 0;
  for (let i = 1; i < parts.length; i += 2) {
    const speciesName = parts[i]!;
    const block = parts[i + 1]!;
    const where = `${repo} species_info.h ${speciesName}`;
    // The empty slot and the 25 unused Unown slots hold no data of their own.
    if (speciesName === 'SPECIES_NONE' && /^\s*\{0\},/.test(block)) continue;
    if (/^SPECIES_OLD_UNOWN_[B-Z]$/.test(speciesName) && /^\s*OLD_UNOWN_SPECIES_INFO,/.test(block)) continue;
    lookup(speciesH, speciesName, where);
    const fields = new Map<string, string>();
    for (const m of block.matchAll(/\.(\w+)\s*=\s*(\{[^}]*\}|[^,\n]+(?:\([^)]*\))?)/g)) {
      if (fields.has(m[1]!)) fail(where, `${m[1]} is set twice`);
      fields.set(m[1]!, m[2]!.trim());
    }
    const held = [...fields.keys()].sort();
    if (held.length !== GEN3_KEYS.length || held.some((k, j) => k !== GEN3_KEYS[j])) fail(where, `holds keys [${held.join(', ')}], not the ${GEN3_KEYS.length} the extract was written for`);
    const f = (key: string) => fields.get(key)!;
    const num = (key: string, max = 255) => {
      const value = f(key);
      const named = pokemonH.get(value);
      return named ?? int(value, `${where} ${key}`, 0, max);
    };
    const list = (key: string, count: number) => {
      const parts2 = f(key).replace(/^\{|\}$/g, '').split(',').map(s => s.trim()).filter(Boolean);
      if (parts2.length !== count) fail(where, `${key} holds ${parts2.length} entries, not ${count}`);
      return parts2;
    };
    const ratio = f('genderRatio').match(/^PERCENT_FEMALE\(([\d.]+)\)$/);
    const genderRatio = ratio ? Math.min(254, Math.floor((Number(ratio[1]) * 255) / 100)) : lookup(pokemonH, f('genderRatio'), where);
    const national = lookup(dexEnum, `NATIONAL_DEX_${speciesName.slice('SPECIES_'.length)}`, where);
    const [t1, t2] = list('types', 2).map(v => lookup(pokemonH, v, where));
    const [e1, e2] = list('eggGroups', 2).map(v => lookup(pokemonH, v, where));
    const [a1, a2] = list('abilities', 2).map(v => lookup(abilities, v, where));
    const yields = ['evYield_HP', 'evYield_Attack', 'evYield_Defense', 'evYield_Speed', 'evYield_SpAttack', 'evYield_SpDefense'].map(k => int(f(k), `${where} ${k}`, 0, 3));
    const ev = yields.reduce((sum, v, k) => sum + (v << (2 * k)), 0);
    set(national, [
      num('baseHP'), num('baseAttack'), num('baseDefense'), num('baseSpeed'), num('baseSpAttack'), num('baseSpDefense'), t1!, t2!, num('catchRate'), num('expYield'),
      ev, lookup(items, f('itemCommon'), where), lookup(items, f('itemRare'), where), genderRatio, num('eggCycles'), num('friendship'), lookup(pokemonH, f('growthRate'), where), e1!, e2!, a1!, a2!,
    ], where);
    counted++;
  }
  if (counted !== PRET_COUNTS[name]) fail(`${repo} species_info.h`, `holds ${counted} species, not ${PRET_COUNTS[name]}`);
  checkComplete(name, table);
  return table;
}

const priced = (rows: Iterable<readonly [string, number]>, where: string): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [name, price] of rows) if (price > 0) out[name.toLowerCase().replaceAll('_', '')] = price;
  return Object.keys(out).length > 0 ? out : fail(where, 'holds no price');
};

/** Red and Blue: the price list in item order, each line named by its item, and the TM prices in thousands. */
export function decodeGen1Prices(files: PretFiles): Record<string, number> {
  const rows = (path: string, line: RegExp, unit: number) => [...files.text(path).matchAll(line)].map(m => [m[2]!, Number(m[1]) * unit] as const);
  return priced([
    ...rows('data/items/prices.asm', /^\s*bcd3 (\d+)\s*; (\w+)$/gm, 1),
    ...rows('data/items/tm_prices.asm', /^\s*nybble (\d+)\s*; (TM\d+)$/gm, 1000),
  ], 'pokered data/items/prices.asm');
}

/** Gold, Silver and Crystal: each item's attributes follow a comment naming it. A price written in hexadecimal marks an item that is never sold. */
export function decodeGen2Prices(files: PretFiles, name: 'gold' | 'crystal'): Record<string, number> {
  const path = 'data/items/attributes.asm';
  return priced([...files.text(path).matchAll(/^; (\w+)\n\s*item_attribute (\d+),/gm)].map(m => [m[1]!, Number(m[2])] as const), `${PRET_REPO_OF[name]} ${path}`);
}

/** Emerald: the item array, keyed by item constant. */
export function decodeEmeraldPrices(files: PretFiles): Record<string, number> {
  const parts = files.text('src/data/items.h').split(/\.itemId\s*=\s*ITEM_(\w+),/);
  const rows: [string, number][] = [];
  for (let i = 1; i < parts.length; i += 2) {
    const price = /\.price\s*=\s*(\d+),/.exec(parts[i + 1]!);
    if (price) rows.push([parts[i]!, Number(price[1])]);
  }
  return priced(rows, 'pokeemerald src/data/items.h');
}

/** FireRed: the item list as JSON. */
export function decodeFireRedPrices(files: PretFiles): Record<string, number> {
  const { items } = JSON.parse(files.text('src/data/items.json')) as { items: { itemId: string; price: number }[] };
  return priced(items.map(item => [item.itemId.replace(/^ITEM_/, ''), item.price] as const), 'pokefirered src/data/items.json');
}

/** The two rolls of the wild held item rule, read as the compare values of the engine's code. */
export function decodeWildItemRule(core: string, where: string): { none: number; second: number } {
  const start = core.indexOf(".WildItem:");
  const end = core.indexOf(".UpdateItem:", start);
  if (start < 0 || end < 0) return fail(where, 'the wild item section was not found');
  const section = core.slice(start, end);
  const none = [...section.matchAll(/^\s*cp (\d+) percent \+ 1$/gm)].map(m => Number(m[1]));
  const second = [...section.matchAll(/^\s*cp (\d+) percent ; \d+% of \d+% = \d+% Item2$/gm)].map(m => Number(m[1]));
  if (none.length !== 1 || second.length !== 1) return fail(where, `the wild held item rolls were not found once each (${none.length} and ${second.length})`);
  if (!/BATTLETYPE_FORCEITEM/.test(section)) return fail(where, 'the forced item battle type is not in the wild item section');
  return { none: none[0]!, second: second[0]! };
}

/** Reads the repositories' files into the extract. */
export function extractPret(files: Readonly<Record<PretRepo, Readonly<Record<string, Uint8Array>>>>, pins: Readonly<Record<PretRepo, { commit: string }>> = PRET_PINS): PretData {
  const readers = Object.fromEntries(PRET_REPOS.map(repo => [repo, new PretFiles(repo, files[repo])])) as Record<PretRepo, PretFiles>;
  const readme = Object.fromEntries(PRET_REPOS.map(repo => [repo, sha256(readers[repo].text(PRET_README))])) as Record<PretRepo, string>;
  const happiness = (repo: 'pokegold' | 'pokecrystal') => {
    const value = assemblyEquates(readers[repo].text('constants/pokemon_data_constants.asm')).get('BASE_HAPPINESS');
    return value ?? fail(repo, 'BASE_HAPPINESS is not defined');
  };
  const tables = {
    rb: decodeGen1(readers.pokered),
    gold: decodeGen2(readers.pokegold, 'gold'),
    crystal: decodeGen2(readers.pokecrystal, 'crystal'),
    e: decodeGen3(readers.pokeemerald, 'e'),
    fr: decodeGen3(readers.pokefirered, 'fr'),
  };
  const wildItemRule = {
    gold: decodeWildItemRule(readers.pokegold.text('engine/battle/core.asm'), 'pokegold engine/battle/core.asm'),
    crystal: decodeWildItemRule(readers.pokecrystal.text('engine/battle/core.asm'), 'pokecrystal engine/battle/core.asm'),
  };
  const baseHappiness = { gold: happiness('pokegold'), crystal: happiness('pokecrystal') };
  const platinum = decodePlatinum(Object.keys(files.pokeplatinum).filter(p => p.startsWith('res/')).map(p => [p, readers.pokeplatinum.text(p)] as const), readers.pokeplatinum.text('generated/moves.txt'));
  const moveNumbers = cDefines(readers.pokeemerald.text('include/constants/moves.h'));
  return {
    berries: { e: decodeEmeraldBerries(readers.pokeemerald.text('src/berry.c')), pt: platinum.berries },
    contests: { e: decodeEmeraldContests(readers.pokeemerald.text('src/data/contest_moves.h'), moveNumbers), pt: platinum.contests },
    repos: Object.fromEntries(PRET_REPOS.map(repo => [repo, { url: PRET_PINS[repo].url, commit: pins[repo].commit, readmeSha256: readme[repo], filesSha256: readers[repo].digest() }])) as PretData['repos'],
    tables,
    prices: {
      rb: decodeGen1Prices(readers.pokered),
      gold: decodeGen2Prices(readers.pokegold, 'gold'),
      crystal: decodeGen2Prices(readers.pokecrystal, 'crystal'),
      e: decodeEmeraldPrices(readers.pokeemerald),
      fr: decodeFireRedPrices(readers.pokefirered),
    },
    baseHappiness,
    wildItemRule,
  };
}

/** The directories and files each repository's sparse checkout reads. Nothing outside them is fetched. */
export const PRET_PATHS: Readonly<Record<PretRepo, readonly string[]>> = {
  pokered: ['/README.md', '/constants/pokedex_constants.asm', '/constants/type_constants.asm', '/constants/pokemon_data_constants.asm', '/data/pokemon/base_stats.asm', '/data/pokemon/base_stats/', '/data/items/prices.asm', '/data/items/tm_prices.asm'],
  pokegold: ['/README.md', '/constants/pokemon_constants.asm', '/constants/item_constants.asm', '/constants/type_constants.asm', '/constants/pokemon_data_constants.asm', '/data/pokemon/base_stats.asm', '/data/pokemon/base_stats/', '/engine/battle/core.asm', '/data/items/attributes.asm'],
  pokecrystal: ['/README.md', '/constants/pokemon_constants.asm', '/constants/item_constants.asm', '/constants/type_constants.asm', '/constants/pokemon_data_constants.asm', '/data/pokemon/base_stats.asm', '/data/pokemon/base_stats/', '/engine/battle/core.asm', '/data/items/attributes.asm'],
  pokeemerald: ['/README.md', '/include/constants/species.h', '/include/constants/pokedex.h', '/include/constants/items.h', '/include/constants/abilities.h', '/include/constants/pokemon.h', '/src/data/pokemon/species_info.h', '/include/constants/moves.h', '/src/berry.c', '/src/data/contest_moves.h', '/src/data/items.h'],
  pokefirered: ['/README.md', '/include/constants/species.h', '/include/constants/pokedex.h', '/include/constants/items.h', '/include/constants/abilities.h', '/include/constants/pokemon.h', '/src/data/pokemon/species_info.h', '/src/data/items.json'],
  pokeplatinum: ['/README.md', '/res/items/data/*_berry.json', '/res/moves/*/data.json', '/generated/moves.txt'],
};

async function walk(dir: string, base = ''): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(join(dir, base), { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) out.push(...(await walk(dir, rel)));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

/** Blobless depth-1 fetch of one commit, a sparse checkout of `paths` (one batch of blobs), and the files read into memory. */
export async function sparseClone(url: string, commit: string, paths: readonly string[]): Promise<Record<string, Uint8Array>> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-pret-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024 })).stdout;
    await git('init', '--quiet');
    await git('remote', 'add', 'origin', url);
    await git('sparse-checkout', 'set', '--no-cone', ...paths);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', commit);
    await git('checkout', '--quiet', '--detach', commit);
    const out: Record<string, Uint8Array> = {};
    for (const rel of await walk(dir)) out[rel] = await readFile(join(dir, rel));
    return out;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function clonePret(): Promise<PretData> {
  const files = Object.fromEntries(await Promise.all(PRET_REPOS.map(async repo => [repo, await sparseClone(PRET_PINS[repo].url, PRET_PINS[repo].commit, PRET_PATHS[repo])] as const))) as Record<PretRepo, Record<string, Uint8Array>>;
  return extractPret(files);
}

const CACHE_KEY = `git sparse ${PRET_REPOS.map(repo => `${repo}@${PRET_PINS[repo].commit}`).join(' ')} prices`;

export async function fetchPretSource(deps: PretDeps): Promise<{ value: PretData; fetchedAt: string }> {
  const entry = await deps.cache.get('pret', 'extract', CACHE_KEY, null, async () => JSON.stringify(await (deps.fetchPret ?? clonePret)()));
  const value = JSON.parse(entry.body) as PretData;
  return { value, fetchedAt: entry.fetchedAt };
}

export const pretAdapter = sourceAdapter({
  refresh: 'pret',
  seed: 'rawPret',
  fixture: 'pret',
  fetch: cache => fetchPretSource({ cache }),
  check(value: PretData) {
    for (const repo of PRET_REPOS) {
      const held = value.repos?.[repo];
      if (held?.commit !== PRET_PINS[repo].commit) throw new Error(`pret cache holds ${repo} at ${held?.commit}, expected ${PRET_PINS[repo].commit}`);
      if (held.readmeSha256 !== PRET_PINS[repo].readmeSha256) throw new Error(`pret ${repo} README hash is ${held.readmeSha256}, expected ${PRET_PINS[repo].readmeSha256}`);
    }
    for (const name of PRET_TABLES) if (value.tables?.[name]?.rows.length !== PRET_COUNTS[name] + 1) throw new Error(`pret cache holds a ${name} table of another length`);
  },
  /**
   * Six pret disassemblies read at pinned commits. None has a licence file, so the evidence is the hash of each README (which names no terms)
   * and of the files read: only numbers are kept.
   */
  record: ({ value, fetchedAt }: Fetched<PretData>) => ({
    fetched: dateOf(fetchedAt),
    license: { spdx: 'none', note: 'No licence file in any of the six repositories at the pins. Only numeric facts are read.' },
    repos: sortKeys(Object.fromEntries(Object.entries(value.repos).map(([name, r]) => [name, { repo: r.url, commit: r.commit, readmeSha256: r.readmeSha256, filesSha256: r.filesSha256 }]))),
  }),
});
