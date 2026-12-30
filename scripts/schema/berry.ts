import { z } from 'zod';
import { orMissing } from '../history/markers.ts';
import { Id, Name } from './primitives.ts';

export const BERRY_FIRMNESS = ['very-soft', 'soft', 'hard', 'very-hard', 'super-hard'] as const;
const Count = z.number().int().positive();
const Groups = z.array(Id).min(1);
const Range = z.object({ min: Count, max: Count }).strict();

const GrowthRow = z.object({
  versionGroups: Groups,
  place: z.literal('dream-world').optional(),
  hours: orMissing(Count),
  yield: orMissing(Range).optional(),
  yieldByPhase: z.array(Count).length(3).optional(),
  soilDrying: z.object({ percent: Count, everyHours: Count }).strict().optional(),
  perWatering: z.number().nonnegative().optional(),
  perWeeding: z.number().nonnegative().optional(),
  perPest: z.number().nonnegative().optional(),
  pest: Id.optional(),
  mutatesFrom: z.array(Id).length(2).optional(),
}).strict();

const flavors = <const K extends string>(keys: readonly K[]) => z.partialRecord(z.enum(keys), Count);

const TasteRow = z.object({
  versionGroups: Groups,
  flavors: orMissing(flavors(['spicy', 'dry', 'sweet', 'bitter', 'sour'])),
  smoothness: orMissing(Count).optional(),
}).strict();

const EReaderBerry = z.object({
  name: Name,
  growth: z.array(GrowthRow).min(1),
  taste: z.array(TasteRow).min(1),
  heldEffect: z.union([
    z.object({ kind: z.literal('cure'), status: z.string().min(1) }).strict(),
    z.object({ kind: z.literal('restore-lowered-stat') }).strict(),
  ]).optional(),
}).strict();

/** `Item.berry`. */
export const BerrySchema = z.object({
  size: Count.optional(),
  firmness: z.enum(BERRY_FIRMNESS).optional(),
  growth: z.array(GrowthRow).min(1).optional(),
  taste: z.array(TasteRow).min(1).optional(),
  curry: z.object({ versionGroups: Groups, rarity: z.number().int().min(1).max(30) }).strict().optional(),
  donut: z.object({
    versionGroups: Groups,
    flavors: flavors(['sweet', 'spicy', 'sour', 'bitter', 'fresh']),
    levelBoost: z.number().int().nonnegative(),
    calories: z.number().int().nonnegative(),
  }).strict().optional(),
  eReader: z.array(EReaderBerry).length(12).optional(),
}).strict();
