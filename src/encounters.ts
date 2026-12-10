import type { Core } from './core.js';
import type { Dex } from './dex.js';
import { speciesFile } from './entities.js';
import { deepFreeze } from './loader.js';
import type { EncounterBlock, FormeEncounter, Game, WildLevel } from './records.js';

const hasWildLevels = (g: Game): boolean => g.encounterCoverage.status === 'species-and-levels' || g.encounterCoverage.status === 'species-and-levels-shared';

/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export function buildEncounters(core: Core, games: Dex['games'], scope?: readonly string[]): Dex['encounters'] {
  const rowsOf = async (formeId: string, signal?: AbortSignal): Promise<readonly FormeEncounter[]> =>
    (await core.loader.maybe<FormeEncounter[]>(`indexes/forme-encounters/${formeId}.json`, signal)) ?? [];

  const wildOf = async (formeId: string, signal?: AbortSignal): Promise<readonly WildLevel[]> =>
    (await core.loader.maybe<WildLevel[]>(`indexes/forme-wild-levels/${formeId}.json`, signal)) ?? [];

  /** The games to answer for, in `games.json` order. */
  async function gamesFor(signal?: AbortSignal): Promise<readonly Game[]> {
    const all = (await games.list({ signal })) as unknown as readonly Game[];
    return scope === undefined ? all : all.filter(g => scope.includes(g.id));
  }

  const blocks = (list: readonly Game[], rows: readonly FormeEncounter[], wild: readonly WildLevel[]): EncounterBlock[] =>
    list.map(g => {
      const block: EncounterBlock = { game: g.id, coverage: g.encounterCoverage.status, encounters: rows.filter(r => r.version === g.id) as FormeEncounter[] };
      if (hasWildLevels(g)) block.wildLevels = wild.filter(r => r.version === g.id) as WildLevel[];
      if (g.encounterCoverage.notes !== undefined) block.notes = g.encounterCoverage.notes as never;
      return block;
    });

  return {
    async forForme(formeId, options) {
      const signal = options?.signal;
      const list = await gamesFor(signal);
      const current = await core.resolveId('formes', 'formes', formeId, signal);
      if (current === undefined) return undefined;
      return deepFreeze(blocks(list, await rowsOf(current, signal), list.some(hasWildLevels) ? await wildOf(current, signal) : [])) as never;
    },
    async forSpecies(speciesId, options) {
      const signal = options?.signal;
      const list = await gamesFor(signal);
      const current = await core.resolveId('species', 'species', speciesId, signal);
      if (current === undefined) return undefined;
      const rows: FormeEncounter[] = [];
      const wild: WildLevel[] = [];
      for (const forme of (await speciesFile(core, current, signal)).species.formes) {
        rows.push(...(await rowsOf(forme, signal)));
        if (list.some(hasWildLevels)) wild.push(...(await wildOf(forme, signal)));
      }
      return deepFreeze(blocks(list, rows, wild)) as never;
    },
  };
}
