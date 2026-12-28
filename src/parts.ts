import type { Core } from './core.js';
import { PkdexError } from './errors.js';

/**
 * A folder split into `index.json` and numbered parts. Nothing is read before the first call. A folder the source
 * lacks has no rows, so a `list` over it gives `[]` and a `get` gives `undefined`.
 */
export function splitFolder<Row extends { id: string; part: number }, Rec extends { id: string }>(core: Core, dir: string) {
  const index = (signal?: AbortSignal) =>
    core.shared(signal, `parts:${dir}`, async () => {
      const rows = (await core.loader.maybe<Row[]>(`${dir}/index.json`)) ?? [];
      return { rows, byId: new Map(rows.map(r => [r.id, r])) };
    });
  return {
    index,
    async get(id: string, signal?: AbortSignal): Promise<Rec | undefined> {
      const row = (await index(signal)).byId.get(id);
      if (row === undefined) return undefined;
      const path = `${dir}/${row.part}.json`;
      const record = (await core.loader.need<Rec[]>(path, signal)).find(r => r.id === id);
      if (record === undefined) throw new PkdexError('bad-data', `${path} lacks ${id}, which ${dir}/index.json puts there`, { path });
      return record;
    },
  };
}
