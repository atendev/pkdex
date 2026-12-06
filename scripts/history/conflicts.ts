import { isDeepStrictEqual } from 'node:util';
import { loadExceptions, type ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';
import { PATCH_STATE_MODS, REFERENCE_GROUPS } from './groups';

export const HISTORY_CONFLICTS = 'history-conflicts';

export const CONFLICT_KINDS = ['ability', 'evolution', 'forme', 'item', 'move', 'species', 'type'] as const;
export type ConflictKind = (typeof CONFLICT_KINDS)[number];

export interface ConflictKey {
  kind: ConflictKind;
  /** For `evolution`, `<fromForme>><toForme>`. */
  id: string;
  /** May name a nested place, `field.key`. Presence uses `presence`. */
  fieldPath: string;
  versionGroup: string;
}

const ID = '[a-z0-9]+(?:-[a-z0-9]+)*';
const PLAIN_ID = new RegExp(`^${ID}$`);
const EDGE_ID = new RegExp(`^${ID}>${ID}$`);
const FIELD_PATH = /^[a-zA-Z]+(\.[a-zA-Z0-9]+)*$/;
const EDGE_PATH = new RegExp(`^(absentIn|ref\\.[a-zA-Z]+\\.${ID})$`);

export const formatConflictKey = (key: ConflictKey): string => `${key.kind}:${key.id}:${key.fieldPath}:${key.versionGroup}`;

/** Parses `<kind>:<id>:<fieldPath>:<vg>`. Returns the reason as a string when the key is malformed. */
export function parseConflictKey(text: string, versionGroups: ReadonlySet<string>): ConflictKey | string {
  const parts = text.split(':');
  if (parts.length !== 4) return 'expected <kind>:<id>:<fieldPath>:<vg>';
  const [kind, id, fieldPath, versionGroup] = parts as [string, string, string, string];
  if (!(CONFLICT_KINDS as readonly string[]).includes(kind)) return `unknown kind "${kind}"`;
  const edge = kind === 'evolution';
  if (!(edge ? EDGE_ID : PLAIN_ID).test(id)) return `bad id "${id}"`;
  if (!(edge ? EDGE_PATH : FIELD_PATH).test(fieldPath)) return `bad field path "${fieldPath}"`;
  if (!versionGroups.has(versionGroup)) return `unknown version group "${versionGroup}"`;
  return { kind: kind as ConflictKind, id, fieldPath, versionGroup };
}

const error = (check: string, message: string): Finding => ({ severity: 'error', check, message });

const PREFIX = /^PokeAPI wins with \S[^;]*; @pkmn gives \S[^.]*\./;
const CITATION = /\b(pret\/[a-z0-9-]+|PKHeX) [0-9a-f]{7,40}\b/;

/**
 * Checks every entry's key form, and that no reason cites a patch-state mod.
 * An entry with `winner: "pokeapi"` must open `PokeAPI wins with <value>; @pkmn gives <value>.` and cite `pret/<repo> <sha>` or `PKHeX <sha>`.
 * The build never fetches the check, so review enforces what the citation says.
 */
export function checkConflictEntries(set: ExceptionSet, versionGroups: ReadonlySet<string>): Finding[] {
  const findings = set.errors.map(message => error('history:conflict-file', message));
  for (const { key, reason, winner } of set.entries()) {
    if (winner === 'pokeapi') {
      if (!PREFIX.test(reason)) findings.push(error('history:conflict-prefix', `"${key}": a PokeAPI winner's reason must start "PokeAPI wins with <value>; @pkmn gives <value>."`));
      if (!CITATION.test(reason)) findings.push(error('history:conflict-citation', `"${key}": a PokeAPI winner's reason must cite "pret/<repo> <sha>" or "PKHeX <sha>"`));
    } else if (reason.startsWith('PokeAPI wins')) {
      findings.push(error('history:conflict-prefix', `"${key}": the reason names PokeAPI the winner but the entry has no winner field`));
    }
    const parsed = parseConflictKey(key, versionGroups);
    if (typeof parsed === 'string') findings.push(error('history:conflict-key', `"${key}": ${parsed}`));
    for (const mod of PATCH_STATE_MODS) {
      if (reason.includes(mod)) findings.push(error('history:patch-state', `"${key}": the reason cites the patch-state mod ${mod}`));
    }
  }
  return findings;
}

/** One value two sources give for the same place. `a` and `b` name the sources. */
export interface Comparison extends ConflictKey {
  a: { source: string; value: unknown };
  b: { source: string; value: unknown };
}

/** Every disagreement is an error unless an entry excuses it, and an entry that excuses nothing is an error too. */
export function checkConflicts(comparisons: readonly Comparison[], set: ExceptionSet): Finding[] {
  const findings: Finding[] = [];
  for (const comparison of comparisons) {
    const { a, b } = comparison;
    if (isDeepStrictEqual(a.value, b.value)) continue;
    const key = formatConflictKey(comparison);
    if (set.allows(key)) continue;
    findings.push(error('history:conflict', `${key}: ${a.source} has ${JSON.stringify(a.value)}, ${b.source} has ${JSON.stringify(b.value)}`));
  }
  for (const entry of set.stale()) findings.push(error('history:conflict-stale', `"${entry.key}": the entry excuses no conflict`));
  return findings;
}

export const loadHistoryConflicts = (dir?: string) => loadExceptions(HISTORY_CONFLICTS, dir);

/**
 * The entity and field places where PokeAPI is the winner, as `<kind>:<id>:<fieldPath>:<generation>`.
 * The override covers the whole generation of the keyed group. An entry whose key does not parse or names an unknown group is left out,
 * and `checkConflictEntries` reports it.
 */
export function pokeapiOverrides(set: ExceptionSet, groups: ReadonlyMap<string, { generation: number }>): Set<string> {
  const places = new Set<string>();
  const known = new Set(groups.keys());
  for (const { key, winner } of set.entries()) {
    if (winner !== 'pokeapi') continue;
    const parsed = parseConflictKey(key, known);
    if (typeof parsed === 'string') continue;
    places.add(overrideKey(parsed.kind, parsed.id, parsed.fieldPath, groups.get(parsed.versionGroup)!.generation));
  }
  return places;
}

export const overrideKey = (kind: ConflictKind, id: string, fieldPath: string, generation: number): string => `${kind}:${id}:${fieldPath}:${generation}`;

/** A PokeAPI winner must be keyed at its generation's reference group, the one place the comparison that keeps it live runs. */
export function checkOverrideKeys(set: ExceptionSet, groups: ReadonlyMap<string, { generation: number }>): Finding[] {
  const findings: Finding[] = [];
  for (const { key, winner } of set.entries()) {
    if (winner !== 'pokeapi') continue;
    const parsed = parseConflictKey(key, new Set(groups.keys()));
    if (typeof parsed === 'string') continue;
    if (REFERENCE_GROUPS[groups.get(parsed.versionGroup)!.generation] !== parsed.versionGroup) {
      findings.push(error('history:conflict-reference', `"${key}": a PokeAPI winner must be keyed at its generation's reference group`));
    }
  }
  return findings;
}
