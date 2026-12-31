import { z } from 'zod';
import { Id } from './primitives.ts';

const count = z.number().int().positive();
const natural = z.number().int().nonnegative();
const flag = z.literal(true);
const text = z.string().min(1);

const range = z.object({ min: natural, max: natural.optional() }).strict();
const byStat = z.object({ hp: natural, atk: natural, def: natural, spa: natural, spd: natural, spe: natural }).strict();
const gen2 = z.object({ hp: natural, atk: natural, def: natural, spe: natural, special: natural }).partial().strict();

export const FacilityUseSchema = z.object({ facility: Id, games: z.array(Id).min(1), course: Id.optional() }).strict();

export const FacilitySetSchema = z.object({
  forme: Id,
  appearance: Id.optional(),
  level: z.union([count, z.object({ min: count, max: count }).strict()]).optional(),
  gender: z.enum(['M', 'F']).optional(),
  ability: Id.optional(),
  heldItem: Id.nullable().optional(),
  moves: z.array(Id).min(1).max(4),
  nature: Id.optional(),
  unusedNature: Id.optional(),
  dvs: gen2.optional(),
  evs: byStat.partial().optional(),
  statExperience: gen2.optional(),
  stats: byStat.optional(),
  effortLevels: byStat.partial().optional(),
  levelBelow: z.object({ min: natural, max: natural, floor: count }).strict().optional(),
  dynamaxLevel: count.optional(),
}).strict();

export const FacilityConditionSchema = z.object({
  facility: Id.optional(),
  games: z.array(Id).min(1).optional(),
  course: Id.optional(),
  battleType: z.enum(['single', 'double', 'triple', 'rotation', 'multi']).optional(),
  level: z.union([count, z.literal('open')]).optional(),
  group: count.optional(),
  battles: range.optional(),
  ranks: range.optional(),
  round: count.optional(),
  floors: range.optional(),
  before: Id.optional(),
  after: Id.optional(),
}).strict();

export const FacilityPoolSchema = z.object({
  when: FacilityConditionSchema.optional(),
  trainers: z.array(z.object({
    number: count.optional(),
    class: Id.optional(),
    name: text.optional(),
    battles: z.array(range.partial({ min: true }).extend({ last: z.enum(['only', 'never']).optional(), every: count.optional() })).min(1).optional(),
    ranks: range.optional(),
    dynamaxes: z.array(Id).min(1).optional(),
  }).strict()).min(1).optional(),
  rental: flag.optional(),
  wild: flag.optional(),
  rates: z.array(z.number().positive()).optional(),
  picks: z.union([count, z.object({ single: count, double: count, rotation: count, triple: count }).partial().strict()]).optional(),
  always: z.array(Id).min(1).optional(),
  sets: z.array(Id).min(1).optional(),
  teams: z.array(z.object({ name: text.optional(), sets: z.array(Id).min(1), secondSets: z.array(Id).min(1).optional() }).strict()).min(1).optional(),
}).strict()
  .refine(pool => (pool.sets === undefined) !== (pool.teams === undefined), 'a pool has sets or teams')
  .refine(pool => pool.rates === undefined || pool.rates.length === pool.sets?.length, 'a rate for each set');

export const BattleFacilitySchema = z.object({
  id: Id,
  usedBy: z.array(FacilityUseSchema).min(1),
  coverage: z.enum(['partial', 'present']),
  sets: z.record(Id, FacilitySetSchema),
  pools: z.array(FacilityPoolSchema).min(1),
  ivs: z.array(z.object({
    facility: Id.optional(),
    trainers: range.optional(),
    ranks: range.optional(),
    battles: range.optional(),
    streakOf: Id.optional(),
    ivs: byStat.partial(),
  }).strict()).min(1).optional(),
  apprentices: z.array(z.object({ number: count, class: Id, name: text, formes: z.array(Id).min(1) }).strict()).optional(),
  apprenticeMoves: z.array(Id).min(1).optional(),
  pyramidItems: z.object({
    rounds: z.array(z.array(Id).length(10)).length(20),
    floorChances: z.array(z.array(natural).length(10)).length(7),
    pickupChances: z.array(natural).length(10),
    roundsAfterLast: z.object({ floor: z.literal('wrap'), pickup: z.literal('last') }).strict(),
  }).strict().optional(),
}).strict().superRefine((file, context) => {
  const named = file.pools.flatMap(pool => [...(pool.sets ?? []), ...(pool.always ?? []), ...(pool.teams ?? []).flatMap(team => [...team.sets, ...(team.secondSets ?? [])])]);
  for (const key of new Set(named)) {
    if (!(key in file.sets)) context.addIssue({ code: 'custom', message: `${file.id}: no set ${key}` });
  }
});

export const BattleFacilityIndexRowSchema = z.object({ id: Id, usedBy: z.array(FacilityUseSchema).min(1), sets: count, coverage: z.enum(['partial', 'present']) }).strict();

/** The build's `[path, value]` pairs: each facility file, and the index generated from them. */
export const BattleFacilityFilesSchema = z.array(z.tuple([text, z.union([BattleFacilitySchema, z.array(BattleFacilityIndexRowSchema).min(1)])]));
