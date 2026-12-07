import { z } from 'zod';
import { MissingSchema, orMissing } from '../history/markers.ts';
import { Availability, Count, Gen, Id, Stat, base } from './primitives.ts';

const target = z.enum(['user', 'target']);
const fraction = z.tuple([z.number().int(), z.number().int()]);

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
  flags: z.array(z.string()),
  gimmick: z.enum(['z', 'max']).optional(),
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  statChanges: z.array(z.object({ stat: Stat.or(z.enum(['accuracy', 'evasion'])), stages: z.number().int(), target, chance: z.number().optional() }).strict()).optional(),
  ailments: z.array(z.object({ status: z.string().optional(), volatile: z.string().optional(), target, chance: z.number().optional() }).strict()).optional(),
  drain: fraction.optional(),
  recoil: fraction.optional(),
  heal: fraction.optional(),
  multihit: z.union([z.number().int(), z.tuple([z.number().int(), z.number().int()])]).optional(),
  ohko: z.boolean().optional(),
  zMove: z.object({ power: z.number().int().optional(), boost: z.record(z.string(), z.number().int()).optional(), effect: z.string().optional() }).strict().optional(),
  maxMove: z.object({ power: z.number().int().optional(), move: Id }).strict().optional(),
  zCrystal: Id.optional(),
  gmaxForme: Id.optional(),
  history: HistorySchema.optional(),
}).strict().refine(m => m.zCrystal === undefined || m.gimmick === 'z', 'zCrystal needs gimmick z')
  .refine(m => m.gmaxForme === undefined || m.gimmick === 'max', 'gmaxForme needs gimmick max')
  .refine(m => m.type !== 'shadow', 'a Shadow-type move takes the Shadow record');

const noSource = MissingSchema.refine(m => m.missing === 'no-source', 'a Shadow record marks no-source');

/** A Shadow move (spec 9.2): a `no-source` marker for each field no source supplies, and no gimmick fields. */
export const ShadowMoveSchema = z.object({
  ...base,
  num: noSource,
  availability: z.literal('past'),
  type: z.literal('shadow'),
  category: z.enum(['physical', 'special', 'status']),
  power: z.number().int().optional(),
  accuracy: z.union([z.number().int(), z.literal('always')]),
  pp: noSource,
  priority: z.number().int(),
  target: z.string().min(1),
  critRatio: noSource,
  flags: noSource,
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  statChanges: noSource,
  ailments: noSource,
  drain: noSource,
  recoil: noSource,
  heal: noSource,
  multihit: noSource,
  ohko: noSource,
}).strict();

export const AnyMoveSchema = z.union([MoveSchema, ShadowMoveSchema]);

export const AbilitySchema = z.object({
  ...base,
  num: z.number().int(),
  availability: Availability,
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  flags: z.array(z.string()),
  history: HistorySchema.optional(),
}).strict();

/** Damage taken from each attacking type, as a multiplier (spec 6.4). `lastGeneration` is set only on `???` (spec 9.1). */
export const TypeSchema = z.object({ ...base, lastGeneration: Gen.optional(), damageTaken: z.record(Id, orMissing(z.number())), history: HistorySchema.optional() }).strict();

/** The Shadow type (spec 9.2): no source supplies its chart. */
export const ShadowTypeSchema = z.object({ ...base, id: z.literal('shadow'), damageTaken: noSource }).strict();

export const AnyTypeSchema = z.union([ShadowTypeSchema, TypeSchema]);

export const NatureSchema = z.object({ ...base, increased: Stat.optional(), decreased: Stat.optional() }).strict();

export type Move = z.infer<typeof MoveSchema>;
export type Ability = z.infer<typeof AbilitySchema>;
export type PokemonType = z.infer<typeof TypeSchema>;
export type Nature = z.infer<typeof NatureSchema>;
