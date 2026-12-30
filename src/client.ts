import { buildAt } from './view.js';
import { checkKeys, strictOptions } from './options.js';
import { createCore, isId } from './core.js';
import type { CallOptions, Dex } from './dex.js';
import { buildDrops } from './drops.js';
import { buildEncounters } from './encounters.js';
import { buildEntities, lookup, SPECS } from './entities.js';
import { buildEvolution } from './evolution.js';
import { buildLearnsets } from './learnsets.js';
import { buildSprites } from './sprites.js';
import { Loader } from './loader.js';
import { resolveOptions, type DexOptions } from './options.js';

import type { DataReader } from './source.js';
import { urlReader } from './source.js';

/** Files `dex.cap` reads from the main tree: its learnsets name ordinary version groups. */
const SHARED = new Set(['meta.json', 'version-groups.json', 'machines.json']);
const under = (reader: DataReader, folder: string): DataReader => ({ read: path => reader.read(SHARED.has(path) ? path : `${folder}${path}`) });

/** Builds a client over the entry's default reader. `createDex` in each entry point is this with its own reader. */
export function createClient(defaultReader: () => DataReader, options?: DexOptions): Dex {
  const resolved = resolveOptions(options);
  const source = resolved.dataSource;
  const reader = source === undefined ? defaultReader() : typeof source === 'string' ? urlReader(source) : source;
  const loader = new Loader(reader, resolved.cache);
  const core = createCore(loader, resolved.cache, resolved.spriteBase);
  const entities = buildEntities(core);
  const capCore = createCore(new Loader(under(reader, 'cap/'), resolved.cache), resolved.cache, resolved.spriteBase);
  const capEntities = buildEntities(capCore);
  const resolveMethod = async (id: string, signal?: AbortSignal) => (await entities.learnMethods.get(id as never, { signal }))?.id;
  const { learnsets, learners } = buildLearnsets(core, resolveMethod);
  const cap = {
    species: capEntities.species,
    formes: capEntities.formes,
    moves: capEntities.moves,
    abilities: capEntities.abilities,
    items: lookup(capCore, SPECS.items, (id, signal) => capCore.loader.need(`items/${id}.json`, signal)),
    learnsets: buildLearnsets(capCore, resolveMethod).learnsets,
    evolution: buildEvolution(capCore),
  };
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
      special: lookup(core, SPECS.special, (id, signal) => core.loader.need(`special/${id}.json`, signal)),
    } as unknown as Record<string, object>, hint),
    cap: strictOptions(cap as unknown as Record<string, object>, hint),
    at: buildAt(core, entities, resolveMethod),
    async meta(callOptions?: CallOptions) {
      checkKeys('meta', callOptions, [], hint);
      return loader.meta(callOptions?.signal) as never;
    },
    isId,
    clearCache: () => {
      core.clear();
      capCore.clear();
    },
  } as unknown as Dex;
}
