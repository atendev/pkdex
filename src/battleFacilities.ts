import type { Core } from './core.js';
import type { Dex } from './dex.js';
import { PkdexError } from './errors.js';
import type { BattleFacility, BattleFacilityIndexRow } from './records.js';

/** `dex.battleFacilities`. A view limits the answers to the files a facility of its games draws from. */
export function buildBattleFacilityLookup(core: Core, games?: readonly string[]): Dex['battleFacilities'] {
  const index = (signal?: AbortSignal) =>
    core.shared(signal, 'battle-facilities', async () => (await core.loader.maybe<BattleFacilityIndexRow[]>('battle-facilities/index.json')) ?? []);
  const rows = async (signal?: AbortSignal) =>
    (await index(signal)).filter(row => !games || row.usedBy.some(use => use.games.some(game => games.includes(game))));
  return {
    list: async options => (await rows(options?.signal)) as never,
    get: async (id, options) => {
      if (!(await rows(options?.signal)).some(row => row.id === id)) return undefined;
      const path = `battle-facilities/${id}.json`;
      const file = await core.shared(options?.signal, `battle-facility:${id}`, () => core.loader.need<BattleFacility>(path));
      if (file.id !== id) throw new PkdexError('bad-data', `${path} holds another file`, { path });
      return file as never;
    },
  };
}
