import { Dex } from '@pkmn/dex';
import type { Move as PkmnMove } from '@pkmn/dex';
import { Dex as Sim } from '@pkmn/sim';
import { toId } from '../ids/toId.ts';
import type { Move } from '../schema/moves.ts';

type GenerationNum = Parameters<typeof Sim.forGen>[0];

/** A move's `data.Moves` entry as written, with a mod's entry over it. `Move` objects fill defaults that this keeps apart from stated values. */
export interface RawMove {
  ignoreImmunity?: boolean | Readonly<Record<string, boolean>>;
  noPPBoosts?: boolean;
}

export interface MoveContext {
  raw: RawMove;
  generation: number;
}

const FIELD_EFFECTS = [['sideCondition', 'side'], ['slotCondition', 'slot'], ['terrain', 'terrain'], ['pseudoWeather', 'field']] as const;
type FieldKey = (typeof FIELD_EFFECTS)[number][0];
type FieldSource = Partial<Record<FieldKey, string>>;

/** Their `condition.duration` is Showdown's bookkeeping, not how long an effect lasts: a step before Chilly Reception switches, and helpers for Beat Up and Toxic in older generations. */
const NO_EFFECT_TURNS: ReadonlySet<string> = new Set(['chillyreception', 'beatup', 'toxic']);

/** Generation 2 inherits a length for Bide that its code replaces with a random one. */
const RANDOM_LENGTH: ReadonlySet<string> = new Set(['2:bide']);

const SWITCHES: Readonly<Record<string, NonNullable<Move['switchesUser']>>> = { true: 'plain', copyvolatile: 'baton-pass', shedtail: 'shed-tail' };

/** The turns the simulator's condition of this name lasts. Undefined where it states none, or works it out in code. */
const conditionTurns = (generation: number, id: string): number | undefined => Sim.forGen(generation as GenerationNum).conditions.get(id).duration;

const effectId = (id: string) => toId(Dex.moves.get(id).name);

/** Only where the move departs from the default: type immunity stops damaging moves and not status moves. */
function typeImmunityOf(category: string, ignore: RawMove['ignoreImmunity']): Move['typeImmunity'] {
  if (ignore === undefined) return undefined;
  if (typeof ignore === 'object') return { ignored: Object.keys(ignore).filter(type => ignore[type]).map(toId).sort() };
  if (ignore === (category === 'Status')) return undefined;
  return ignore ? 'ignored' : 'applies';
}

function fieldEffectOf(m: PkmnMove, generation: number): Move['fieldEffect'] {
  const sources: [FieldSource, 'user' | 'target' | undefined][] = [
    [m as FieldSource, m.target === 'foeSide' ? 'target' : 'user'],
    [(m.self ?? {}) as FieldSource, 'user'],
  ];
  const found = sources.flatMap(([source, side]) => FIELD_EFFECTS.flatMap(([key, kind]) => {
    const held = source[key];
    if (!held) return [];
    const turns = conditionTurns(generation, held);
    return [{ kind, id: effectId(held), ...(kind === 'side' || kind === 'slot' ? { side } : {}), ...(turns ? { turns } : {}) }];
  }));
  if (found.length > 1) throw new Error(`move ${m.id}: sets two field effects`);
  return found[0];
}

function weatherOf(m: PkmnMove, generation: number): Move['weather'] {
  const held = (m as { weather?: string }).weather;
  if (!held) return undefined;
  const turns = conditionTurns(generation, held);
  if (!turns) throw new Error(`move ${m.id}: the weather ${held} has no length`);
  return { id: effectId(held), turns };
}

/** The volatile status a move puts on its user through `self`. Recharging ships as the flag `recharge`. */
export function selfVolatileOf(m: PkmnMove): string | undefined {
  const volatile = (m.self as { volatileStatus?: string } | undefined)?.volatileStatus;
  return volatile === 'mustrecharge' ? undefined : volatile;
}

/** `@pkmn/dex` drops some lengths from older generations' entries, so the simulator's stands in where the entry, a mod's included, states none. */
function ownTurns(m: PkmnMove, generation: number): number | undefined {
  if (RANDOM_LENGTH.has(`${generation}:${m.id}`)) return undefined;
  return (m as { condition?: { duration?: number } }).condition?.duration ?? Sim.forGen(generation as GenerationNum).moves.get(m.id).condition?.duration;
}

/** The length of the move's own effect: on the ailment it names, else counted as `effectTurns`. A field effect carries its own. */
export function moveDuration(m: PkmnMove, generation: number): { ailment?: { volatile: string; turns: number }; effectTurns?: number } {
  const turns = ownTurns(m, generation);
  if (!turns || fieldEffectOf(m, generation)) return {};
  const volatile = m.volatileStatus ?? selfVolatileOf(m) ?? m.secondary?.volatileStatus;
  if (volatile) return { ailment: { volatile, turns } };
  return NO_EFFECT_TURNS.has(m.id) ? {} : { effectTurns: turns };
}

/** The fields Showdown states as plain values, each left out where it does not apply. */
export function simulatorFields(m: PkmnMove, { raw, generation }: MoveContext) {
  const held = m as PkmnMove & Record<string, unknown>;
  const flag = <K extends string>(value: unknown, field: K) => (value ? { [field]: true } as Record<K, true> : {});
  const switchesUser = held.selfSwitch ? SWITCHES[String(held.selfSwitch)] : undefined;
  if (held.selfSwitch && !switchesUser) throw new Error(`move ${m.id}: unknown selfSwitch ${String(held.selfSwitch)}`);
  const typeImmunity = typeImmunityOf(m.category, raw.ignoreImmunity);
  const damage = held.damage as number | 'level' | false | undefined | null;
  const weather = weatherOf(m, generation);
  const fieldEffect = fieldEffectOf(m, generation);
  const { effectTurns } = moveDuration(m, generation);
  return {
    ...flag(held.willCrit, 'alwaysCrits'),
    ...flag(held.breaksProtect, 'breaksProtect'),
    ...flag(held.stallingMove, 'stalling'),
    ...flag(held.callsMove, 'callsMove'),
    ...flag(held.thawsTarget, 'thawsTarget'),
    ...flag(held.forceSwitch, 'switchesTarget'),
    ...(switchesUser ? { switchesUser } : {}),
    ...flag(held.hasCrashDamage, 'crashDamage'),
    ...flag(held.ignoreDefensive, 'ignoresDefenseStages'),
    ...flag(held.ignoreEvasion, 'ignoresEvasionStages'),
    ...flag(held.ignoreAbility, 'ignoresAbility'),
    ...(typeImmunity ? { typeImmunity } : {}),
    ...flag(held.multiaccuracy, 'accuracyPerHit'),
    ...flag(raw.noPPBoosts, 'noPpBoosts'),
    ...flag(held.tracksTarget, 'ignoresRedirection'),
    ...flag(held.sleepUsable, 'usableAsleep'),
    ...flag(held.hasSheerForceBoost, 'boostedBySheerForce'),
    ...flag(held.stealsBoosts, 'stealsBoosts'),
    ...flag(held.smartTarget, 'smartTarget'),
    ...(held.overrideDefensiveStat ? { defensiveStat: held.overrideDefensiveStat as Move['defensiveStat'] } : {}),
    ...(held.overrideOffensiveStat ? { offensiveStat: held.overrideOffensiveStat as Move['offensiveStat'] } : {}),
    ...(held.overrideOffensivePokemon === 'target' ? { offensiveStatOwner: 'target' as const } : {}),
    ...(damage ? { fixedDamage: damage } : {}),
    ...(weather ? { weather } : {}),
    ...(fieldEffect ? { fieldEffect } : {}),
    ...(effectTurns ? { effectTurns } : {}),
  };
}
