import { z } from 'zod';
import { Availability, Count, Id, Stat, base } from './primitives.ts';

const target = z.enum(['user', 'target']);
const fraction = z.tuple([z.number().int(), z.number().int()]);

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
}).strict().refine(m => m.zCrystal === undefined || m.gimmick === 'z', 'zCrystal needs gimmick z')
  .refine(m => m.gmaxForme === undefined || m.gimmick === 'max', 'gmaxForme needs gimmick max');

export const AbilitySchema = z.object({
  ...base,
  num: z.number().int(),
  availability: Availability,
  effect: z.string().optional(),
  shortEffect: z.string().optional(),
  flags: z.array(z.string()),
}).strict();

/** Damage taken from each attacking type, as a multiplier (spec 6.4). */
export const TypeSchema = z.object({ ...base, damageTaken: z.record(Id, z.number()) }).strict();

export const NatureSchema = z.object({ ...base, increased: Stat.optional(), decreased: Stat.optional() }).strict();

export type Move = z.infer<typeof MoveSchema>;
export type Ability = z.infer<typeof AbilitySchema>;
export type PokemonType = z.infer<typeof TypeSchema>;
export type Nature = z.infer<typeof NatureSchema>;
