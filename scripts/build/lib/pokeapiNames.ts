import { checkCrosswalk, resolveRow, type Crosswalk, type Resource } from '../../ids/crosswalk.ts';
import type { RawNamedRow } from '../../pipeline/rawTypes';

/**
 * Resolves every PokeAPI row of one closed resource and returns pkdex ID → the one PokeAPI name it matched.
 * Throws when the crosswalk is inconsistent with the rows (spec 5.5 checks). A split gives its name to every target.
 */
export function pokeapiNames(
  resource: Extract<Resource, 'move' | 'ability'>,
  rows: readonly RawNamedRow[],
  known: ReadonlySet<string>,
  crosswalk: Crosswalk,
): Map<string, string> {
  const errors = checkCrosswalk(crosswalk, { rows: { [resource]: rows }, known: { [resource]: known }, targets: { [resource]: known } });
  if (errors.length > 0) throw new Error(errors.join('\n'));
  const names = new Map<string, string>();
  for (const row of rows) {
    const r = resolveRow(crosswalk, resource, row, known);
    if (r.kind === 'id' && r.primary) names.set(r.id, row.name);
    else if (r.kind === 'split') for (const id of r.ids) names.set(id, row.name);
  }
  return names;
}
