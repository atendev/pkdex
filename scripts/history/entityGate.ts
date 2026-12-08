import type { Missing } from '../../src/missing.ts';

export interface GateGroup { generation: number }

export interface Roster { present: readonly string[]; unknown?: readonly string[] }

export type Rosters = Readonly<Record<string, Readonly<Partial<Record<'formes' | 'moves' | 'abilities' | 'items' | 'types', Roster>>>>>;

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

export const sortedFlags = (flags: object): string[] => Object.keys(flags).sort();
