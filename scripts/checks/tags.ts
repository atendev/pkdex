import type { Finding } from '../pipeline/report';
import { SPECIES_TAGS, type Species } from '../schema/species.ts';

/** Counts the spec 6.6 table reports against (a different count is a `report`, not an error). */
export const EXPECTED_TAG_COUNTS: Readonly<Partial<Record<(typeof SPECIES_TAGS)[number], number>>> = { 'ultra-beast': 11, starter: 81 };

/** Every `tag` exceptions entry is keyed by the tag value (spec 6.6, 12.4). */
export interface TagExceptions { allows(key: string): boolean }

/**
 * Tag checks on the built species (spec 6.6): an undeclared tag, a declared tag no species carries without an exceptions entry,
 * and the three exclusive pairs are errors.
 */
export function checkTags(species: Readonly<Record<string, Species>>, exceptions?: TagExceptions): Finding[] {
  const out: Finding[] = [];
  const error = (message: string) => out.push({ severity: 'error', check: 'tags', message });
  const declared: ReadonlySet<string> = new Set(SPECIES_TAGS);
  const carried = new Map<string, number>();
  for (const [id, s] of Object.entries(species)) {
    const tags = new Set(s.tags ?? []);
    for (const t of s.tags ?? []) {
      if (!declared.has(t)) error(`species ${id}: tag "${t}" is not declared`);
      carried.set(t, (carried.get(t) ?? 0) + 1);
    }
    if (tags.has('legendary') && tags.has('mythical')) error(`species ${id}: legendary and mythical exclude each other`);
    if (tags.has('baby') && (tags.has('legendary') || tags.has('mythical'))) error(`species ${id}: a baby is neither legendary nor mythical`);
    if (tags.has('ultra-beast') && tags.has('paradox')) error(`species ${id}: ultra-beast and paradox exclude each other`);
  }
  for (const tag of SPECIES_TAGS) {
    if (!carried.has(tag) && !exceptions?.allows(tag)) error(`tag "${tag}" is declared but no species carries it, and the tags exceptions file has no entry for it`);
  }
  for (const [tag, expected] of Object.entries(EXPECTED_TAG_COUNTS)) {
    const actual = carried.get(tag) ?? 0;
    if (actual !== expected) out.push({ severity: 'report', check: 'tags', message: `${tag}: ${actual} species, spec 6.6 counts ${expected}` });
  }
  return out;
}
