import type { Core } from './core.js';
import type { Dex } from './dex.js';
import type { TrainerBattle, TrainerBattleIndexRow } from './records.js';
import { splitFolder } from './parts.js';

/** `dex.trainers`. `group` limits the answers to one version group, as on a view. */
export function buildTrainerLookup(core: Core, group?: string): Dex['trainers'] {
  const folder = (versionGroup: string) =>
    (group === undefined || versionGroup === group) && /^[a-z0-9-]+$/.test(versionGroup)
      ? splitFolder<TrainerBattleIndexRow, TrainerBattle>(core, `trainers/${versionGroup}`)
      : undefined;
  return {
    get: async (versionGroup, id, options) => (await folder(versionGroup)?.get(id, options?.signal)) as never,
    list: async (versionGroup, options) => ((await folder(versionGroup)?.index(options?.signal))?.rows ?? []) as never,
    classes: async options => (await core.shared(options?.signal, 'trainer-classes', async () => (await core.loader.maybe<Record<string, string>>('trainers/classes.json')) ?? {})) as never,
  };
}
