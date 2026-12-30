import { buildAt } from './view.js';
import { checkKeys, strictOptions } from './options.js';
import { buildConquest } from './conquest.js';
import { createCore, isId } from './core.js';
import type { CallOptions, Dex } from './dex.js';
import { buildDrops } from './drops.js';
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
  const resolveMethod = async (id: string, signal?: AbortSignal) => (await entities.learnMethods.get(id as never, { signal }))?.id;
  const { learnsets, learners } = buildLearnsets(core, resolveMethod);
  const hint = 'To ask about a game, use (await dex.at(group)) or (await dex.at({ game })).';

  return {
    ...strictOptions({
      ...entities,
      moves: { ...entities.moves, learners },
      learnsets,
      encounters: buildEncounters(core, entities.games),
      drops: buildDrops(core),
      sprites: buildSprites(core, entities.items),
      evolution: buildEvolution(core),
    } as unknown as Record<string, object>, hint),
    conquest: buildConquest(core),
    at: buildAt(core, entities, resolveMethod),
    async meta(callOptions?: CallOptions) {
      checkKeys('meta', callOptions, [], hint);
      return loader.meta(callOptions?.signal) as never;
    },
    isId,
    clearCache: () => core.clear(),
  } as unknown as Dex;
}
