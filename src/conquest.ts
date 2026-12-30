import type { Core } from './core.js';
import type { ConquestNamespace } from './dex.js';
import { badArgument, PkdexError } from './errors.js';
import { checkKeys } from './options.js';

/** `conquest/`, read only by these calls. Conquest sits outside version groups and history. */
export function buildConquest(core: Core): ConquestNamespace {
  const hint = 'Conquest is outside version groups, so a view has no conquest calls.';
  const renamedTo = async (table: string, id: string | number, signal?: AbortSignal) => {
    const renames = (await core.renames(signal))[table] ?? {};
    return Object.hasOwn(renames, id) ? renames[id] : undefined;
  };
  const file = <T>(path: string, signal?: AbortSignal) => core.shared(signal, `conquest:${path}`, () => core.loader.need<T>(path));

  /** Records by ID in one object. `renamed` names the `renames.json` table whose IDs the set shares. */
  const closed = (ns: string, path: string, key?: string, renamed?: string) => {
    const records = async (signal?: AbortSignal): Promise<Record<string, unknown>> => {
      const value = await file<Record<string, unknown>>(path, signal);
      const held = key === undefined ? value : (value as Record<string, Record<string, unknown>>)[key];
      if (typeof held !== 'object' || held === null) throw new PkdexError('bad-data', `${path} is not an object`, { path });
      return held;
    };
    return {
      async get(id: string | number, options?: { signal?: AbortSignal }) {
        checkKeys(`conquest.${ns}.get`, options, ['signal'], hint);
        if (typeof id !== 'string' && typeof id !== 'number') throw badArgument(`conquest.${ns}: an ID must be a string or number`);
        const held = await records(options?.signal);
        if (Object.hasOwn(held, id)) return held[id];
        if (renamed === undefined) return undefined;
        const to = await renamedTo(renamed, id, options?.signal);
        return to !== undefined && Object.hasOwn(held, to) ? held[to] : undefined;
      },
      async list(options?: { signal?: AbortSignal }) {
        checkKeys(`conquest.${ns}.list`, options, ['signal'], hint);
        return Object.values(await records(options?.signal));
      },
    };
  };

  /** One file per record, listed by the folder's index. */
  const entities = (ns: string, dir: string, renamed?: string) => ({
    async get(id: string, options?: { signal?: AbortSignal }) {
      checkKeys(`conquest.${ns}.get`, options, ['signal'], hint);
      if (typeof id !== 'string') throw badArgument(`conquest.${ns}: an ID must be a string`);
      const { byId } = await core.index(dir, options?.signal);
      const current = byId.has(id) || renamed === undefined ? id : await renamedTo(renamed, id, options?.signal);
      return current !== undefined && byId.has(current) ? core.loader.need(`${dir}/${current}.json`, options?.signal) : undefined;
    },
    async list(options?: { signal?: AbortSignal }) {
      checkKeys(`conquest.${ns}.list`, options, ['signal'], hint);
      return (await core.index(dir, options?.signal)).rows;
    },
  });

  return {
    species: entities('species', 'conquest/species', 'species'),
    warriors: entities('warriors', 'conquest/warriors'),
    moves: closed('moves', 'conquest/moves.json', 'moves', 'moves'),
    effects: closed('effects', 'conquest/moves.json', 'effects'),
    ranges: closed('ranges', 'conquest/moves.json', 'ranges'),
    displacements: closed('displacements', 'conquest/moves.json', 'displacements'),
    abilities: closed('abilities', 'conquest/abilities.json', undefined, 'abilities'),
    skills: closed('skills', 'conquest/skills.json'),
    kingdoms: closed('kingdoms', 'conquest/kingdoms.json'),
    episodes: closed('episodes', 'conquest/episodes.json'),
  } as unknown as ConquestNamespace;
}
