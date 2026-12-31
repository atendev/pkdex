/**
 * Legends: Z-A's trainer table from za-textport (ADR 0005, the trainer tables update): numbers, flags and the game's own row IDs. The text files with the
 * trainers' names are not read.
 */

import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { licensedRecord, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { sha256 } from '../pipeline/hash';
import { ZA_TEXTPORT_COMMIT, ZA_TEXTPORT_LICENSE_FILE, ZA_TEXTPORT_LICENSE_SHA256, ZA_TEXTPORT_REPO_URL } from './zaTextportSource';

const execFileAsync = promisify(execFile);

export const ZA_TRAINER_FILES = ['Raw/trdata_array.json', 'Raw/personal_array.json', ZA_TEXTPORT_LICENSE_FILE] as const;
/** A row the developers left in. */
export const ZA_TEST_ROW = '00_test_data';

export interface ZaTrainerMon {
  national: number;
  /** The game's form index within the species. */
  form: number;
  level: number;
  gender?: 'M' | 'F';
  /** Item number. */
  item?: number;
  /** Move numbers, and which of them are Plus Moves. */
  moves: number[];
  plus: number[];
  /** HP, Attack, Defense, Special Attack, Special Defense, Speed. */
  evs: number[];
  alpha: boolean;
}

export interface ZaTrainerRow {
  id: string;
  /** The game's hash of the trainer type. */
  type: string;
  rank: number;
  money: number;
  mega: boolean;
  ai: string[];
  party: ZaTrainerMon[];
}

export interface ZaTrainerData {
  repo: string;
  commit: string;
  files: Record<string, string>;
  rows: ZaTrainerRow[];
}

type Json = Record<string, unknown>;
const fail = (where: string, why: string): never => { throw new Error(`za-textport trainers ${where}: ${why}`); };
const num = (v: unknown, where: string): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : fail(where, `${JSON.stringify(v)} is not a count`));
const AI = { AiBasic: 'basic', AiHigh: 'high', AiExpert: 'expert', AiDouble: 'double', AiRaid: 'raid', AiWeak: 'weak', AiItem: 'item', AiChange: 'switch' } as const;
const STATS = ['HP', 'ATK', 'DEF', 'SPA', 'SPD', 'SPE'] as const;

export function extractZaTrainers(files: Readonly<Record<string, string>>, commit: string): ZaTrainerData {
  const table = (path: string): Json[] => (JSON.parse(files[path] ?? fail(path, 'is missing')) as { Table?: Json[] }).Table ?? fail(path, 'has no Table');
  const species = new Map(table(ZA_TRAINER_FILES[1]).map(row => {
    const info = row.Info as Json;
    return [`${num(info.SpeciesInternal, 'personal')}:${num(info.Form, 'personal')}`, num(info.SpeciesNational, 'personal')] as const;
  }));
  // The hash is too large for a JSON number, so it is read as text.
  const text = (files[ZA_TRAINER_FILES[0]] ?? fail(ZA_TRAINER_FILES[0], 'is missing')).replace(/"(TrType2?)":\s*(\d+)/g, '"$1": "$2"');
  const rows = ((JSON.parse(text) as { Table: Json[] }).Table).filter(row => row.TrId !== ZA_TEST_ROW).map((row): ZaTrainerRow => {
    const id = String(row.TrId);
    const party = [1, 2, 3, 4, 5, 6].map(i => row[`Poke${i}`] as Json).filter(p => p.DevId !== 0).map((p): ZaTrainerMon => {
      const [dev, form] = [num(p.DevId, id), num(p.FormId, id)];
      const moves = [1, 2, 3, 4].map(i => p[`Waza${i}`] as { WazaId: number; IsPlusWaza: boolean }).filter(m => m.WazaId !== 0);
      const sex = num(p.Sex, id);
      if (sex > 2) fail(id, `sex ${sex}`);
      return {
        national: species.get(`${dev}:${form}`) ?? fail(id, `species ${dev} form ${form} is not in the personal table`),
        form,
        level: num(p.Level, id),
        ...(sex !== 0 && { gender: sex === 1 ? ('M' as const) : ('F' as const) }),
        ...(p.Item !== 0 && { item: num(p.Item, id) }),
        moves: moves.map(m => m.WazaId),
        plus: moves.filter(m => m.IsPlusWaza).map(m => m.WazaId),
        evs: STATS.map(stat => num((p.EffortValue as Json)[stat], id)),
        alpha: p.IsOybn === true,
      };
    });
    return {
      id, type: String(row.TrType), rank: num(row.ZARank, id), money: num(row.MoneyRate, id), mega: row.MegEvolution === true,
      ai: Object.entries(AI).flatMap(([field, slug]) => (row[field] === true ? [slug] : [])), party,
    };
  });
  return { repo: ZA_TEXTPORT_REPO_URL, commit, files: Object.fromEntries(ZA_TRAINER_FILES.map(path => [path, sha256(files[path] ?? '')])), rows };
}

export async function cloneZaTrainers(): Promise<ZaTrainerData> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-za-trainers-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 256 * 1024 * 1024 })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', ZA_TEXTPORT_REPO_URL);
    await git('fetch', '--quiet', '--depth', '1', '--filter=blob:none', 'origin', ZA_TEXTPORT_COMMIT);
    const files: Record<string, string> = {};
    for (const file of ZA_TRAINER_FILES) files[file] = await git('show', `${ZA_TEXTPORT_COMMIT}:${file}`);
    return extractZaTrainers(files, ZA_TEXTPORT_COMMIT);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchZaTrainers(deps: { cache: SourceCache; fetch?: () => Promise<ZaTrainerData> }): Promise<{ value: ZaTrainerData; fetchedAt: string }> {
  const entry = await deps.cache.get('zatrainers', 'extract', `git show ${ZA_TEXTPORT_REPO_URL} ${ZA_TEXTPORT_COMMIT} ${ZA_TRAINER_FILES.join(' ')} v1`, null, async () => JSON.stringify(await (deps.fetch ?? cloneZaTrainers)()));
  return { value: JSON.parse(entry.body) as ZaTrainerData, fetchedAt: entry.fetchedAt };
}

export const zaTrainersAdapter = sourceAdapter({
  refresh: 'zatrainers',
  seed: 'rawZaTrainers',
  fixture: 'zatrainers',
  fetch: cache => fetchZaTrainers({ cache }),
  check(value: ZaTrainerData) {
    if (value.commit !== ZA_TEXTPORT_COMMIT) throw new Error(`za-textport trainers cache holds commit ${value.commit}, expected ${ZA_TEXTPORT_COMMIT}`);
    if (value.files[ZA_TEXTPORT_LICENSE_FILE] !== ZA_TEXTPORT_LICENSE_SHA256) throw new Error('za-textport LICENSE hash moved');
    if (!value.rows.length) throw new Error('za-textport trainers cache holds no rows');
  },
  record: (fetched: Fetched<ZaTrainerData>) => licensedRecord(fetched, 'MIT', ZA_TEXTPORT_LICENSE_FILE),
});
