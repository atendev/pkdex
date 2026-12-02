import { badArgument } from './errors.js';
import type { Core } from './core.js';
import type { Dex } from './dex.js';
import { speciesFile } from './entities.js';
import { deepFreeze } from './loader.js';
import type { EncounterBlock, FormeEncounter, Game } from './records.js';

export function buildEncounters(core: Core, games: Dex['games']): Dex['encounters'] {
  const rowsOf = async (formeId: string, signal?: AbortSignal): Promise<readonly FormeEncounter[]> =>
    (await core.loader.maybe<FormeEncounter[]>(`indexes/forme-encounters/${formeId}.json`, signal)) ?? [];

  /** The games to answer for: the named one (an unknown ID is `bad-argument`), else all in `games.json` order. */
  async function gamesFor(game: string | undefined, signal?: AbortSignal): Promise<readonly Game[]> {
    if (game === undefined) return (await games.list({ signal })) as never;
    if (typeof game !== 'string') throw badArgument('game must be a string');
    const one = await games.get(game, { signal });
    if (one === undefined) throw badArgument(`unknown game "${game}"`);
    return [one] as never;
  }

  const blocks = (list: readonly Game[], rows: readonly FormeEncounter[]): EncounterBlock[] =>
    list.map(g => {
      const block: EncounterBlock = { game: g.id, coverage: g.encounterCoverage.status, encounters: rows.filter(r => r.version === g.id) as FormeEncounter[] };
      if (g.encounterCoverage.notes !== undefined) block.notes = g.encounterCoverage.notes as never;
      return block;
    });

  return {
    async forForme(formeId, options) {
      const signal = options?.signal;
      const list = await gamesFor(options?.game, signal);
      const current = await core.resolveId('formes', 'formes', formeId, signal);
      if (current === undefined) return undefined;
      return deepFreeze(blocks(list, await rowsOf(current, signal))) as never;
    },
    async forSpecies(speciesId, options) {
      const signal = options?.signal;
      const list = await gamesFor(options?.game, signal);
      const current = await core.resolveId('species', 'species', speciesId, signal);
      if (current === undefined) return undefined;
      const rows: FormeEncounter[] = [];
      for (const forme of (await speciesFile(core, current, signal)).species.formes) rows.push(...(await rowsOf(forme, signal)));
      return deepFreeze(blocks(list, rows)) as never;
    },
  };
}
