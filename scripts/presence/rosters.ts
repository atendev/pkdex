import { PRESENCE_KINDS, type PresenceCoverage } from '../schema/world.ts';

export type PresenceKind = (typeof PRESENCE_KINDS)[number];

/** What one source says about one entity in one group. `unlisted` means the source does not cover it. */
export type Verdict = 'present' | 'unobtainable' | 'absent' | 'unlisted';

export interface KindRoster {
  /** Includes the unobtainable IDs. */
  present: string[];
  unobtainable?: string[];
  unknown?: string[];
}

/** `presence/{vg}.json` (spec 10.2). A `not-in-sources` kind has no key. */
export type Roster = Partial<Record<PresenceKind, KindRoster>>;

export interface PresenceEntity {
  id: string;
  /** The `@pkmn` id the oracles key on. */
  showdown?: string;
  introducedIn?: number;
  /** A move's type. Shadow moves are the scope of Colosseum and XD. */
  type?: string;
  /** PokeAPI `itemgameindex` generations, which decide an item no `@pkmn` source lists. */
  gameGenerations?: readonly number[];
}

export interface PresenceGroup {
  id: string;
  generation: number;
}

/** What an override makes its cell read. */
export const PRESENCE_STATES = ['unknown', 'present', 'absent'] as const;
export type PresenceState = (typeof PRESENCE_STATES)[number];

/** Exception entries of `exceptions/presence-unknown.json`, keyed `<forme|move|ability|item>:<id>:<vg>:<unknown|present|absent>`. */
export type PresenceExceptions = ReadonlyMap<string, PresenceState>;

export const EXCEPTION_KIND: Readonly<Record<PresenceKind, string>> = { formes: 'forme', moves: 'move', abilities: 'ability', items: 'item' };

export const exceptionKey = (kind: PresenceKind, id: string, group: string, state: PresenceState): string => `${EXCEPTION_KIND[kind]}:${id}:${group}:${state}`;

export interface PresenceOverride {
  kind: PresenceKind;
  id: string;
  group: string;
  state: PresenceState;
}

/** The parts of a presence-unknown key. Malformed keys return a reason. */
export function parsePresenceKey(key: string, groups: ReadonlySet<string>): PresenceOverride | string {
  const parts = key.split(':');
  if (parts.length !== 4) return 'expected <kind>:<id>:<vg>:<unknown|present|absent>';
  const [kindName, id, group, state] = parts as [string, string, string, string];
  const kind = PRESENCE_KINDS.find(k => EXCEPTION_KIND[k] === kindName);
  if (!kind) return `unknown kind "${kindName}"`;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) return `bad id "${id}"`;
  if (!groups.has(group)) return `unknown version group "${group}"`;
  if (!(PRESENCE_STATES as readonly string[]).includes(state)) return `bad state "${state}"`;
  return { kind, id, group, state: state as PresenceState };
}

/** The overrides that cite a source for their cell, so `present` and `absent` ones. Malformed keys are left out. */
export function citedOverrides(keys: readonly string[], groups: ReadonlySet<string>): PresenceOverride[] {
  return keys.flatMap(key => {
    const parsed = parsePresenceKey(key, groups);
    return typeof parsed !== 'string' && parsed.state !== 'unknown' ? [parsed] : [];
  });
}

const byCodePoint = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

export interface RosterInput {
  groups: readonly PresenceGroup[];
  /** Each group's coverage states. */
  coverage: Readonly<Record<string, PresenceCoverage>>;
  entities: Readonly<Record<PresenceKind, readonly PresenceEntity[]>>;
  /** A DLC group's id to its base game's id. The roster is the base game's, byte for byte. */
  dlcBase: Readonly<Record<string, string>>;
  verdict: (group: PresenceGroup, kind: PresenceKind, entity: PresenceEntity) => Verdict;
  /**
   * In a partial kind, whether the source's scope covers the entity. Outside it the entity reads unknown.
   * `roster` is the group's roster so far: the kinds before this one are built, so a scope can follow the forme roster.
   */
  inScope: (group: PresenceGroup, kind: PresenceKind, entity: PresenceEntity, roster: Roster) => boolean;
  exceptions: PresenceExceptions;
}

/** Builds one group's roster. An entity a source does not list, or lists absent, is absent. */
function buildGroup(input: RosterInput, group: PresenceGroup): Roster {
  const coverage = input.coverage[group.id];
  if (!coverage) throw new Error(`version group ${group.id} has no presence coverage`);
  const roster: Roster = {};
  for (const kind of PRESENCE_KINDS) {
    const state = coverage[kind];
    if (state === 'not-in-sources') continue;
    const present: string[] = [];
    const unobtainable: string[] = [];
    const unknown: string[] = [];
    for (const entity of input.entities[kind]) {
      const override = PRESENCE_STATES.find(s => input.exceptions.has(exceptionKey(kind, entity.id, group.id, s)));
      if (override === 'unknown') { unknown.push(entity.id); continue; }
      if (override === 'present') { present.push(entity.id); continue; }
      if (override === 'absent') continue;
      if (state === 'partial' && !input.inScope(group, kind, entity, roster)) { unknown.push(entity.id); continue; }
      const verdict = input.verdict(group, kind, entity);
      if (verdict === 'present' || verdict === 'unobtainable') present.push(entity.id);
      if (verdict === 'unobtainable') unobtainable.push(entity.id);
    }
    const out: KindRoster = { present: present.sort(byCodePoint) };
    if (unobtainable.length) out.unobtainable = unobtainable.sort(byCodePoint);
    if (unknown.length) out.unknown = unknown.sort(byCodePoint);
    roster[kind] = out;
  }
  return roster;
}

/** Every group's roster. A DLC group copies its base game's, so the two are equal by construction. */
export function buildRosters(input: RosterInput): Record<string, Roster> {
  const out: Record<string, Roster> = {};
  for (const group of input.groups) if (!input.dlcBase[group.id]) out[group.id] = buildGroup(input, group);
  for (const group of input.groups) {
    const base = input.dlcBase[group.id];
    if (!base) continue;
    const source = out[base];
    if (!source) throw new Error(`${group.id} takes its roster from ${base}, which is not a built group`);
    out[group.id] = structuredClone(source);
  }
  return Object.fromEntries(input.groups.map(g => [g.id, out[g.id]!]));
}
