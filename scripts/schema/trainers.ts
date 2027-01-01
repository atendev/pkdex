import { z } from 'zod';
import { Id, Stats } from './primitives.ts';

const count = z.number().int().positive();
const flag = z.literal(true);
const text = z.string().min(1);
const difficulty = z.enum(['easy', 'normal', 'challenge']);

export const TrainerConditionSchema = z.object({
  weekday: z.enum(['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']).optional(),
  time: z.enum(['morning', 'day', 'evening', 'night']).optional(),
  before: Id.optional(),
  after: Id.optional(),
  eReader: z.literal(true).optional(),
  eReaderCards: count.optional(),
}).strict();

const course = z.enum(['normal', 'variety', 'unique', 'expert', 'single', 'double', 'knockout', 'mixed']);
const edition = z.enum(['japan', 'international']);
const oneOrSeveral = <T extends z.ZodType>(one: T) => z.union([one, z.array(one).min(2)]);

export const TrainerTeamConditionSchema = z.object({
  starter: Id.optional(),
  rivalEevee: Id.optional(),
  tower: z.enum(['darkness', 'waters']).optional(),
  difficulty: difficulty.optional(),
  rematch: count.optional(),
  onwards: flag.optional(),
  before: Id.optional(),
  after: Id.optional(),
  round: count.optional(),
  rank: Id.optional(),
  strong: flag.optional(),
  course: oneOrSeveral(course).optional(),
  tournament: oneOrSeveral(Id).optional(),
  floors: z.object({ min: count, max: count }).strict().optional(),
}).strict();

const pokemon = z.object({
  forme: Id,
  appearance: Id.optional(),
  level: z.number().int().nonnegative().optional(),
  gender: z.enum(['M', 'F']).optional(),
  ability: Id.optional(),
  heldItem: Id.optional(),
  moves: z.array(Id).min(1).optional(),
  teraType: Id.optional(),
  dynamax: flag.optional(),
  gigantamax: flag.optional(),
  ivs: Stats.partial().optional(),
  dvs: Stats.partial().optional(),
  evs: Stats.partial().optional(),
  plusMoves: z.array(Id).min(1).optional(),
  defaultMoves: flag.optional(),
  shadow: flag.optional(),
  shiny: flag.optional(),
  alpha: flag.optional(),
  nature: Id.optional(),
  friendship: z.number().int().nonnegative().max(255).optional(),
}).strict();

const team = z.object({
  when: TrainerTeamConditionSchema.optional(),
  games: z.array(Id).min(1).optional(),
  edition: edition.optional(),
  battleType: z.enum(['single', 'double', 'triple', 'rotation', 'sky', 'inverse']).optional(),
  picks: z.union([count, z.object({ single: count.optional(), double: count.optional(), rotation: count.optional(), triple: count.optional() }).strict()]).optional(),
  leads: Id.optional(),
  prize: z.object({
    amount: z.number().int().nonnegative(),
    currency: z.enum(['pokedollar', 'coin', 'battle-point', 'watt', 'league-point', 'blueberry-point', 'colorful-screw', 'victory-point', 'poke-coupon']).optional(),
  }).strict().refine(prize => (prize.amount === 0) === (prize.currency === undefined), 'a prize has a currency, and an amount of 0 has none').optional(),
  items: z.array(Id).min(1).optional(),
  aiFlags: z.array(Id).min(1).optional(),
  megaEvolves: flag.optional(),
  sourceIds: z.array(text).min(1).optional(),
  royaleRank: count.optional(),
  prizeRate: count.optional(),
  pools: z.array(Id).min(1).optional(),
  members: z.array(pokemon).min(1),
}).strict();

export const TrainerBattleSchema = z.object({
  id: Id,
  games: z.array(Id).min(1),
  location: Id.optional(),
  area: Id.optional(),
  facility: Id.optional(),
  multi: flag.optional(),
  unused: flag.optional(),
  condition: TrainerConditionSchema.optional(),
  edition: edition.optional(),
  trainers: z.array(z.object({ class: Id.optional(), name: text.optional(), role: z.literal('partner').optional(), teams: z.array(team).min(1) }).strict()).min(1),
}).strict();

export const TrainerBattleIndexRowSchema = z.object({
  id: Id,
  games: z.array(Id).min(1),
  trainers: z.array(z.object({ class: Id.optional(), name: text.optional() }).strict()).min(1),
  location: Id.optional(),
  facility: Id.optional(),
  part: count,
}).strict();

/** The files of `trainers/`, by path. */
export const TrainerFilesSchema = z.array(z.tuple([text, z.union([z.array(TrainerBattleSchema).min(1), z.array(TrainerBattleIndexRowSchema).min(1), z.record(Id, text)])]));
