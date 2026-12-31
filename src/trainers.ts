import type { Core } from './core.js';
import type { Dex } from './dex.js';
import type { TrainerBattle, TrainerBattleIndexRow } from './records.js';
import { splitFolder } from './parts.js';

/** `dex.trainers`. A view limits the answers to the battles of its games, in its version group. */
export function buildTrainerLookup(core: Core, view?: { group: string; games: readonly string[] }): Dex['trainers'] {
  const seen = <T extends { games: readonly string[] }>(battle: T) => !view || battle.games.some(game => view.games.includes(game));
  const folder = (versionGroup: string) =>
    (view === undefined || versionGroup === view.group) && /^[a-z0-9-]+$/.test(versionGroup)
      ? splitFolder<TrainerBattleIndexRow, TrainerBattle>(core, `trainers/${versionGroup}`)
      : undefined;
  return {
    get: async (versionGroup, id, options) => {
      const battle = await folder(versionGroup)?.get(id, options?.signal);
      return (battle && seen(battle) ? battle : undefined) as never;
    },
    list: async (versionGroup, options) => ((await folder(versionGroup)?.index(options?.signal))?.rows.filter(seen) ?? []) as never,
    classes: async options => (await core.shared(options?.signal, 'trainer-classes', async () => (await core.loader.maybe<Record<string, string>>('trainers/classes.json')) ?? {})) as never,
  };
}
