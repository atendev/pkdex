import { badArgument } from './errors.js';
import { createCore, isId } from './core.js';
import type { CallOptions, Dex } from './dex.js';
import { buildEncounters } from './encounters.js';
import { buildEntities } from './entities.js';
import { buildEvolution } from './evolution.js';
import { buildLearnsets } from './learnsets.js';
import { buildSprites } from './sprites.js';
import { Loader } from './loader.js';
import { resolveOptions, type DexOptions } from './options.js';
import type { DataReader } from './source.js';
import { urlReader } from './source.js';

/** Builds a client over the entry's default reader. `createDex` in each entry point is this with its own reader. */
export function createClient(defaultReader: () => DataReader, options?: DexOptions): Dex {
  const resolved = resolveOptions(options);
  const source = resolved.dataSource;
  const reader = source === undefined ? defaultReader() : typeof source === 'string' ? urlReader(source) : source;
  const loader = new Loader(reader, resolved.cache);
  const core = createCore(loader, resolved.cache, resolved.spriteBase);
  const entities = buildEntities(core);
  const resolveGroup = async (id: string, signal?: AbortSignal) => (await entities.versionGroups.get(id, { signal }))?.id;
  const resolveMethod = async (id: string, signal?: AbortSignal) => (await entities.learnMethods.get(id as never, { signal }))?.id;
  const { learnsets, learners } = buildLearnsets(core, resolveGroup, resolveMethod);

  const machines: Dex['machines'] = {
    async get(versionGroup, moveId, options) {
      const group = await entities.versionGroups.get(versionGroup, options);
      if (group === undefined) throw badArgument(`machines.get: unknown version group "${String(versionGroup)}"`);
      const move = await core.resolveId('moves', 'moves', moveId, options?.signal);
      if (move === undefined) return undefined;
      const table = await core.shared(options?.signal, 'machines', () => core.loader.need<Record<string, Record<string, string>>>('machines.json'));
      const row = Object.hasOwn(table, group.id) ? table[group.id]! : undefined;
      return row !== undefined && Object.hasOwn(row, move) ? row[move] : undefined;
    },
  };

  return {
    ...entities,
    moves: { ...entities.moves, learners },
    learnsets,
    encounters: buildEncounters(core, entities.games),
    sprites: buildSprites(core, entities.items),
    evolution: buildEvolution(core),
    machines,
    meta: (callOptions?: CallOptions) => loader.meta(callOptions?.signal) as never,
    isId,
    clearCache: () => core.clear(),
  } as unknown as Dex;
}
