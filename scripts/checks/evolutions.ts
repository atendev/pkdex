import { Dex } from '@pkmn/dex';
import { toId } from '../ids/toId.ts';
import type { Condition, EvolutionChain, EvolutionMethod, Forme, Species } from '../schema/index.ts';
import type { Finding } from '../pipeline/report';

/** Exceptions as the checks use them (the `ExceptionSet` interface the pipeline provides). */
export interface Allows { allows(key: string): boolean }

export interface EvolutionCheckInput {
  chains: Readonly<Record<string, EvolutionChain>>;
  species: Readonly<Record<string, Species>>;
  formes: Readonly<Record<string, Forme>>;
  /** Key `<from>><to>`, with `/<appearance>` on an end that names one. */
  currentMethodExceptions?: Allows;
  /** Key `<fromForme>><toForme>`. */
  prevoExceptions?: Allows;
  /** The @pkmn forme-level `prevo` of a forme ID. Defaults to the real Dex. */
  prevoOf?: (formeId: string, forme: Forme) => string | undefined;
}

/** The nine incense babies and the item a parent must hold (spec 8.1). */
export const INCENSE_BABIES: Readonly<Record<string, string>> = {
  azurill: 'sea-incense', wynaut: 'lax-incense', munchlax: 'full-incense', 'mime-jr': 'odd-incense', chingling: 'pure-incense',
  mantyke: 'wave-incense', budew: 'rose-incense', bonsly: 'rock-incense', happiny: 'luck-incense',
};

const MOVE_USED_EVENTS: ReadonlySet<string> = new Set(['use-move', 'agile-style-move', 'strong-style-move']);
const SPIN_KINDS: ReadonlySet<string> = new Set(['spin', 'heldItem', 'timeOfDay']);

const dexPrevo = (_id: string, forme: Forme): string | undefined => {
  const prevo = Dex.species.get(forme.name).prevo;
  return prevo ? toId(Dex.species.get(prevo).name) : undefined;
};

const end = (e: { forme: string; appearance?: string }) => (e.appearance ? `${e.forme}/${e.appearance}` : e.forme);

/** The event-to-conditions matrix (spec 8.3). Returns one message per violation. */
export function checkMethodMatrix(method: EvolutionMethod, where: string): string[] {
  const errors: string[] = [];
  const count = (kind: string) => method.conditions.filter(c => c.kind === kind).length;
  const e = method.event;
  if (count('spin') > 0 && e !== 'spin') errors.push(`${where}: a spin condition on event ${e}`);
  if (count('moveUsed') > 0 && !MOVE_USED_EVENTS.has(e)) errors.push(`${where}: a moveUsed condition on event ${e}`);
  if (e === 'use-item' && count('useItem') !== 1) errors.push(`${where}: event use-item needs exactly one useItem, has ${count('useItem')}`);
  if (e !== 'use-item' && count('useItem') > 0) errors.push(`${where}: a useItem condition on event ${e}`);
  if (e === 'spin') {
    for (const c of method.conditions) if (!SPIN_KINDS.has(c.kind)) errors.push(`${where}: a ${c.kind} condition on event spin`);
    if (count('spin') !== 1) errors.push(`${where}: event spin needs exactly one spin condition, has ${count('spin')}`);
    if (count('heldItem') !== 1) errors.push(`${where}: event spin needs exactly one heldItem, has ${count('heldItem')}`);
  }
  return errors;
}

/** Every evolution check of spec 8 that needs the whole dataset. Returns one message per failure. */
export function checkEvolutions(input: EvolutionCheckInput): string[] {
  const errors: string[] = [];
  const prevoOf = input.prevoOf ?? dexPrevo;
  const seen = new Map<string, string>();

  for (const [key, chain] of Object.entries(input.chains)) {
    if (key !== chain.id) errors.push(`chain ${key}: keyed by something other than its root species ${chain.id}`);
    if (chain.species[0] !== chain.id) errors.push(`chain ${key}: first species is ${chain.species[0]}, not the root`);
    for (const s of chain.species) {
      const other = seen.get(s);
      if (other !== undefined) errors.push(`species ${s} is in chains ${other} and ${key}`);
      seen.set(s, key);
    }
    if (chain.babyTriggerItem !== undefined && INCENSE_BABIES[chain.id] !== chain.babyTriggerItem) {
      errors.push(`chain ${key}: babyTriggerItem ${chain.babyTriggerItem} is not the incense of a known incense baby`);
    }

    const chances = new Map<string, number>();
    for (const edge of chain.evolutions) {
      const where = `evolution ${end(edge.from)}>${end(edge.to)}`;
      for (const [i, m] of edge.methods.entries()) errors.push(...checkMethodMatrix(m, `${where} method ${i + 1}`));
      if (!edge.methods.some(m => m.isDefault) && !input.currentMethodExceptions?.allows(`${end(edge.from)}>${end(edge.to)}`)) {
        errors.push(`${where}: no default method and no evolution-current-method exception`);
      }
      for (const m of edge.methods) {
        const chance = m.conditions.find(c => c.kind === 'individualChance');
        if (chance?.kind !== 'individualChance') continue;
        for (const group of m.recordedIn) chances.set(`${edge.from.forme} ${group}`, (chances.get(`${edge.from.forme} ${group}`) ?? 0) + chance.percent);
      }
    }
    for (const [group, total] of chances) {
      if (Math.abs(total - 100) > 1e-9) errors.push(`chain ${key}: individualChance of ${group} adds up to ${total}, not 100`);
    }
  }
  for (const s of Object.keys(input.species)) if (!seen.has(s)) errors.push(`species ${s} is in no chain`);
  for (const baby of Object.keys(INCENSE_BABIES)) if (!input.chains[baby]) errors.push(`incense baby ${baby} is not a chain root`);

  const ours = new Set<string>();
  for (const chain of Object.values(input.chains)) {
    for (const edge of chain.evolutions) if (edge.methods.some(m => m.isDefault)) ours.add(`${edge.from.forme}>${edge.to.forme}`);
  }
  const theirs = new Set<string>();
  for (const [id, forme] of Object.entries(input.formes)) {
    const prevo = prevoOf(id, forme);
    if (prevo !== undefined) theirs.add(`${prevo}>${id}`);
  }
  for (const key of [...theirs].sort()) {
    if (!ours.has(key) && !input.prevoExceptions?.allows(key)) errors.push(`@pkmn has prevo edge ${key} that no default evolution method provides`);
  }
  for (const key of [...ours].sort()) {
    if (!theirs.has(key) && !input.prevoExceptions?.allows(key)) errors.push(`default evolution ${key} is not a @pkmn prevo edge`);
  }
  return errors;
}

/** A roster as `presence/<group>.json` holds it. A name in neither list is absent. */
export type Rosters = Readonly<Record<string, Readonly<Record<string, { present?: readonly string[]; unknown?: readonly string[] }>>>>;

export interface EvolutionAbsenceInput {
  chains: Readonly<Record<string, EvolutionChain>>;
  /** `data.get('presence')`. A group or kind with no roster makes no claim. */
  presence?: Rosters;
  /** `exceptions/history-conflicts.json`. */
  conflicts?: Allows;
}

const REFERENCE_KIND: Readonly<Record<string, { roster: string; kind: string; of(c: Condition): string | undefined }>> = {
  heldItem: { roster: 'items', kind: 'item', of: c => (c.kind === 'heldItem' ? c.item : undefined) },
  useItem: { roster: 'items', kind: 'item', of: c => (c.kind === 'useItem' ? c.item : undefined) },
  itemCount: { roster: 'items', kind: 'item', of: c => (c.kind === 'itemCount' ? c.item : undefined) },
  knowsMove: { roster: 'moves', kind: 'move', of: c => (c.kind === 'knowsMove' ? c.move : undefined) },
  moveUsed: { roster: 'moves', kind: 'move', of: c => (c.kind === 'moveUsed' ? c.move : undefined) },
  ability: { roster: 'abilities', kind: 'ability', of: c => (c.kind === 'ability' ? c.ability : undefined) },
};

/**
 * Appendix A rows 60 and 61. A mod that drops an edge in a group where a method is recorded fails until
 * `evolution:<from>><to>:absentIn:<group>` is excused. A recorded method that names an item, move or ability absent in its group
 * fails until `evolution:<from>><to>:ref.<kind>.<id>:<group>` is excused. An `unknown` reference passes.
 */
export function checkEvolutionAbsence({ chains, presence = {}, conflicts }: EvolutionAbsenceInput): Finding[] {
  const out: Finding[] = [];
  for (const chain of Object.values(chains)) {
    for (const edge of chain.evolutions) {
      const name = `${end(edge.from)}>${end(edge.to)}`;
      const recorded = new Set(edge.methods.flatMap(m => m.recordedIn));
      for (const group of edge.absentIn) {
        if (recorded.has(group) && !conflicts?.allows(`evolution:${name}:absentIn:${group}`)) {
          out.push({ severity: 'error', check: 'evolution:mod-drop', message: `evolution ${name}: the ${group} mod drops the edge, but PokeAPI records a method there` });
        }
      }
      for (const method of edge.methods) {
        for (const group of method.recordedIn) {
          for (const condition of method.conditions) {
            const ref = REFERENCE_KIND[condition.kind];
            const id = ref?.of(condition);
            const roster = ref ? presence[group]?.[ref.roster] : undefined;
            if (!ref || id === undefined || !roster || roster.present?.includes(id) || roster.unknown?.includes(id)) continue;
            if (!conflicts?.allows(`evolution:${name}:ref.${ref.kind}.${id}:${group}`)) {
              out.push({ severity: 'error', check: 'evolution:absent-reference', message: `evolution ${name}: a method recorded in ${group} names ${ref.kind} ${id}, which is absent there` });
            }
          }
        }
      }
    }
  }
  return out;
}
