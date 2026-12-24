import type { Evolution, EvolutionMethod, VersionGroupId } from './records.js';

/** Whether an edge, a forme or a method's game holds in a version group. `unknown` means no source speaks. */
export type EvolutionStatus = 'present' | 'absent' | 'unknown';

/** What presence says about one forme in the group. */
export type FormePresence = 'present' | 'absent' | 'unknown';

export interface EdgeStatusInput {
  /** The group's `mechanics.evolution`. */
  mechanic: 'present' | 'absent' | 'not-in-sources';
  /** Presence of the forme at the earlier end of the edge in the group. */
  from: FormePresence;
  /** Presence of the forme at the later end of the edge in the group. */
  to: FormePresence;
  /** The edge's stored `absentIn`. */
  absentIn: readonly VersionGroupId[];
  /** The group the status is for. */
  group: VersionGroupId;
}

/**
 * Edge status in one version group, decided in order:
 * 1. The group's `evolution` mechanic. `not-in-sources` makes every edge `unknown`, `absent` makes it `absent`.
 * 2. Forme presence. An absent end makes the edge `absent`, else an unknown end makes it `unknown`.
 * 3. A source that drops the edge (`absentIn`) makes it `absent`.
 * Anything left is `present`.
 */
export function evolutionStatus({ mechanic, from, to, absentIn, group }: EdgeStatusInput): EvolutionStatus {
  if (mechanic === 'not-in-sources') return 'unknown';
  if (mechanic === 'absent') return 'absent';
  if (from === 'absent' || to === 'absent') return 'absent';
  if (from === 'unknown' || to === 'unknown') return 'unknown';
  if (absentIn.includes(group)) return 'absent';
  return 'present';
}

/** One method of an edge in one group. `recorded` is true when PokeAPI recorded the method there. False means no source speaks, never that the method fails. */
export interface EvolutionMethodView {
  method: EvolutionMethod;
  recorded: boolean;
}

/** An edge read in one version group. */
export interface EvolutionAt {
  status: EvolutionStatus;
  methods: EvolutionMethodView[];
}

/** The edge in one group: its status and every method, each marked `recorded` or not. */
export function evolutionAt(edge: Evolution, input: Omit<EdgeStatusInput, 'absentIn'>): EvolutionAt {
  return {
    status: evolutionStatus({ ...input, absentIn: edge.absentIn }),
    methods: edge.methods.map(method => ({ method, recorded: method.recordedIn.includes(input.group) })),
  };
}

/** A presence roster as `presence/<group>.json` holds one kind of entity. */
export interface PresenceRoster {
  present?: readonly string[];
  unknown?: readonly string[];
}

/** One kind's roster as the build writes it, with `present` always there. */
export interface Roster extends PresenceRoster {
  present: readonly string[];
  unobtainable?: readonly string[];
}

/** One version group's rosters. A kind with no key is `not-in-sources`. */
export type GroupRoster = Readonly<Partial<Record<'formes' | 'moves' | 'abilities' | 'items', Roster>>>;

/** An ID in neither list is absent. A group with no roster for the kind says nothing, so the ID is `unknown`. */
export function presenceIn(roster: PresenceRoster | undefined, id: string): FormePresence {
  if (!roster) return 'unknown';
  if (roster.present?.includes(id)) return 'present';
  return roster.unknown?.includes(id) ? 'unknown' : 'absent';
}
