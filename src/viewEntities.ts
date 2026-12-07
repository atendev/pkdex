import type { Core } from './core.js';
import type { CallOptions, Dex } from './dex.js';
import { rewriteFilter, speciesFile, SPECS } from './entities.js';
import { badArgument } from './errors.js';
import { presenceIn, type PresenceRoster } from './evolutionStatus.js';
import { matchesFilter, validateFilter } from './filters.js';
import { deepFreeze } from './loader.js';
import { applyOverlay, type History } from './overlay.js';
import type { VersionGroup } from './records.js';

export type ViewBase = Pick<Dex, 'species' | 'formes' | 'moves' | 'items' | 'abilities' | 'types' | 'natures'>;

type Roster = PresenceRoster & { unobtainable?: readonly string[] };
type Rosters = Partial<Record<'formes' | 'moves' | 'abilities' | 'items', Roster>>;
type Standing = { presence: 'present' | 'unknown' | 'absent' | 'future'; unobtainable?: true };
type Rec = { id: string; name: unknown; introducedIn?: unknown; lastGeneration?: number; history?: History };
type Row = { id: string; introducedIn?: unknown; species?: string; formes?: readonly string[]; type?: unknown };
type Standings = (rows: readonly Row[], signal?: AbortSignal) => Promise<Standing[]>;
type Get = (id: string, options?: CallOptions) => Promise<unknown>;

const READS_AT_ONCE = 32;
const hasValues = ({ presence }: Standing) => presence === 'present' || presence === 'unknown';

/** Present when any member is, else unknown when any is. Unobtainable when every present member is. */
function anyOf(members: readonly Standing[]): Standing {
  const present = members.filter(m => m.presence === 'present');
  if (present.length === 0) return { presence: members.some(m => m.presence === 'unknown') ? 'unknown' : 'absent' };
  return present.every(m => m.unobtainable) ? { presence: 'present', unobtainable: true } : { presence: 'present' };
}

export function buildViewEntities(core: Core, base: ViewBase, group: VersionGroup) {
  const rosters = (signal?: AbortSignal) => core.loader.need<Rosters>(`presence/${group.id}.json`, signal);
  const isFuture = (introducedIn: unknown) => typeof introducedIn === 'number' && introducedIn > group.generation;

  const standing = (roster: Roster | undefined, id: string, introducedIn?: unknown): Standing => {
    if (isFuture(introducedIn)) return { presence: 'future' };
    const presence = presenceIn(roster, id);
    return presence === 'present' && roster?.unobtainable?.includes(id) ? { presence, unobtainable: true } : { presence };
  };
  const speciesStanding = (roster: Roster | undefined, formes: readonly string[], introducedIn: unknown): Standing =>
    isFuture(introducedIn) ? { presence: 'future' } : anyOf(formes.map(id => standing(roster, id)));

  const typeStanding = async (type: Rec, signal?: AbortSignal): Promise<Standing> => {
    if (isFuture(type.introducedIn)) return { presence: 'future' };
    if (type.id === 'shadow') {
      const [{ rows }, { moves }] = await Promise.all([core.index<Row & { id: string }>('moves', signal), rosters(signal)]);
      return { presence: anyOf(rows.filter(r => r.type === 'shadow').map(r => standing(moves, r.id))).presence };
    }
    return { presence: type.lastGeneration !== undefined && group.generation > type.lastGeneration ? 'absent' : 'present' };
  };

  const asOf = (record: Rec, found: Standing) =>
    deepFreeze(hasValues(found) ? { ...applyOverlay(record, group.id), ...found } : { id: record.id, name: record.name, presence: found.presence });

  const get = (raw: unknown, find: (record: Rec, signal?: AbortSignal) => Promise<Standing>) => async (id: string, options?: CallOptions) => {
    const record = (await (raw as Get)(id, options)) as Rec | undefined;
    return record === undefined ? undefined : asOf(record, await find(record, options?.signal));
  };

  /** Formes and moves rows carry no `introducedIn`, so an unknown one needs its record to tell whether it is still to come. */
  const dropFuture = async (rows: readonly Row[], found: Standing[], introducedIn: (row: Row) => Promise<unknown>) => {
    const unknown = rows.flatMap((_, i) => (found[i]!.presence === 'unknown' ? [i] : []));
    for (let start = 0; start < unknown.length; start += READS_AT_ONCE) {
      await Promise.all(unknown.slice(start, start + READS_AT_ONCE).map(async i => {
        if (isFuture(await introducedIn(rows[i]!))) found[i] = { presence: 'future' };
      }));
    }
    return found;
  };

  const standings: Record<'species' | 'formes' | 'moves' | 'abilities' | 'items', Standings> = {
    async species(rows, signal) {
      const { formes } = await rosters(signal);
      return rows.map(r => speciesStanding(formes, r.formes!, r.introducedIn));
    },
    async formes(rows, signal) {
      const [{ formes }, species] = await Promise.all([rosters(signal), core.index<Row & { id: string }>('species', signal)]);
      return dropFuture(rows, rows.map(r => standing(formes, r.id)), async row => {
        const first = species.byId.get(row.species!)?.introducedIn;
        if (isFuture(first)) return first;
        return (await speciesFile(core, row.species!, signal)).formes.find(f => f.id === row.id)?.introducedIn;
      });
    },
    async moves(rows, signal) {
      const { moves } = await rosters(signal);
      return dropFuture(rows, rows.map(r => standing(moves, r.id)), async row => (await core.loader.need<Rec>(`moves/${row.id}.json`, signal)).introducedIn);
    },
    async abilities(rows, signal) {
      const { abilities } = await rosters(signal);
      return rows.map(r => standing(abilities, r.id, r.introducedIn));
    },
    async items(rows, signal) {
      const { items } = await rosters(signal);
      return rows.map(r => standing(items, r.id, r.introducedIn));
    },
  };

  const list = (ns: keyof typeof standings) => {
    const spec = SPECS[ns];
    const fields = new Set<string>([...spec.fields.filter(f => f !== 'availability'), 'presence', 'unobtainable']);
    return async (filter?: Record<string, unknown>, options?: CallOptions) => {
      if (filter?.availability !== undefined) throw badArgument(`${ns}.list: a view has no "availability" filter. Filter on presence or unobtainable.`);
      validateFilter(filter, fields);
      const signal = options?.signal;
      const [effective, { rows }, groupIndex] = await Promise.all([
        rewriteFilter(core, spec, filter, signal),
        core.index<Row & { id: string }>(spec.dir, signal),
        core.loader.need<Record<string, Record<string, object> | undefined>>(`indexes/version-groups/${group.id}.json`, signal),
      ]);
      const found = await standings[ns](rows, signal);
      const changed = groupIndex[ns] ?? {};
      return rows.flatMap((row, i) => {
        if (!hasValues(found[i]!)) return [];
        const asRow = { ...row, ...(Object.hasOwn(changed, row.id) ? changed[row.id] : undefined), ...found[i] };
        return effective === undefined || matchesFilter(asRow, effective) ? [deepFreeze(asRow)] : [];
      });
    };
  };

  const closed = (set: Dex['types'] | Dex['natures'], find: (record: Rec, signal?: AbortSignal) => Promise<Standing>) => ({
    get: get(set.get, find),
    async list(options?: CallOptions) {
      const records = (await set.list(options)) as unknown as readonly Rec[];
      const found = await Promise.all(records.map(r => find(r, options?.signal)));
      return records.flatMap((r, i) => (hasValues(found[i]!) ? [asOf(r, found[i]!)] : []));
    },
  });

  const byRoster = (kind: keyof Rosters) => async (record: Rec, signal?: AbortSignal) => standing((await rosters(signal))[kind], record.id, record.introducedIn);

  return {
    species: {
      get: get(base.species.get, async (record, signal) => speciesStanding((await rosters(signal)).formes, (record as Rec & { formes: string[] }).formes, record.introducedIn)),
      list: list('species'),
    },
    formes: { get: get(base.formes.get, byRoster('formes')), list: list('formes') },
    moves: { get: get(base.moves.get, byRoster('moves')), list: list('moves') },
    items: { get: get(base.items.get, byRoster('items')), list: list('items') },
    abilities: { get: get(base.abilities.get, byRoster('abilities')), list: list('abilities') },
    types: closed(base.types, typeStanding),
    natures: closed(base.natures, typeStanding),
  };
}
