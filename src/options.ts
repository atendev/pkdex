import { badArgument } from './errors.js';
import { isReader, type DataReader, type DataSource } from './source.js';

export interface DexOptions {
  /** A base URL string or a reader. Defaults to the export condition's source. */
  dataSource?: DataSource;
  /** Replaces the sprite base URL. */
  spriteBase?: string;
  /** `false` turns the parsed-file cache off. Concurrent loads still share one read. Default `true`. */
  cache?: boolean;
}

export interface ResolvedOptions {
  dataSource: DataSource | undefined;
  spriteBase: string | undefined;
  cache: boolean;
}

const KEYS = new Set(['dataSource', 'spriteBase', 'cache']);

/** Checks the options synchronously. A malformed option or unknown key throws `bad-argument`. */
export function resolveOptions(options: DexOptions | undefined): ResolvedOptions {
  if (options === undefined) return { dataSource: undefined, spriteBase: undefined, cache: true };
  if (typeof options !== 'object' || options === null || Array.isArray(options)) throw badArgument('createDex options must be an object');
  for (const key of Object.keys(options)) if (!KEYS.has(key)) throw badArgument(`unknown createDex option "${key}"`);
  const { dataSource, spriteBase, cache } = options;
  if (dataSource !== undefined && typeof dataSource !== 'string' && !isReader(dataSource)) throw badArgument('dataSource must be a base URL string or a reader with read(path)');
  if (typeof dataSource === 'string' && dataSource.length === 0) throw badArgument('dataSource must not be empty');
  if (spriteBase !== undefined && (typeof spriteBase !== 'string' || spriteBase.length === 0)) throw badArgument('spriteBase must be a non-empty string');
  if (cache !== undefined && typeof cache !== 'boolean') throw badArgument('cache must be a boolean');
  return { dataSource, spriteBase, cache: cache ?? true };
}

export type { DataReader, DataSource };
