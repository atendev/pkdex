import type { GroupRoster, Roster } from '../../src/evolutionStatus.ts';
import type { Missing } from '../../src/missing.ts';

export type { GroupRoster, Roster };

export interface GateGroup { generation: number }

/** `presence/<group>.json`, by version group. */
export type Rosters = Readonly<Record<string, GroupRoster>>;

/**
 * Whether an entity may carry an overlay in a group: introduced by then, and present or unknown in the group's roster.
 * A group with no roster of the kind is `not-in-sources` and keeps the overlay.
 */
export function hasOverlayPlace(
  entity: { id: string; introducedIn?: number | Missing },
  generation: number,
  roster: Roster | undefined,
): boolean {
  if (typeof entity.introducedIn === 'number' && entity.introducedIn > generation) return false;
  return roster === undefined || roster.present.includes(entity.id) || (roster.unknown?.includes(entity.id) ?? false);
}

/** A species is placed when it was introduced by then and, in a group with a forme roster, any of its formes has a place. */
export function hasSpeciesPlace(
  species: { id: string; introducedIn?: number | Missing },
  formes: readonly { id: string; introducedIn?: number | Missing }[],
  generation: number,
  roster: Roster | undefined,
): boolean {
  return hasOverlayPlace(species, generation, undefined)
    && (roster === undefined || formes.some(forme => hasOverlayPlace(forme, generation, roster)));
}

export const sortedFlags = (flags: object): string[] => Object.keys(flags).sort();
