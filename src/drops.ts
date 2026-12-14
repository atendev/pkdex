import type { Core } from './core.js';
import type { Dex } from './dex.js';
import { speciesFile } from './entities.js';
import { deepFreeze } from './loader.js';
import type { Drop, DropTier } from './records.js';

/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export function buildDrops(core: Core, scope?: readonly string[]): Dex['drops'] {
  const rowsOf = async (formeId: string, signal?: AbortSignal): Promise<readonly Drop[]> =>
    (await core.loader.maybe<Drop[]>(`indexes/forme-drops/${formeId}.json`, signal)) ?? [];

  const inScope = <Row extends { version: string }>(rows: readonly Row[]): Row[] => (scope === undefined ? [...rows] : rows.filter(r => scope.includes(r.version)));

  return {
    async forForme(formeId, options) {
      const signal = options?.signal;
      const current = await core.resolveId('formes', 'formes', formeId, signal);
      if (current === undefined) return undefined;
      return deepFreeze(inScope(await rowsOf(current, signal))) as never;
    },
    async forSpecies(speciesId, options) {
      const signal = options?.signal;
      const current = await core.resolveId('species', 'species', speciesId, signal);
      if (current === undefined) return undefined;
      const rows: Drop[] = [];
      for (const forme of (await speciesFile(core, current, signal)).species.formes) rows.push(...(await rowsOf(forme, signal)));
      return deepFreeze(inScope(rows)) as never;
    },
    async levelTiers(options) {
      const rows = (await core.loader.maybe<DropTier[]>('drop-tiers.json', options?.signal)) ?? [];
      return deepFreeze(inScope(rows)) as never;
    },
  };
}
