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

type Call = [at: number | ((args: readonly unknown[]) => number), ...keys: string[]];

const itemSubject = (args: readonly unknown[]) => (typeof args[0] === 'object' && args[0] !== null && 'item' in args[0] ? 1 : 2);

const LOOKUP: Record<string, Call> = { get: [1], list: [1], bySource: [1] };
const CLOSED: Record<string, Call> = { get: [1], list: [0], bySource: [1] };

/** Every client call: where its options sit and which keys it takes beside `signal`. */
const CALLS: Record<string, Record<string, Call>> = {
  species: LOOKUP,
  formes: { ...LOOKUP, species: [1], appearance: [2] },
  moves: { ...LOOKUP, learners: [1, 'method', 'includeEvents'] },
  items: { ...LOOKUP, heldBy: [1], pickups: [1] },
  abilities: LOOKUP,
  pokedexes: { ...LOOKUP, forSpecies: [1] },
  locations: { ...LOOKUP, undergroundLevels: [0] },
  locationAreas: LOOKUP,
  types: CLOSED,
  natures: CLOSED,
  games: CLOSED,
  versionGroups: CLOSED,
  generations: CLOSED,
  learnMethods: CLOSED,
  statusConditions: CLOSED,
  effortLevels: CLOSED,
  farmHarvests: CLOSED,
  contests: { get: [0] },
  cooking: { get: [1] },
  eateries: { get: [1] },
  pelago: { get: [0] },
  refresh: { get: [1] },
  amie: { get: [1] },
  statRules: { get: [0] },
  battleRules: { get: [0] },
  battleFacilities: { get: [1], list: [0] },
  trainers: { get: [2], list: [1], classes: [0] },
  shops: { get: [1], list: [0] },
  special: LOOKUP,
  learnsets: { get: [1, 'method', 'includeEvents', 'includePrevoEggMoves'], versionGroups: [1] },
  encounters: { forForme: [1], forSpecies: [1], raids: [1], outbreaks: [1], special: [1] },
  drops: { forForme: [1], forSpecies: [1], levelTiers: [0] },
  sprites: { url: [itemSubject], first: [2], list: [1] },
  evolution: { chain: [1], evolvesInto: [1], evolvesFrom: [1] },
  machines: { get: [1] },
};

function checkKeys(name: string, options: unknown, keys: readonly string[], hint: string): void {
  if (options === undefined) return;
  if (typeof options !== 'object' || options === null || Array.isArray(options)) throw badArgument(`${name}: options must be an object`);
  for (const key of Object.keys(options)) if (key !== 'signal' && !keys.includes(key)) throw badArgument(`${name}: unknown option "${key}". ${hint}`);
}

/** Wraps every method of the given namespaces so an unknown option key rejects with `bad-argument`. A method that `CALLS` does not list fails here, at construction. */
/** `dex.cap` takes the ordinary options, and a version group for its learnsets because it has no `at` view. */
export const CAP_CALLS: typeof CALLS = { ...CALLS, learnsets: { ...CALLS.learnsets, get: [1, 'method', 'includeEvents', 'includePrevoEggMoves', 'versionGroup'] } };

export function strictOptions<N extends Record<string, object>>(namespaces: N, hint: string, calls = CALLS): N {
  return Object.fromEntries(Object.entries(namespaces).map(([ns, methods]) => [ns, Object.fromEntries(Object.entries(methods).map(([method, run]) => {
    const call = calls[ns]?.[method];
    if (call === undefined) throw new Error(`no option rule for ${ns}.${method}`);
    const [at, ...keys] = call;
    return [method, async (...args: unknown[]) => {
      checkKeys(`${ns}.${method}`, args[typeof at === 'number' ? at : at(args)], keys, hint);
      return (run as (...a: unknown[]) => unknown)(...args);
    }];
  }))])) as N;
}

export { checkKeys };
export type { DataReader, DataSource };
