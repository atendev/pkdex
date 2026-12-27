import type { Bulbapedia } from '../history/bulbapedia';
import { STATUS_CONDITION_NAMES, STATUS_CONDITIONS, StatusConditionSchema } from '../schema/statusCondition.ts';

type StatusCondition = ReturnType<typeof StatusConditionSchema.parse>;

/**
 * Builds `status-conditions.json` from the Status condition page of Bulbapedia (ticket 122). The page is the only source: no higher tier states these rules, so no value
 * is cross-checked. Every version group and type a rule names must exist, and every status in the closed set must be on the page.
 */
export function buildStatusConditions(bulbapedia: Bulbapedia, versionGroups: ReadonlySet<string>, types: ReadonlySet<string>): Record<string, StatusCondition> {
  const extract = bulbapedia.statusConditions();
  const errors: string[] = [];
  const out: Record<string, StatusCondition> = {};
  for (const id of STATUS_CONDITIONS) {
    const row = extract[id];
    if (!row) { errors.push(`${id}: not on the page`); continue; }
    for (const rule of row.rules) {
      for (const vg of rule.versionGroups) if (!versionGroups.has(vg)) errors.push(`${id}: unknown version group ${vg}`);
      for (const t of rule.immuneTypes ?? []) if (!types.has(t)) errors.push(`${id}: unknown type ${t}`);
    }
    out[id] = StatusConditionSchema.parse({ id, name: STATUS_CONDITION_NAMES[id], replaces: row.replaces, rules: row.rules });
  }
  const extra = Object.keys(extract).filter(k => !(STATUS_CONDITIONS as readonly string[]).includes(k));
  if (extra.length > 0) errors.push(`the page has statuses outside the closed set: ${extra.join(', ')}`);
  if (errors.length > 0) throw new Error(`status conditions:\n${errors.join('\n')}`);
  return out;
}
