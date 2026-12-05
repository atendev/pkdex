import { parseShowdownTable, type DataValue } from './showdownData';
import { SHOWDOWN_MOD_DIR, type ShowdownMod } from './showdownSource';

export const ZA_SOURCE = 'gen9legends';

/** Both groups read the one mod: Mega Dimension resolves like Legends: Z-A. */
export const ZA_GROUPS = ['legends-za', 'mega-dimension'] as const;

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
export type BaseStats = Record<(typeof STATS)[number], number>;

export interface ZaMod {
  /** Forme id to whether the mod holds it as present. A forme the mod does not list has no entry. */
  formes: ReadonlyMap<string, boolean>;
  /** Move ids by forme id. For presence only: these rows never resolve a value or ship. */
  learnsets: ReadonlyMap<string, ReadonlySet<string>>;
  /** Every move some learnset lists. For presence only. */
  moves: ReadonlySet<string>;
  /** The mod's only value overrides. */
  baseStats: ReadonlyMap<string, BaseStats>;
}

type Table = Record<string, DataValue>;

const record = (value: DataValue, where: string): Table => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${where} is not an object`);
  return value;
};

function table(mod: ShowdownMod, file: string, name: string): [string, Table][] {
  const source = mod.files[file];
  if (source === undefined) throw new Error(`${SHOWDOWN_MOD_DIR} has no ${file}`);
  return Object.entries(parseShowdownTable(file, source, name)).map(([id, value]) => [id, record(value, `${file}:${id}`)]);
}

const READ = new Set(['formats-data.ts', 'learnsets.ts', 'pokedex.ts', 'scripts.ts']);

/** Reads the `gen9legends` mod. A data file or value override it does not know fails, so none is dropped silently. */
export function readZaMod(mod: ShowdownMod): ZaMod {
  const unread = Object.keys(mod.files).filter(file => !READ.has(file));
  if (unread.length) throw new Error(`${SHOWDOWN_MOD_DIR} has files nothing reads: ${unread.join(', ')}`);

  const formes = new Map(table(mod, 'formats-data.ts', 'FormatsData').map(([id, entry]) => [id, !entry.isNonstandard]));

  const learnsets = new Map<string, ReadonlySet<string>>();
  const moves = new Set<string>();
  for (const [id, entry] of table(mod, 'learnsets.ts', 'Learnsets')) {
    if (entry.learnset === undefined) continue;
    const ids = Object.keys(record(entry.learnset, `learnsets.ts:${id}.learnset`));
    learnsets.set(id, new Set(ids));
    for (const move of ids) moves.add(move);
  }

  const baseStats = new Map<string, BaseStats>();
  for (const [id, entry] of table(mod, 'pokedex.ts', 'Pokedex')) {
    const unknown = Object.keys(entry).filter(key => key !== 'inherit' && key !== 'baseStats');
    if (unknown.length) throw new Error(`pokedex.ts:${id} overrides fields nothing reads: ${unknown.join(', ')}`);
    const stats = record(entry.baseStats, `pokedex.ts:${id}.baseStats`);
    if (!STATS.every(stat => typeof stats[stat] === 'number')) throw new Error(`pokedex.ts:${id}.baseStats is incomplete`);
    baseStats.set(id, Object.fromEntries(STATS.map(stat => [stat, stats[stat]])) as BaseStats);
  }
  return { formes, learnsets, moves, baseStats };
}
