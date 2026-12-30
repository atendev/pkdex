import { z } from 'zod';
import { MissingSchema, orMissing } from '../history/markers.ts';
import { SIMULATOR_TAGS } from '../build/lib/simulatorTags.ts';
import { TYPE_IMMUNITIES } from '../build/lib/typeFacts.ts';
import { MoveContestsSchema } from './contest.ts';
import { STATUS_CONDITIONS } from './statusCondition.ts';
import { Availability, Count, DescriptionTexts, Gen, Id, Stat, base } from './primitives.ts';

const target = z.enum(['user', 'target']);
const fraction = z.tuple([z.number().int(), z.number().int()]);
/** `no-source` where a source names the effect and gives no chance. A certain effect has no chance. */
const chance = z.union([z.number(), MissingSchema]).optional();
const statChanges = z.array(z.object({ stat: Stat.or(z.enum(['accuracy', 'evasion'])), stages: z.number().int(), target, chance, forme: Id.optional(), when: z.enum(['higher-offense', 'higher-defense']).optional() }).strict());
const swapsStats = z.array(z.tuple([Stat, Stat])).min(1);
const hpCut = z.array(z.object({ target: z.enum(['user', 'all']), fraction, of: z.enum(['current', 'max']), userType: Id.optional() }).strict());
const ailments = z.array(z.object({ status: z.string().optional(), volatile: z.string().optional(), oneOf: z.array(z.string()).min(2).optional(), target, chance, turns: z.number().int().positive().optional() }).strict());
const weather = z.object({ id: Id, turns: z.number().int().positive() }).strict();
const flag = z.literal(true).optional();
const fieldEffect = z.object({ kind: z.enum(['side', 'slot', 'terrain', 'field']), id: Id, side: target.optional(), turns: z.number().int().positive().optional() }).strict();

const byStyle = <T extends z.ZodType>(value: T) => z.object({ agile: value.optional(), strong: value.optional() }).strict().refine(v => Object.keys(v).length > 0, 'needs a style');

const ZaRange = z.object({ min: z.number().nonnegative(), max: z.number().nonnegative(), effective: z.number().nonnegative() }).strict();
const ZaVariant = z.object({
  power: z.number().int().optional(), cooldown: z.number().int(),
  duration: z.number().nonnegative(), windUpFrames: z.number().int(), executionFrames: z.number().int(), range: ZaRange,
  multihit: z.number().int().optional(),
  heal: fraction.optional(), drain: fraction.optional(), chance: z.number().optional(), critRatio: z.number().int().optional(),
}).strict();

/** One group's overlay as stored: the build checks it against the strict overlay schema derived from the record (spec 12.1). */
export const HistorySchema = z.record(Id, z.record(z.string(), z.unknown()));

export const MoveSchema = z.object({
  ...base,
  num: z.number().int(),
  availability: Availability,
  type: Id,
  category: z.enum(['physical', 'special', 'status']),
  power: z.number().int().optional(),
  accuracy: z.union([z.number().int(), z.literal('always')]),
  pp: Count,
  priority: z.number().int(),
  target: z.string().min(1),
  critRatio: z.number().int().optional(),
  cooldown: z.number().int().optional(),
  duration: z.number().nonnegative().optional(),
  windUpFrames: z.number().int().optional(),
  executionFrames: z.number().int().optional(),
  range: ZaRange.optional(),
  plusMove: ZaVariant.optional(),
  rogueMega: ZaVariant.optional(),
  styles: z.object({
    agile: z.object({ power: z.number().int() }).strict().optional(),
    strong: z.object({ power: z.number().int().optional(), accuracy: z.union([z.number().int(), z.literal('always')]) }).strict().optional(),
    actionTime: z.object({
      user: z.object({ standard: z.number().int(), agile: z.number().int(), strong: z.number().int() }).strict(),
      target: z.object({ standard: z.number().int(), agile: z.number().int() }).strict().optional(),
    }).strict(),
    critRatio: byStyle(z.number().int()).optional(),
    chance: byStyle(z.number().int()).optional(),
    drain: byStyle(fraction).optional(),
    recoil: byStyle(fraction).optional(),
    heal: byStyle(fraction).optional(),
    hpCut: byStyle(fraction).optional(),
    turns: z.object({ standard: z.number().int(), agile: z.number().int(), strong: z.number().int() }).strict().optional(),
  }).strict().optional(),
  flags: z.array(z.string()),
  gimmick: z.enum(['z', 'max']).optional(),
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  contests: MoveContestsSchema.optional(),
  flavorText: DescriptionTexts.optional(),
  statChanges: statChanges.optional(),
  swapsStats: swapsStats.optional(),
  ailments: ailments.optional(),
  drain: fraction.optional(),
  recoil: fraction.optional(),
  heal: fraction.optional(),
  multihit: z.union([z.number().int(), z.tuple([z.number().int(), z.number().int()])]).optional(),
  ohko: z.boolean().optional(),
  hpCut: hpCut.optional(),
  alwaysCrits: flag,
  breaksProtect: flag,
  stalling: flag,
  callsMove: flag,
  thawsTarget: flag,
  cures: z.array(z.object({ status: z.enum(STATUS_CONDITIONS), target }).strict()).min(1).optional(),
  switchesTarget: flag,
  switchesUser: z.enum(['plain', 'baton-pass', 'shed-tail']).optional(),
  crashDamage: flag,
  ignoresDefenseStages: flag,
  ignoresEvasionStages: flag,
  ignoresAbility: flag,
  typeImmunity: z.union([z.enum(['ignored', 'applies']), z.object({ ignored: z.array(Id).min(1) }).strict()]).optional(),
  accuracyPerHit: flag,
  noPpBoosts: flag,
  ignoresRedirection: flag,
  usableAsleep: flag,
  boostedBySheerForce: flag,
  stealsBoosts: flag,
  smartTarget: flag,
  defensiveStat: Stat.optional(),
  offensiveStat: Stat.optional(),
  offensiveStatOwner: z.literal('target').optional(),
  fixedDamage: z.union([z.number().int().positive(), z.literal('level')]).optional(),
  weather: weather.optional(),
  fieldEffect: fieldEffect.optional(),
  effectTurns: Count.optional(),
  simulatorTags: z.array(z.enum(SIMULATOR_TAGS)).min(1).optional(),
  zMove: z.object({ power: z.number().int().optional(), boost: z.record(z.string(), z.number().int()).optional(), effect: z.string().optional() }).strict().optional(),
  maxMove: z.object({ power: z.number().int().optional(), move: Id }).strict().optional(),
  zCrystal: Id.optional(),
  gmaxForme: Id.optional(),
  history: HistorySchema.optional(),
}).strict().refine(m => m.zCrystal === undefined || m.gimmick === 'z', 'zCrystal needs gimmick z')
  .refine(m => m.gmaxForme === undefined || m.gimmick === 'max', 'gmaxForme needs gimmick max')
  .refine(m => m.type !== 'shadow', 'a Shadow-type move takes the Shadow record');

const noSource = MissingSchema.refine(m => m.missing === 'no-source', 'a Shadow record marks no-source');

/** A value of the XD tables, or the `no-source` marker where they give none. */
const orNoSource = <T extends z.ZodType>(schema: T) => z.union([schema, noSource]);

/**
 * A Shadow move (spec 9.2): the XD tables' value where they give one, a `no-source` marker for each field no source supplies, and no gimmick fields.
 * The effect fields `statChanges`, `ailments`, `drain`, `recoil`, `heal`, `multihit`, `ohko`, `hpCut`, `weather` and `removesScreens` are left out where the move has none, as on a standard move.
 */
export const ShadowMoveSchema = z.object({
  ...base,
  num: orNoSource(z.number().int()),
  availability: z.literal('past'),
  type: z.literal('shadow'),
  category: z.enum(['physical', 'special', 'status']),
  power: z.number().int().optional(),
  accuracy: z.union([z.number().int(), z.literal('always')]),
  pp: orNoSource(Count),
  priority: z.number().int(),
  target: z.string().min(1),
  critRatio: orNoSource(z.number().int()),
  flags: orNoSource(z.array(z.string())),
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  flavorText: DescriptionTexts.optional(),
  statChanges: orNoSource(statChanges).optional(),
  ailments: orNoSource(ailments).optional(),
  drain: orNoSource(fraction).optional(),
  recoil: orNoSource(fraction).optional(),
  heal: orNoSource(fraction).optional(),
  multihit: orNoSource(z.union([z.number().int(), z.tuple([z.number().int(), z.number().int()])])).optional(),
  ohko: orNoSource(z.boolean()).optional(),
  hpCut: orNoSource(hpCut).optional(),
  weather: orNoSource(weather).optional(),
  removesScreens: orNoSource(z.array(Id)).optional(),
  history: z.object({ colosseum: z.record(z.string(), z.unknown()) }).strict().optional(),
}).strict();

export const AnyMoveSchema = z.union([MoveSchema, ShadowMoveSchema]);

export const AbilitySchema = z.object({
  ...base,
  num: z.number().int(),
  availability: Availability,
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  flavorText: DescriptionTexts.optional(),
  flags: z.array(z.string()),
  history: HistorySchema.optional(),
}).strict();

const spread = z.partialRecord(Stat, z.number().int());

/** Damage taken from each attacking type, as a multiplier (spec 6.4). `lastGeneration` is set only on `???` (spec 9.1). */
export const TypeSchema = z.object({ ...base, lastGeneration: Gen.optional(), damageTaken: z.record(Id, orMissing(z.number())), immuneTo: z.array(z.enum(TYPE_IMMUNITIES)).min(1).optional(), hiddenPower: z.object({ ivs: spread, dvs: spread }).strict().optional(), history: HistorySchema.optional() }).strict();

/** The Shadow type (spec 9.2): no source supplies its chart. */
export const ShadowTypeSchema = z.object({ ...base, id: z.literal('shadow'), damageTaken: noSource }).strict();

export const AnyTypeSchema = z.union([ShadowTypeSchema, TypeSchema]);

const Flavor = z.enum(['spicy', 'dry', 'sweet', 'bitter', 'sour']);
const Percent = z.number().int().min(0).max(100);
const BattleStyles = z.object({ attack: Percent, defense: Percent, support: Percent }).strict();

export const NatureSchema = z.object({
  ...base,
  increased: Stat.optional(),
  decreased: Stat.optional(),
  likedFlavor: Flavor.optional(),
  dislikedFlavor: Flavor.optional(),
  pokeathlon: z.partialRecord(z.enum(['speed', 'power', 'skill', 'stamina', 'jump']), z.number().int()).optional(),
  battlePalace: z.object({ lowHp: BattleStyles, highHp: BattleStyles }).strict().optional(),
}).strict();

export type Move = z.infer<typeof MoveSchema>;
export type AnyMove = z.infer<typeof AnyMoveSchema>;
export type Ability = z.infer<typeof AbilitySchema>;
export type PokemonType = z.infer<typeof TypeSchema>;
export type Nature = z.infer<typeof NatureSchema>;
