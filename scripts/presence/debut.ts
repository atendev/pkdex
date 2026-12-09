import { RELEASE_ORDER } from '../history/groups';
import type { ZaMod } from '../history/zaMod';
import type { Resolution } from '../ids/crosswalk.ts';
import type { RawPokemonForm } from '../pipeline/rawTypes.ts';
import { hasOwnPresenceSource } from './sources';

export type FormDebutRow = Pick<RawPokemonForm, 'name' | 'versiongroup'>;

const formesOf = (r: Resolution | undefined): readonly string[] =>
  r?.kind === 'id' ? [r.id] : r?.kind === 'appearance' ? [r.forme] : r?.kind === 'split' ? r.ids : [];

/** Each forme's debut group: the earliest, in release order, of the form rows that resolve to it, to its appearances or to a split naming it. */
export function formeDebuts(rows: readonly FormDebutRow[], resolutions: Readonly<Record<string, Resolution>>): Map<string, string> {
  const out = new Map<string, string>();
  for (const row of rows) {
    const group = row.versiongroup?.name;
    if (group === undefined || !RELEASE_ORDER.includes(group)) continue;
    for (const forme of formesOf(resolutions[row.name])) {
      const known = out.get(forme);
      if (known === undefined || RELEASE_ORDER.indexOf(group) < RELEASE_ORDER.indexOf(known)) out.set(forme, group);
    }
  }
  return out;
}

export interface LaterDebutInput {
  debuts: ReadonlyMap<string, string>;
  versionGroups: Readonly<Record<string, { generation: number }>>;
  dlcBase: Readonly<Record<string, string>>;
  za: ZaMod;
}

/**
 * Whether the group takes generation presence for formes and the forme debuts later in the same generation (spec 6, "Debut-group
 * absence"). A DLC debut counts as its base game's group.
 */
export function createLaterDebut({ debuts, versionGroups, dlcBase, za }: LaterDebutInput): (group: { id: string; generation: number }, forme: string) => boolean {
  return (group, forme) => {
    const debut = debuts.get(forme);
    if (debut === undefined || dlcBase[group.id] || hasOwnPresenceSource(group.id, 'formes', za)) return false;
    const base = dlcBase[debut] ?? debut;
    const here = RELEASE_ORDER.indexOf(group.id);
    return here >= 0 && versionGroups[base]?.generation === group.generation && RELEASE_ORDER.indexOf(base) > here;
  };
}
