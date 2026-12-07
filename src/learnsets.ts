import { badArgument } from './errors.js';
import type { Core } from './core.js';
import type { Dex, LearnersOptions, LearnsetOptions } from './dex.js';
import { findForme } from './entities.js';
import { edgesInto } from './evolution.js';
import { deepFreeze } from './loader.js';
import type { EventLearnRecord, LearnRecord, Learnset, MoveLearners } from './records.js';

/** Version groups tried first when a lookup names none. The rest follow newest first. */
const DEFAULT_FIRST = ['scarlet-violet', 'legends-za'] as const;
/** Champions never answers a default lookup. */
const NEVER_DEFAULT = 'champions';
/** The breeding methods `includePrevoEggMoves` carries. A constant beside the closed method enum. */
const BREEDING_METHODS: readonly string[] = ['egg', 'light-ball-egg'];

type Entry = string | [string, number | null, number | null, number?];
interface LearnsetFile {
  versionGroups: Record<string, Record<string, Entry[]>>;
  borrowedFrom?: Record<string, string[]>;
}
interface MoveLearnersFile {
  versionGroups: Record<string, Record<string, string[]>>;
  events: [string, number][];
}

type MethodSpec = LearnsetOptions['method'];
interface MethodFilter { include?: ReadonlySet<string>; exclude?: ReadonlySet<string> }

const asSet = (v: unknown): Set<string> | undefined => {
  const items = Array.isArray(v) ? v : [v];
  if (items.length === 0 || items.some(m => typeof m !== 'string' || m.length === 0)) return undefined;
  return new Set(items as string[]);
};

/** The current ID behind an old or current one, or `undefined`. */
type Resolve = (id: string, signal?: AbortSignal) => Promise<string | undefined>;

/** Validates `method` once per call and maps renamed methods to their current IDs. `event` needs `includeEvents`. Unknown methods are `bad-argument`. */
async function parseMethods(spec: MethodSpec, resolve: Resolve, includeEvents: boolean, allowEvent: boolean, signal?: AbortSignal): Promise<MethodFilter> {
  if (spec === undefined) return {};
  const isNot = typeof spec === 'object' && spec !== null && !Array.isArray(spec);
  if (isNot && (Object.keys(spec).length !== 1 || !('not' in spec))) throw badArgument('method takes a method, a non-empty array or { not }');
  const set = asSet(isNot ? (spec as { not: unknown }).not : spec);
  if (set === undefined) throw badArgument('method takes a method, a non-empty array or { not }');
  const current = new Set<string>();
  for (const m of set) {
    if (m === 'event') {
      if (!allowEvent || !includeEvents) throw badArgument('method "event" needs includeEvents: true');
      current.add(m);
    } else {
      const id = await resolve(m, signal);
      if (id === undefined) throw badArgument(`unknown learn method "${m}"`);
      current.add(id);
    }
  }
  return isNot ? { exclude: current } : { include: current };
}

const wants = (f: MethodFilter, method: string): boolean => (f.include ? f.include.has(method) : f.exclude ? !f.exclude.has(method) : true);

function checkFlags(options: Record<string, unknown> | undefined, flags: readonly string[]): void {
  for (const flag of flags) if (options?.[flag] !== undefined && typeof options[flag] !== 'boolean') throw badArgument(`${flag} must be a boolean`);
}

export function buildLearnsets(core: Core, resolveGroup: Resolve, resolveMethod: Resolve): Pick<Dex, 'learnsets'> & { learners: Dex['moves']['learners'] } {
  const groupRecords = (signal?: AbortSignal) => core.shared(signal, 'group-records', () => core.loader.need<Record<string, { expansionOf?: string }>>('version-groups.json'));
  const fileOrder = async (signal?: AbortSignal) => Object.keys(await groupRecords(signal));

  /** Version groups in default order: the fixed pair, then the rest newest first. Champions is left out. */
  const defaultOrder = async (signal?: AbortSignal) => {
    const all = await fileOrder(signal);
    const rest = all.filter(g => g !== NEVER_DEFAULT && !(DEFAULT_FIRST as readonly string[]).includes(g)).reverse();
    return [...DEFAULT_FIRST.filter(g => all.includes(g)), ...rest];
  };

  /** An explicit group never falls back, except that a DLC group reads the group it expands. With none given, the first default-order group with data answers. */
  async function pickGroup(requested: string | undefined, has: (g: string) => boolean, signal?: AbortSignal): Promise<string | null> {
    if (requested !== undefined) {
      if (typeof requested !== 'string') throw badArgument('versionGroup must be a string');
      const current = await resolveGroup(requested, signal);
      if (current === undefined) throw badArgument(`unknown version group "${requested}"`);
      return (await groupRecords(signal))[current]?.expansionOf ?? current;
    }
    for (const g of await defaultOrder(signal)) if (has(g)) return g;
    return null;
  }

  const learnsetFile = async (formeId: string, signal?: AbortSignal): Promise<LearnsetFile> =>
    (await core.loader.maybe<LearnsetFile>(`learnsets/${formeId}.json`, signal)) ?? { versionGroups: {} };

  const machines = (signal?: AbortSignal) => core.shared(signal, 'machines', () => core.loader.need<Record<string, Record<string, string>>>('machines.json'));

  const rebuild = (move: string, method: string, entry: Entry, machine: string | undefined): LearnRecord => {
    const record: LearnRecord = { move, method: method as LearnRecord['method'] };
    if (Array.isArray(entry)) {
      if (entry[1] !== null && entry[1] !== undefined) record.level = entry[1];
      if (entry[2] !== null && entry[2] !== undefined) record.order = entry[2];
      if (entry[3] !== undefined) record.enhancementLevel = entry[3];
    }
    if (machine !== undefined) record.machine = machine;
    return record;
  };

  const moveOf = (entry: Entry): string => (Array.isArray(entry) ? entry[0] : entry);

  async function prevoEggRecords(formeId: string, group: string | null, own: readonly LearnRecord[], filter: MethodFilter, signal?: AbortSignal): Promise<LearnRecord[]> {
    if (group === null) return [];
    const have = new Set(own.map(r => `${r.move}\u0000${r.method}`));
    const added = new Map<string, { move: string; method: string; from: string[] }>();
    const seen = new Set<string>([formeId]);
    let level = [formeId];
    while (level.length > 0) {
      const next = new Set<string>();
      for (const id of level) for (const edge of await edgesInto(core, id, signal)) if (!seen.has(edge.from.forme)) next.add(edge.from.forme);
      const ordered = [...next].sort();
      for (const ancestor of ordered) {
        seen.add(ancestor);
        const methods = (await learnsetFile(ancestor, signal)).versionGroups[group] ?? {};
        for (const method of BREEDING_METHODS) {
          for (const entry of methods[method] ?? []) {
            const key = `${moveOf(entry)}\u0000${method}`;
            if (have.has(key)) continue;
            const kept = added.get(key);
            if (kept) { if (!kept.from.includes(ancestor)) kept.from.push(ancestor); } else added.set(key, { move: moveOf(entry), method, from: [ancestor] });
          }
        }
      }
      level = ordered;
    }
    return [...added.values()].filter(a => wants(filter, a.method)).map(a => ({ move: a.move, method: a.method as LearnRecord['method'], fromPrevo: a.from }));
  }

  const learnsets: Dex['learnsets'] = {
    async get(formeId, options) {
      const signal = options?.signal;
      checkFlags(options as Record<string, unknown> | undefined, ['includeEvents', 'includePrevoEggMoves']);
      const found = await findForme(core, formeId, signal);
      const includeEvents = options?.includeEvents === true;
      const filter = await parseMethods(options?.method, resolveMethod, includeEvents, true, signal);
      if (found === undefined) {
        if (options?.versionGroup !== undefined) await pickGroup(options.versionGroup, () => false, signal);
        return undefined;
      }
      const file = await learnsetFile(found.current, signal);
      const group = await pickGroup(options?.versionGroup, g => Object.hasOwn(file.versionGroups, g), signal);
      const methods = group !== null && Object.hasOwn(file.versionGroups, group) ? file.versionGroups[group]! : {};
      const table = group === null ? {} : ((await machines(signal))[group] ?? {});

      const own: LearnRecord[] = [];
      for (const [method, entries] of Object.entries(methods)) {
        for (const entry of entries) own.push(rebuild(moveOf(entry), method, entry, method === 'machine' ? table[moveOf(entry)] : undefined));
      }
      const records: (LearnRecord | EventLearnRecord)[] = own.filter(r => wants(filter, r.method));
      if (options?.includePrevoEggMoves === true) records.push(...(await prevoEggRecords(found.current, group, own, filter, signal)));
      if (includeEvents && wants(filter, 'event')) {
        (found.forme.events ?? []).forEach((event, index) => {
          for (const move of event.moves) records.push({ move, method: 'event', event: { forme: found.current, index }, generation: event.generation });
        });
      }
      const result: Learnset = { forme: found.current, versionGroup: group, records };
      const borrowed = group === null ? undefined : file.borrowedFrom?.[group];
      if (borrowed !== undefined && borrowed.length > 0) result.borrowedFrom = borrowed.slice();
      return deepFreeze(result) as never;
    },
    async versionGroups(formeId, options) {
      const found = await core.resolveId('formes', 'formes', formeId, options?.signal);
      if (found === undefined) return undefined;
      const file = await learnsetFile(found, options?.signal);
      const have = Object.keys(file.versionGroups).filter(g => Object.keys(file.versionGroups[g]!).length > 0);
      const order = await fileOrder(options?.signal);
      return deepFreeze(have.sort((a, b) => order.indexOf(a) - order.indexOf(b))) as never;
    },
  };

  const learners: Dex['moves']['learners'] = async (moveId, options?: LearnersOptions) => {
    const signal = options?.signal;
    checkFlags(options as Record<string, unknown> | undefined, ['includeEvents']);
    const move = await core.resolveId('moves', 'moves', moveId, signal);
    const filter = await parseMethods(options?.method as MethodSpec, resolveMethod, false, false, signal);
    if (move === undefined) {
      if (options?.versionGroup !== undefined) await pickGroup(options.versionGroup, () => false, signal);
      return undefined;
    }
    const file = (await core.loader.maybe<MoveLearnersFile>(`indexes/move-learners/${move}.json`, signal)) ?? { versionGroups: {}, events: [] };
    const group = await pickGroup(options?.versionGroup, g => Object.hasOwn(file.versionGroups, g), signal);
    const byMethod = group !== null && Object.hasOwn(file.versionGroups, group) ? file.versionGroups[group]! : {};
    const formes: Record<string, string[]> = {};
    for (const [method, ids] of Object.entries(byMethod)) if (wants(filter, method)) formes[method] = ids.slice();
    const result: MoveLearners = { versionGroup: group, formes };
    if (options?.includeEvents === true) result.events = file.events.map(([forme, index]) => ({ forme, index }));
    return deepFreeze(result) as never;
  };

  return { learnsets, learners };
}
