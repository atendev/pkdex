import type { Core } from './core.js';
import type { MachinesNamespace } from './dex.js';

/** The machines of one version group. `group` is a current ID. A DLC group keeps its own table. */
export function buildMachines(core: Core, group: string): MachinesNamespace {
  return {
    async get(moveId, options) {
      const move = await core.resolveId('moves', 'moves', moveId, options?.signal);
      if (move === undefined) return undefined;
      const table = await core.shared(options?.signal, 'machines', () => core.loader.need<Record<string, Record<string, string>>>('machines.json'));
      const row = Object.hasOwn(table, group) ? table[group]! : undefined;
      return row !== undefined && Object.hasOwn(row, move) ? row[move] : undefined;
    },
  };
}
