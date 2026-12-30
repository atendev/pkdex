import { buildAt } from './view.js';
import { CAP_CALLS, checkKeys, strictOptions } from './options.js';
import { buildCompetitive, buildRandomBattles } from './competitive.js';
import { buildConquest } from './conquest.js';
import { createCore, isId } from './core.js';
import { badArgument } from './errors.js';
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
  const hint = 'To ask about a game, use (await dex.at(group)) or (await dex.at({ game })).';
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
  const capDefault = buildLearnsets(capCore, resolveMethod).learnsets;
  const capLearnsets: Dex['cap']['learnsets'] = {
    ...capDefault,
    async get(formeId, options) {
      const { versionGroup, ...rest } = options ?? {};
      if (versionGroup === undefined) return capDefault.get(formeId, rest);
      const group = await entities.versionGroups.get(versionGroup, { signal: rest.signal });
      if (group === undefined) throw badArgument(`unknown version group "${versionGroup}"`);
      return buildLearnsets(capCore, resolveMethod, group.id).learnsets.get(formeId, rest);
    },
  };
  const { appearance: _appearance, ...capFormes } = capEntities.formes;
  const cap = {
    species: capEntities.species,
    formes: capFormes,
    moves: capEntities.moves,
    abilities: capEntities.abilities,
    items: lookup(capCore, SPECS.items, (id, signal) => capCore.loader.need(`items/${id}.json`, signal)),
    learnsets: capLearnsets,
    evolution: buildEvolution(capCore),
  };
  const capTiers = (options?: CallOptions) => {
    checkKeys('cap.tiers', options, ['signal'], hint);
    return core.shared(options?.signal, 'cap:tiers', () => core.loader.need('cap/tiers.json')) as never;
  };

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
    conquest: buildConquest(core),
    cap: { ...strictOptions(cap as unknown as Record<string, object>, hint, CAP_CALLS), tiers: capTiers, randomBattles: buildRandomBattles(capCore, 'cap.randomBattles', 'random-battles') },
    competitive: buildCompetitive(core),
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
