import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';

const execFileAsync = promisify(execFile);

export const ZA_TEXTPORT_REPO_URL = 'https://github.com/projectpokemon/za-textport.git';
/** Release 2.0.2 of the dump (2026-04-22). */
export const ZA_TEXTPORT_COMMIT = '0eb14d75de5282f33b783854e1a5aca8c168d83c';
/** SHA-256 of the repository's `LICENSE` at the pinned commit: the MIT text, "Copyright (c) 2025 Kurt". */
export const ZA_TEXTPORT_LICENSE_SHA256 = 'fa9752faf13f9b30cccf71d0a80e4e897ace013d1653ca61a6e5d04c9ba96cf7';
/** The only files read. No text file is read: game text never ships (spec 6). */
export const ZA_TEXTPORT_FILES = ['Raw/personal_array.json', 'Raw/personal_waza_param_array.json', 'Raw/waza_array.json', 'Raw/item_data.json', 'Raw/waza_param_array.json'] as const;
export const ZA_TEXTPORT_LICENSE_FILE = 'LICENSE';

/** The Legends: Z-A debut version value of `Info.DebutVersion` in the personal table. */
export const ZA_DEBUT_VERSION = 52;

/** One personal-table row of a Pokémon present in the game. Numbers are the game's own codes. */
export interface ZaPersonalRow {
  /** `Info.SpeciesNational`: the national Pokédex number. */
  national: number;
  /** `Info.Form`: the game's form index within the species. */
  form: number;
  debut: number;
  /** Type codes, 0 Normal to 17 Fairy. A single type repeats. */
  types: [number, number];
  /** Ability numbers: `Ability1`, `Ability2`, `AbilityH`. */
  abilities: [number, number, number];
  /** Egg group codes. A single group repeats. */
  eggGroups: [number, number];
  /** HP, Attack, Defense, Special Attack, Special Defense, Speed. */
  evYield: [number, number, number, number, number, number];
  baseStats: [number, number, number, number, number, number];
  /** 1 unevolved, 2 or 3 after one or two evolutions, as the game counts it. */
  evoStage: number;
  /** `BaseEXPAddend`, added to the computed base experience. */
  baseExpAddend: number;
  catchRate: number;
  baseFriendship: number;
}

/** One move of the Z-A table: the `ExtentionType` 0 row of `personal_waza_param_array.json`, for a move `waza_array.json` marks usable. */
export interface ZaMoveRow {
  /** The move number, which is the `num` of the move. */
  id: number;
  /** Type code, 0 Normal to 17 Fairy. */
  type: number;
  power: number;
  critRank: number;
  /** Percent of the user's maximum HP healed. */
  heal: number;
  /** Percent of the damage dealt that the user recovers. */
  drain: number;
  /** Percent of the damage dealt that the user loses, as a positive number. */
  recoil: number;
  /** The `Power` of the move's `ExtentionType` 1 row (the Plus Move variant), or undefined where it has none. */
  plusPower?: number;
  /** The `Power` of the move's `ExtentionType` 2 row (the Rogue Mega Evolution variant), or undefined where it has none. */
  roguePower?: number;
}

/** The timing and range of one row of `waza_param_array.json`, the move's shot table. The variants are rows of their own, numbered from the base move. */
export interface ZaTimingRow {
  /** The move number, plus 1000 for the Plus Move variant and 2000 for the Rogue Mega Evolution variant. */
  id: number;
  /** `WazaRecastTime`, the cooldown. */
  recast: number;
  /** `EffectTime`. */
  duration: number;
  /** `ChargeFrame`. */
  windUp: number;
  /** `AttackLoopFrame`. */
  execution: number;
  /** `WazaRangeMin`, `WazaRangeMax` and `EffectiveRange`. */
  range: [min: number, max: number, effective: number];
}

/** One row of `item_data.json`: the numbers of an item that can carry a price. The row's name, icon and effect fields are not read. */
export interface ZaItemRow {
  /** The game's item number, the index into its item names. */
  id: number;
  /** The buy price in Pokédollars. 0 means the item is not sold. */
  price: number;
  /** The price in Mega Shards, a different currency. Not a Pokédollar price. */
  megaShard: number;
  /** The price at the Colorful Screw exchange. 0 means the item is not exchanged there. */
  colorfulScrew: number;
  /** 0-based TM number for a TM, -1 for any other item. */
  machine: number;
}

/** The compact extract of the dump that the cache holds and the build reads. */
export interface ZaTextportData {
  repo: string;
  commit: string;
  /** SHA-256 of each file read, with the licence file. */
  files: Record<string, string>;
  personal: ZaPersonalRow[];
  moves: ZaMoveRow[];
  items: ZaItemRow[];
  timings: ZaTimingRow[];
}

export interface ZaTextportDeps {
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the extract of the pinned commit. */
  fetchZaTextport?: () => Promise<ZaTextportData>;
}

type Json = unknown;
const fail = (where: string, why: string): never => { throw new Error(`za-textport ${where}: ${why}`); };
const obj = (v: Json, where: string): Record<string, Json> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? v as Record<string, Json> : fail(where, 'is not an object'));
const int = (v: Json, where: string, min = 0, max = 65535): number => (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fail(where, `${JSON.stringify(v)} is not an integer from ${min} to ${max}`));
const decimal = (v: Json, where: string): number => (typeof v === 'number' && v >= 0 && v <= 65535 ? v : fail(where, `${JSON.stringify(v)} is not a number from 0 to 65535`));
const table = (text: string, file: string): Json[] => {
  const rows = obj(JSON.parse(text), file).Table;
  return Array.isArray(rows) ? rows : fail(file, 'has no Table array');
};

const STAT_KEYS = ['HP', 'ATK', 'DEF', 'SPA', 'SPD', 'SPE'] as const;
const six = (v: Json, where: string, max: number) => STAT_KEYS.map(key => int(obj(v, where)[key], `${where}.${key}`, 0, max)) as ZaPersonalRow['baseStats'];

/** Reads the files into the extract. A value outside its range, or a move with no single base row, fails the build. */
export function extractZaTextport(files: Readonly<Record<string, string>>, commit: string): ZaTextportData {
  for (const file of [...ZA_TEXTPORT_FILES, ZA_TEXTPORT_LICENSE_FILE]) if (files[file] === undefined) fail(file, 'is missing');

  const personal: ZaPersonalRow[] = [];
  const personalFile = ZA_TEXTPORT_FILES[0];
  table(files[personalFile]!, personalFile).forEach((entry, i) => {
    const row = obj(entry, `${personalFile}[${i}]`);
    if (row.IsPresentInGame !== true) return;
    const where = `${personalFile}[${i}]`;
    const info = obj(row.Info, `${where}.Info`);
    personal.push({
      national: int(info.SpeciesNational, `${where}.Info.SpeciesNational`, 1),
      form: int(info.Form, `${where}.Info.Form`, 0, 255),
      debut: int(info.DebutVersion, `${where}.Info.DebutVersion`),
      types: [int(row.Type1, `${where}.Type1`, 0, 17), int(row.Type2, `${where}.Type2`, 0, 17)],
      abilities: [int(row.Ability1, `${where}.Ability1`, 1), int(row.Ability2, `${where}.Ability2`, 1), int(row.AbilityH, `${where}.AbilityH`, 1)],
      eggGroups: [int(row.EggGroup1, `${where}.EggGroup1`, 1, 15), int(row.EggGroup2, `${where}.EggGroup2`, 1, 15)],
      evYield: six(row.EVYield, `${where}.EVYield`, 3),
      baseStats: six(row.Base, `${where}.Base`, 255),
      evoStage: int(row.EvoStage, `${where}.EvoStage`, 1, 3),
      baseExpAddend: int(row.BaseEXPAddend, `${where}.BaseEXPAddend`, 0, 1000),
      catchRate: int(row.CatchRate, `${where}.CatchRate`, 1, 255),
      baseFriendship: int(row.BaseFriendship, `${where}.BaseFriendship`, 0, 255),
    });
  });
  const seen = new Set<string>();
  for (const row of personal) {
    const key = `${row.national}:${row.form}`;
    if (seen.has(key)) fail(personalFile, `lists ${key} twice`);
    seen.add(key);
  }

  const usable = new Set<number>();
  const wazaFile = ZA_TEXTPORT_FILES[2];
  for (const [i, entry] of table(files[wazaFile]!, wazaFile).entries()) {
    const row = obj(entry, `${wazaFile}[${i}]`);
    if (row.CanUseMove === true) usable.add(int(row.MoveID, `${wazaFile}[${i}].MoveID`, 1));
  }

  const moves = new Map<number, ZaMoveRow>();
  const variants = new Map<string, number>();
  const paramFile = ZA_TEXTPORT_FILES[1];
  for (const [i, entry] of table(files[paramFile]!, paramFile).entries()) {
    const outer = obj(entry, `${paramFile}[${i}]`).Table;
    if (!Array.isArray(outer) || outer.length !== 1) fail(`${paramFile}[${i}]`, 'does not hold one row');
    const where = `${paramFile}[${i}]`;
    const row = obj((outer as Json[])[0], where);
    const extension = int(row.ExtentionType, `${where}.ExtentionType`, 0, 255);
    const id = int(row.WazaID, `${where}.WazaID`);
    if (!usable.has(id)) continue;
    if (extension === 1 || extension === 2) {
      const key = `${extension}:${id}`;
      const power = int(row.Power, `${where}.Power`, 0, 1000);
      if (variants.get(key) !== undefined && variants.get(key) !== power) fail(paramFile, `has two variant rows for move ${id} with different powers`);
      variants.set(key, power);
      continue;
    }
    if (extension !== 0) continue;
    if (moves.has(id)) fail(paramFile, `has two base rows for move ${id}`);
    moves.set(id, {
      id,
      type: int(row.Type, `${where}.Type`, 0, 17),
      power: int(row.Power, `${where}.Power`, 0, 1000),
      critRank: int(row.CriticalRank, `${where}.CriticalRank`, 0, 10),
      heal: int(row.HpRecoverRatio, `${where}.HpRecoverRatio`, 0, 100),
      drain: int(row.DamageDrainRatio, `${where}.DamageDrainRatio`, 0, 100),
      recoil: Math.abs(int(row.DamageRecoverRatio, `${where}.DamageRecoverRatio`, -100, 0)),
    });
  }
  for (const [key, power] of variants) {
    const [extension, id] = key.split(':').map(Number) as [number, number];
    const base = moves.get(id);
    if (base) base[extension === 1 ? 'plusPower' : 'roguePower'] = power;
  }
  const unlisted = [...usable].filter(id => !moves.has(id));
  if (unlisted.length) fail(paramFile, `has no base row for usable move(s) ${unlisted.slice(0, 10).join(', ')}`);

  const items: ZaItemRow[] = [];
  const itemFile = ZA_TEXTPORT_FILES[3];
  for (const [i, entry] of table(files[itemFile]!, itemFile).entries()) {
    const where = `${itemFile}[${i}]`;
    const row = obj(entry, where);
    items.push({
      id: int(row.Id, `${where}.Id`, 1),
      price: int(row.Price, `${where}.Price`, 0, 9_999_999),
      megaShard: int(row.PriceMegaShard, `${where}.PriceMegaShard`, 0, 9_999_999),
      colorfulScrew: int(row.PriceColorfulScrew, `${where}.PriceColorfulScrew`, 0, 9_999_999),
      machine: int(row.MachineIndex, `${where}.MachineIndex`, -1, 999),
    });
  }
  if (new Set(items.map(item => item.id)).size !== items.length) fail(itemFile, 'lists an item number twice');

  const timings = new Map<number, ZaTimingRow>();
  const shotFile = ZA_TEXTPORT_FILES[4];
  for (const [i, entry] of table(files[shotFile]!, shotFile).entries()) {
    const outer = obj(entry, `${shotFile}[${i}]`).Table;
    for (const [j, inner] of (Array.isArray(outer) ? outer : fail(`${shotFile}[${i}]`, 'has no Table array')).entries()) {
      const where = `${shotFile}[${i}][${j}]`;
      const row = obj(inner, where);
      const id = int(row.WazaId, `${where}.WazaId`);
      if (!usable.has(id % 1000) || id >= 3000) continue;
      const timing: ZaTimingRow = {
        id,
        recast: int(row.WazaRecastTime, `${where}.WazaRecastTime`),
        duration: decimal(row.EffectTime, `${where}.EffectTime`),
        windUp: int(row.ChargeFrame, `${where}.ChargeFrame`),
        execution: int(row.AttackLoopFrame, `${where}.AttackLoopFrame`),
        range: [decimal(row.WazaRangeMin, `${where}.WazaRangeMin`), decimal(row.WazaRangeMax, `${where}.WazaRangeMax`), decimal(row.EffectiveRange, `${where}.EffectiveRange`)],
      };
      const seen = timings.get(id);
      if (seen && JSON.stringify(seen) !== JSON.stringify(timing)) fail(shotFile, `has two rows for move ${id} with different timing or range`);
      timings.set(id, timing);
    }
  }
  const untimed = [...usable].filter(id => !timings.has(id));
  if (untimed.length) fail(shotFile, `has no row for usable move(s) ${untimed.slice(0, 10).join(', ')}`);

  return {
    repo: ZA_TEXTPORT_REPO_URL,
    commit,
    files: Object.fromEntries([...ZA_TEXTPORT_FILES, ZA_TEXTPORT_LICENSE_FILE].map(file => [file, sha256(files[file]!)])),
    personal: personal.sort((a, b) => a.national - b.national || a.form - b.form),
    moves: [...moves.values()].sort((a, b) => a.id - b.id),
    items: items.sort((a, b) => a.id - b.id),
    timings: [...timings.values()].sort((a, b) => a.id - b.id),
  };
}

/** Blobless, depth-1 fetch of the pinned commit, then `git show` of each file read. */
export async function cloneZaTextport(): Promise<ZaTextportData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-za-textport-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024 })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', ZA_TEXTPORT_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', ZA_TEXTPORT_COMMIT);
    const files: Record<string, string> = {};
    for (const file of [...ZA_TEXTPORT_FILES, ZA_TEXTPORT_LICENSE_FILE]) files[file] = await git('show', `${ZA_TEXTPORT_COMMIT}:${file}`);
    return extractZaTextport(files, ZA_TEXTPORT_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchZaTextportSource(deps: ZaTextportDeps): Promise<{ value: ZaTextportData; fetchedAt: string }> {
  const entry = await deps.cache.get('zatextport', 'extract', `git show ${ZA_TEXTPORT_REPO_URL} ${ZA_TEXTPORT_COMMIT} ${ZA_TEXTPORT_FILES.join(' ')} v6`, null, async () =>
    JSON.stringify(await (deps.fetchZaTextport ?? cloneZaTextport)()),
  );
  const value = JSON.parse(entry.body) as ZaTextportData;
  return { value, fetchedAt: entry.fetchedAt };
}

export const zaTextportAdapter = sourceAdapter({
  refresh: 'zatextport',
  seed: 'rawZaTextport',
  fixture: 'zatextport',
  fetch: cache => fetchZaTextportSource({ cache }),
  check(value: ZaTextportData) {
    if (value.commit !== ZA_TEXTPORT_COMMIT) throw new Error(`za-textport cache holds commit ${value.commit}, expected ${ZA_TEXTPORT_COMMIT}`);
    if (value.files[ZA_TEXTPORT_LICENSE_FILE] !== ZA_TEXTPORT_LICENSE_SHA256) throw new Error(`za-textport LICENSE hash is ${value.files[ZA_TEXTPORT_LICENSE_FILE]}, expected ${ZA_TEXTPORT_LICENSE_SHA256}`);
    if (!value.personal?.length || !value.moves?.length || !value.items?.length || !value.timings?.length) throw new Error('za-textport cache holds no personal rows, moves, items or timings');
  },
  record: (fetched: Fetched<ZaTextportData>) => licensedRecord(fetched, 'MIT', ZA_TEXTPORT_LICENSE_FILE),
});
