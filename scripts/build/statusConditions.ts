import { isMissing } from '../../src/missing.ts';
import { STATUS_CONDITION_NAMES, STATUS_CONDITIONS, StatusConditionSchema, type StatusConditionId } from '../schema/statusCondition.ts';
import type { PokemonType } from '../schema/moves.ts';
import { typePresentAt } from '../history/typeOverlays.ts';
import type { TypeImmunity } from './lib/typeFacts.ts';
import { STATUS_RULES } from './statusRules.ts';

type StatusCondition = ReturnType<typeof StatusConditionSchema.parse>;

/** The code a status goes by in `PokemonType.immuneTo`, for the statuses a type can be immune to. */
const IMMUNITY_CODE: Partial<Readonly<Record<StatusConditionId, TypeImmunity>>> = {
  burn: 'brn', freeze: 'frz', frostbite: 'frostbite', paralysis: 'par', poison: 'psn', 'bad-poison': 'tox',
};

/**
 * Where a rule's `immuneTypes` and `immuneToMoves` disagree with the types' `immuneTo` of that group. A type in `immuneTypes` must list the status, and a type that
 * lists it must be in `immuneTypes` or, for the narrower rule of Generations 1 and 2, in `immuneToMoves`. A `no-source` side is not compared.
 */
export function immunityProblems(
  statuses: Readonly<Record<string, StatusCondition>>,
  types: Readonly<Record<string, PokemonType & { id: string }>>,
  generationOf: Readonly<Record<string, number>>,
): string[] {
  const problems: string[] = [];
  for (const [id, code] of Object.entries(IMMUNITY_CODE)) {
    for (const rule of statuses[id]!.rules) {
      if (isMissing(rule.immuneTypes)) continue;
      const immune = new Set<string>(rule.immuneTypes ?? []);
      const byMove = new Set((rule.immuneToMoves ?? []).flatMap(m => m.types ?? []));
      for (const group of rule.versionGroups) {
        const generation = generationOf[group]!;
        for (const type of Object.values(types)) {
          if (!typePresentAt(type, generation, group)) continue;
          const held = (type.history?.[group]?.immuneTo ?? type.immuneTo) as TypeImmunity[] | { missing: string } | undefined;
          // `none-in-this-game` states that the type has no immunity there, so it is compared as an empty list.
          if (isMissing(held) && held.missing === 'no-source') continue;
          const lists = Array.isArray(held) && held.includes(code);
          if (immune.has(type.id) && !lists) problems.push(`${id} in ${group}: ${type.id} is in immuneTypes and its immuneTo has no ${code}`);
          if (lists && !immune.has(type.id) && !byMove.has(type.id)) problems.push(`${id} in ${group}: ${type.id} has ${code} in immuneTo and is not in immuneTypes`);
        }
      }
    }
  }
  return problems;
}

/** Builds `status-conditions.json` from the curated rules. Every version group, type and move a rule names must exist, and the immunities must agree with the types. */
export function buildStatusConditions(
  versionGroups: Readonly<Record<string, { generation: number }>>,
  types: Readonly<Record<string, PokemonType & { id: string }>>,
  moves: ReadonlySet<string>,
): Record<string, StatusCondition> {
  const errors: string[] = [];
  const out: Record<string, StatusCondition> = {};
  for (const id of STATUS_CONDITIONS) {
    const { replaces, rules } = STATUS_RULES[id];
    for (const rule of rules) {
      for (const vg of rule.versionGroups) if (!versionGroups[vg]) errors.push(`${id}: unknown version group ${vg}`);
      const thawedBy = isMissing(rule.thawedBy) ? undefined : rule.thawedBy;
      const byMove = rule.immuneToMoves ?? [];
      const namedTypes = [...(Array.isArray(rule.immuneTypes) ? rule.immuneTypes : []), ...(thawedBy?.types ?? []), ...byMove.flatMap(m => m.types ?? [])];
      for (const t of namedTypes) if (!types[t]) errors.push(`${id}: unknown type ${t}`);
      for (const m of [...(thawedBy?.moves ?? []), ...(thawedBy?.exceptMoves ?? []), ...byMove.flatMap(i => i.exceptMoves ?? [])]) if (!moves.has(m)) errors.push(`${id}: unknown move ${m}`);
    }
    out[id] = StatusConditionSchema.parse({ id, name: STATUS_CONDITION_NAMES[id], ...(replaces ? { replaces } : {}), rules });
  }
  if (errors.length === 0) errors.push(...immunityProblems(out, types, Object.fromEntries(Object.entries(versionGroups).map(([id, g]) => [id, g.generation]))));
  if (errors.length > 0) throw new Error(`status conditions:\n${errors.join('\n')}`);
  return out;
}
