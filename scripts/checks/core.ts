import type { Absence, FormResolutionCounts } from '../build/species';
import { checkUniquePokeapiIds } from '../ids/sourceIds.ts';
import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';
import type { Ability, Move, Nature, PokemonType } from '../schema/moves.ts';
import type { Forme, Species } from '../schema/species.ts';

/** The ticket 040 outcome for the `pokemon-form` check. Any other count means the crosswalk or a source moved. */
export const EXPECTED_FORM_RESOLUTION: FormResolutionCounts = {
  default: { exact: 1236, entry: 23, inherited: 84, drop: 0 },
  nonDefault: { exact: 120, entry: 72, inherited: 0, drop: 44 },
};

/** The damage multipliers @pkmn's chart can give (spec 6.4). */
const MULTIPLIERS: ReadonlySet<number> = new Set([0, 0.5, 1, 2]);
const NEUTRAL_NATURES = 5;

export interface CoreCheckInput {
  species: Record<string, Species>;
  formes: Record<string, Forme>;
  types?: Record<string, PokemonType>;
  natures?: Record<string, Nature>;
  moves?: Record<string, Move>;
  abilities?: Record<string, Ability>;
  absences: readonly Absence[];
  notes: readonly string[];
  formResolution: FormResolutionCounts;
  /** The sets `build.ts` loaded, so a use here keeps an entry from being reported stale. */
  exceptions: readonly ExceptionSet[];
}

const setOf = (exceptions: readonly ExceptionSet[], check: string) => exceptions.find(s => s.check === check);

/**
 * Domain checks for species, formes, types and natures (spec 12.3 checks 2 and 3, 12.4).
 * Every `error` blocks the write, and a `report` finding goes into the build report only.
 */
export function checkCore(input: CoreCheckInput): Finding[] {
  const out: Finding[] = [];
  const error = (check: string, message: string) => out.push({ severity: 'error', check, message });
  const report = (check: string, message: string) => out.push({ severity: 'report', check, message });
  const { species, formes } = input;

  const absent = setOf(input.exceptions, 'absent-fields');
  for (const a of input.absences) {
    if (a.field === 'weight' && formes[a.id]?.kind === 'gmax') continue;
    if (!absent?.allows(`${a.entity}:${a.id}:${a.field}`)) error('absent-fields', `${a.entity} ${a.id}: ${a.field} is absent with no exceptions entry (spec 6.1)`);
  }

  for (const bucket of ['default', 'nonDefault'] as const) {
    for (const [key, expected] of Object.entries(EXPECTED_FORM_RESOLUTION[bucket])) {
      const actual = input.formResolution[bucket][key as keyof FormResolutionCounts['default']];
      if (actual !== expected) error('pokemon-form', `${bucket} pokemon-form rows resolved by ${key}: ${actual}, expected ${expected} (ticket 040)`);
    }
  }

  const owner = new Map<string, string>();
  const numbers = new Map<number, string>();
  for (const [id, s] of Object.entries(species)) {
    if (s.id !== id) error('species', `species key ${id} holds record ${s.id}`);
    const previous = numbers.get(s.num);
    if (previous) error('species', `species ${previous} and ${id} share num ${s.num}`);
    numbers.set(s.num, id);
    if (!s.formes.includes(id)) error('species', `species ${id}: its default forme ${id} is not listed (spec 4.2)`);
    if (new Set(s.formes).size !== s.formes.length) error('species', `species ${id}: a forme is listed twice`);
    for (const f of s.formes) {
      if (!formes[f]) error('species', `species ${id}: forme ${f} does not exist`);
      else if (owner.has(f)) error('species', `forme ${f} is listed by ${owner.get(f)} and ${id}`);
      owner.set(f, id);
    }
  }

  const fixedGender = setOf(input.exceptions, 'forme-fixed-gender');
  const typeIds = input.types ? new Set(Object.keys(input.types)) : undefined;
  for (const [id, f] of Object.entries(formes)) {
    if (f.id !== id) error('formes', `forme key ${id} holds record ${f.id}`);
    if (owner.get(id) !== f.species) error('formes', `forme ${id}: species ${f.species} does not list it`);
    if (typeIds) for (const t of f.types) if (!typeIds.has(t)) error('formes', `forme ${id}: type ${t} is not a type`);
    const ratio = species[f.species]?.genderRatio;
    if (f.fixedGender && ratio !== undefined) {
      const forbidden = ratio === 'genderless' || (f.fixedGender === 'F' ? ratio.female === 0 : ratio.female === 8);
      if (forbidden && !fixedGender?.allows(id)) error('forme-fixed-gender', `forme ${id}: fixedGender ${f.fixedGender} contradicts the species gender ratio and has no exceptions entry (spec 4.5)`);
    }
  }
  for (const message of checkUniquePokeapiIds('forme', Object.values(formes))) error('formes', message);

  if (input.types) {
    const types = Object.values(input.types).filter(t => t.id !== 'shadow');
    const attackers = types.filter(t => t.id !== 'stellar' && t.id !== 'unknown').map(t => t.id).sort();
    if (types.length !== 20) error('types', `expected 20 types (the ??? type included), built ${types.length}`);
    for (const t of types) {
      const keys = Object.keys(t.damageTaken).sort();
      if (keys.join() !== attackers.join()) error('types', `type ${t.id}: damageTaken must list the ${attackers.length} attacking types`);
      for (const [attacker, m] of Object.entries(t.damageTaken)) if (typeof m !== 'number' || !MULTIPLIERS.has(m)) error('types', `type ${t.id}: multiplier ${m} from ${attacker} is not 0, 0.5, 1 or 2`);
    }
    for (const message of checkUniquePokeapiIds('type', types)) error('types', message);
  }

  if (input.natures) {
    const natures = Object.values(input.natures);
    if (natures.length !== 25) error('natures', `expected 25 natures, built ${natures.length}`);
    const neutral = natures.filter(n => n.increased === undefined && n.decreased === undefined);
    if (neutral.length !== NEUTRAL_NATURES) error('natures', `expected ${NEUTRAL_NATURES} neutral natures, built ${neutral.length}`);
    for (const n of natures) {
      if ((n.increased === undefined) !== (n.decreased === undefined)) error('natures', `nature ${n.id}: increased and decreased appear together`);
      else if (n.increased !== undefined && n.increased === n.decreased) error('natures', `nature ${n.id}: increased and decreased name the same stat`);
      if (n.increased === 'hp' || n.decreased === 'hp') error('natures', `nature ${n.id}: a nature never changes HP`);
    }
    for (const message of checkUniquePokeapiIds('nature', natures)) error('natures', message);
  }

  for (const note of input.notes) report('core-notes', note);
  for (const [kind, check, records] of [['move', 'moves', input.moves], ['ability', 'abilities', input.abilities]] as const) {
    for (const r of Object.values(records ?? {})) {
      const missing = (['effect', 'shortEffect'] as const).filter(field => r[field] === undefined);
      if (missing.length > 0) report(check, `${kind} ${r.id} has no ${missing.join(' or ')} text in the built record`);
    }
  }
  return out;
}
