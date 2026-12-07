import type { Core } from './core.js';
import type { AppearanceRef, CallOptions, Dex, SourceQuery } from './dex.js';
import { buildHeldBy, rewriteFilter, speciesFile, SPECS } from './entities.js';
import { badArgument } from './errors.js';
import { buildViewEvolution } from './evolution.js';
import { presenceIn, type PresenceRoster } from './evolutionStatus.js';
import { matchesFilter, validateFilter } from './filters.js';
import { deepFreeze } from './loader.js';
import { marker } from './missing.js';
import { applyOverlay, type History } from './overlay.js';
import type { Forme, Game, LocationArea, VersionGroup } from './records.js';

export type ViewBase = Pick<Dex, 'species' | 'formes' | 'moves' | 'items' | 'abilities' | 'types' | 'natures' | 'games' | 'locationAreas' | 'sprites' | 'evolution'>;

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

export function buildViewEntities(core: Core, base: ViewBase, group: VersionGroup, games: readonly string[]) {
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

  type Find = (record: Rec, signal?: AbortSignal) => Promise<Standing>;

  const get = (raw: unknown, find: Find, inGames?: (record: Rec, signal?: AbortSignal) => Promise<object>) => async (id: string, options?: CallOptions) => {
    const record = (await (raw as Get)(id, options)) as Rec | undefined;
    if (record === undefined) return undefined;
    const found = await find(record, options?.signal);
    return asOf(inGames !== undefined && hasValues(found) ? { ...record, ...(await inGames(record, options?.signal)) } : record, found);
  };

  const heldItems = async (record: Rec, signal?: AbortSignal) => {
    const all = (await base.games.list({ signal })) as unknown as readonly Game[];
    const statuses = all.filter(g => games.includes(g.id)).map(g => g.heldItemCoverage.status);
    if (!statuses.includes('present')) return { heldItems: marker(statuses.includes('absent') ? 'did-not-exist' : 'no-source') };
    const held = (record as Rec & Pick<Forme, 'heldItems'>).heldItems;
    return held === undefined ? {} : { heldItems: held.filter(h => games.includes(h.game)) };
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

  const closed = (set: Dex['types'] | Dex['natures'], find: Find) => ({
    get: get(set.get, find),
    async list(options?: CallOptions) {
      const records = (await set.list(options)) as unknown as readonly Rec[];
      const found = await Promise.all(records.map(r => find(r, options?.signal)));
      return records.flatMap((r, i) => (hasValues(found[i]!) ? [asOf(r, found[i]!)] : []));
    },
    async bySource(query: SourceQuery, options?: CallOptions) {
      const ids = await set.bySource(query, options);
      const there = await Promise.all(ids.map(async id => hasValues(await find((await (set.get as Get)(id, options)) as Rec, options?.signal))));
      return ids.filter((_, i) => there[i]);
    },
  });

  const standingsOf = async (ns: keyof typeof standings, ids: readonly string[], signal?: AbortSignal) => {
    const { byId } = await core.index<Row & { id: string }>(SPECS[ns].dir, signal);
    return standings[ns](ids.map(id => byId.get(id)!), signal);
  };

  const bySource = <T>(ns: keyof typeof standings, plain: (query: SourceQuery, options?: CallOptions) => Promise<readonly T[]>, idOf: (match: T) => string) =>
    async (query: SourceQuery, options?: CallOptions) => {
      const matches = await plain(query, options);
      const found = await standingsOf(ns, matches.map(idOf), options?.signal);
      return matches.filter((_, i) => hasValues(found[i]!));
    };

  const byRoster = (kind: keyof Rosters) => async (record: Rec, signal?: AbortSignal) => standing((await rosters(signal))[kind], record.id, record.introducedIn);

  const lookup = (ns: 'species' | 'moves' | 'items' | 'abilities', find: Find) => ({
    get: get(base[ns].get, find),
    list: list(ns),
    bySource: bySource<string>(ns, base[ns].bySource, id => id),
  });

  const appearance = async (formeId: string, appearanceId: string, options?: CallOptions) => {
    const found = (await (base.formes.appearance as (f: string, a: string, o?: CallOptions) => Promise<unknown>)(formeId, appearanceId, options)) as Rec | undefined;
    if (found === undefined) return undefined;
    const forme = (await (base.formes.get as Get)(formeId, options)) as Rec;
    return asOf(found, await byRoster('formes')(forme, options?.signal));
  };

  const hasSprites = async (subject: unknown, signal?: AbortSignal) => {
    const ref = (typeof subject === 'string' ? { forme: subject } : subject) as { item?: string; forme?: string };
    const [ns, id] = ref.item !== undefined ? (['items', ref.item] as const) : (['formes', ref.forme!] as const);
    const current = await core.resolveId(ns, ns, id, signal);
    return current === undefined || hasValues((await standingsOf(ns, [current], signal))[0]!);
  };

  type Sprite = (subject: unknown, ...rest: unknown[]) => Promise<unknown>;
  const signalOf = (options: unknown) => (options as CallOptions | undefined)?.signal;
  const { url, first, list: allSprites } = base.sprites as unknown as Record<'url' | 'first' | 'list', Sprite>;
  const sprites = {
    async url(subject: unknown, requestOrOptions?: unknown, options?: unknown) {
      const found = await url(subject, requestOrOptions, options);
      const isItem = typeof subject === 'object' && subject !== null && 'item' in subject;
      return found !== undefined && (await hasSprites(subject, signalOf(isItem ? requestOrOptions : options))) ? found : undefined;
    },
    async first(subject: unknown, requests: unknown, options?: unknown) {
      const found = await first(subject, requests, options);
      return found !== undefined && (await hasSprites(subject, signalOf(options))) ? found : undefined;
    },
    async list(subject: unknown, options?: unknown) {
      const found = (await allSprites(subject, options)) as readonly unknown[];
      return found.length > 0 && !(await hasSprites(subject, signalOf(options))) ? deepFreeze([]) : found;
    },
  };

  const locationAreas = {
    ...base.locationAreas,
    async get(id: string, options?: CallOptions) {
      const area = (await (base.locationAreas.get as Get)(id, options)) as LocationArea | undefined;
      return area && deepFreeze({ ...area, encounters: area.encounters.filter(e => games.includes(e.version)) });
    },
  };

  const formeStandings = async (ids: readonly string[], signal?: AbortSignal) =>
    (await standingsOf('formes', ids, signal)).map(({ presence }) => (presence === 'future' ? 'absent' : presence));

  return {
    species: lookup('species', async (record, signal) => speciesStanding((await rosters(signal)).formes, (record as Rec & { formes: string[] }).formes, record.introducedIn)),
    formes: {
      get: get(base.formes.get, byRoster('formes'), heldItems),
      list: list('formes'),
      bySource: bySource<string | AppearanceRef>('formes', base.formes.bySource, match => (typeof match === 'string' ? match : match.forme)),
      species: base.formes.species,
      appearance,
    },
    moves: lookup('moves', byRoster('moves')),
    items: { ...lookup('items', byRoster('items')), heldBy: buildHeldBy(core, games) },
    abilities: lookup('abilities', byRoster('abilities')),
    types: closed(base.types, typeStanding),
    natures: closed(base.natures, typeStanding),
    locationAreas,
    sprites,
    evolution: buildViewEvolution(base.evolution, group, formeStandings),
  };
}
