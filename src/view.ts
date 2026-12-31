import { AMIE_GROUPS, gameRows, GEN7_GROUPS } from './entities.js';
import { isId, type Core } from './core.js';
import { buildBattleFacilityLookup } from './battleFacilities.js';
import { buildTrainerLookup } from './trainers.js';
import { buildShopLookup } from './places.js';
import type { CallOptions, Dex, GameQuery, View } from './dex.js';
import { buildDrops } from './drops.js';
import { buildEncounters } from './encounters.js';
import { badArgument } from './errors.js';
import { buildEvolution } from './evolution.js';
import { buildSprites } from './sprites.js';
import { buildLearnsets } from './learnsets.js';
import { deepFreeze } from './loader.js';
import { buildMachines } from './machines.js';
import { checkKeys, strictOptions } from './options.js';
import type { VersionGroup } from './records.js';
import { buildViewEntities, type ViewBase } from './viewEntities.js';

/** The rows of each table that name the group, or `undefined` where no table has one. */
function rowsOf<T extends object>(tables: T | undefined, group: string): T | undefined {
  const kept = Object.entries(tables!).map(([key, rows]) => [key, (rows as { versionGroups: readonly string[] }[]).filter(row => row.versionGroups.includes(group))] as const);
  return kept.some(([, rows]) => rows.length > 0) ? (deepFreeze(Object.fromEntries(kept)) as T) : undefined;
}

type PassThrough = Pick<Dex, 'locations' | 'games' | 'versionGroups' | 'generations' | 'learnMethods' | 'statusConditions' | 'effortLevels' | 'farmHarvests' | 'contests' | 'cooking' | 'eateries' | 'pelago' | 'refresh' | 'amie' | 'statRules' | 'battleRules'>;
type Base = PassThrough & Omit<ViewBase, 'sprites' | 'evolution'>;
type Resolve = (id: string, signal?: AbortSignal) => Promise<string | undefined>;

/** The group a view is for, and the one game when the caller named a game. */
async function target(base: Base, query: string | GameQuery, options?: CallOptions): Promise<{ group: VersionGroup; games: readonly string[] }> {
  const groupOf = async (id: string) => (await base.versionGroups.get(id, options)) as VersionGroup | undefined;
  if (typeof query === 'string') {
    const group = await groupOf(query);
    if (group !== undefined) return { group, games: group.versions };
    const game = await base.games.get(query, options);
    if (game !== undefined) throw badArgument(`dex.at: "${query}" is a game ID. Pass { game: "${game.id}" } for that game, or "${game.versionGroup}" for its version group`);
    throw badArgument(`dex.at: unknown version group "${query}"`);
  }
  if (typeof query !== 'object' || query === null || Object.keys(query).length !== 1 || typeof query.game !== 'string') {
    throw badArgument('dex.at takes a version group ID or { game }');
  }
  const game = await base.games.get(query.game, options);
  if (game === undefined) throw badArgument(`dex.at: unknown game "${query.game}"`);
  const group = await groupOf(game.versionGroup);
  if (group === undefined) throw badArgument(`dex.at: game "${game.id}" names no known version group`);
  return { group, games: [game.id] };
}

export function buildAt(core: Core, base: Base, resolveMethod: Resolve): Dex['at'] {
  return async (query, options) => {
    checkKeys('dex.at', options, [], 'It takes only { signal }.');
    const { group, games } = await target(base, query, options);
    const { learnsets, learners } = buildLearnsets(core, resolveMethod, group.id);
    const entities = buildViewEntities(core, { ...base, sprites: buildSprites(core, base.items), evolution: buildEvolution(core) }, group, games);
    const { versionGroups, generations, learnMethods, statusConditions, effortLevels } = base;
    const locations: Dex['locations'] = group.id === 'brilliant-diamond-shining-pearl' ? base.locations : { ...base.locations, undergroundLevels: async () => [] };
    const farmHarvests: Dex['farmHarvests'] = group.id === 'legends-arceus' ? base.farmHarvests : { get: async () => undefined, list: async () => [] };
    const contests: Dex['contests'] = {
      async get(callOptions) {
        const all = await base.contests.get(callOptions);
        return Object.values(all!.systems).some(s => s.versionGroups.includes(group.id)) ? all : undefined;
      },
    };
    const cooking: Dex['cooking'] = {
      get: async (food, callOptions) => {
        const file = await base.cooking.get(food, callOptions);
        return file?.versionGroups.includes(group.id) ? file : undefined;
      },
    };
    const eateries: Dex['eateries'] = {
      get: async (name, callOptions) => {
        const file = await base.eateries.get(name, callOptions);
        return file?.versionGroups.includes(group.id) ? file : undefined;
      },
    };
    const pelago: Dex['pelago'] = {
      get: async callOptions => {
        const file = await base.pelago.get(callOptions);
        return file?.versionGroups.includes(group.id) ? file : undefined;
      },
    };
    const refresh: Dex['refresh'] = {
      get: async (name, callOptions) => {
        if (!GEN7_GROUPS.includes(group.id)) return undefined;
        const file = await base.refresh.get(name, callOptions);
        return file && gameRows(file, [group.id]) as never;
      },
    };
    const amie: Dex['amie'] = {
      get: async (name, callOptions) => {
        if (!AMIE_GROUPS.includes(group.id)) return undefined;
        const file = await base.amie.get(name, callOptions);
        return file && gameRows(file, [group.id]) as never;
      },
    };
    const statRules: Dex['statRules'] = { get: async callOptions => rowsOf(await base.statRules.get(callOptions), group.id) };
    const battleRules: Dex['battleRules'] = { get: async callOptions => rowsOf(await base.battleRules.get(callOptions), group.id) };
    const hint = `This view already answers as of "${group.id}".`;
    const namespaces = strictOptions(
      {
        ...entities,
        moves: { ...entities.moves, learners },
        locations, games: base.games, versionGroups, generations, learnMethods, statusConditions, effortLevels, farmHarvests, contests, cooking, eateries, pelago, refresh, amie, statRules, battleRules, trainers: buildTrainerLookup(core, { group: group.id, games }), shops: buildShopLookup(core, games), battleFacilities: buildBattleFacilityLookup(core, games),
        learnsets, encounters: buildEncounters(core, base.games, games), drops: buildDrops(core, games), machines: buildMachines(core, group.id),
      } as unknown as Record<string, object>,
      hint,
    );
    const { id, generation, mechanics, presenceCoverage, granularity } = group;
    return Object.freeze({
      versionGroup: deepFreeze({ id, generation, games: [...games], mechanics, presenceCoverage, granularity }),
      ...namespaces,
      async meta(callOptions?: CallOptions) {
        checkKeys('meta', callOptions, [], hint);
        return core.loader.meta(callOptions?.signal);
      },
      isId,
      clearCache: () => core.clear(),
    }) as unknown as View;
  };
}
