import { z } from 'zod';
import { Count, Id, Name } from './primitives.ts';

export const CONQUEST_STATS = ['hp', 'attack', 'defense', 'speed', 'range'] as const;
export const CONQUEST_WARRIOR_STATS = ['power', 'wisdom', 'charisma', 'capacity'] as const;

const Positive = z.number().int().positive();
const Ids = z.array(Id).min(1);
const Text = z.string().min(1);

export const ConquestEvolutionSchema = z.object({
  stat: z.object({ name: z.enum(CONQUEST_STATS), minimum: Positive }).strict().optional(),
  minimumLink: Positive.optional(),
  kingdom: Id.optional(),
  warriorGender: z.enum(['male', 'female']).optional(),
  item: Id.optional(),
  koRequired: z.literal(true).optional(),
}).strict();

export const ConquestSpeciesSchema = z.object({
  id: Id,
  galleryNumber: Positive,
  stats: z.object({ hp: Positive, attack: Positive, defense: Positive, speed: Positive, range: Positive }).strict(),
  move: Id,
  abilities: Ids.max(3),
  evolution: ConquestEvolutionSchema.optional(),
}).strict();

export const ConquestMoveSchema = z.object({
  id: Id,
  power: Positive.optional(),
  accuracy: Positive.optional(),
  effectChance: Positive.optional(),
  effect: Positive,
  range: Positive,
  displacement: Positive.optional(),
}).strict();

export const ConquestMoveEffectSchema = z.object({ id: Positive, shortEffect: Text, effect: Text }).strict();
export const ConquestMoveRangeSchema = z.object({ id: Positive, name: Name, description: Text, targets: Count }).strict();
export const ConquestMoveDisplacementSchema = z.object({ id: Positive, name: Name, shortEffect: Text, effect: Text, affectsTarget: z.literal(true).optional() }).strict();

/** `conquest/moves.json`. The text a move points at is held once, by number. */
export const ConquestMovesSchema = z.object({
  moves: z.record(Id, ConquestMoveSchema),
  effects: z.record(z.string(), ConquestMoveEffectSchema),
  ranges: z.record(z.string(), ConquestMoveRangeSchema),
  displacements: z.record(z.string(), ConquestMoveDisplacementSchema),
}).strict();

export const ConquestAbilitySchema = z.object({ id: Id, name: Name.optional() }).strict();

export const ConquestTransformationSchema = z.object({
  automatic: z.literal(true).optional(),
  requiredLink: Positive.optional(),
  completedEpisode: Id.optional(),
  currentEpisode: Id.optional(),
  distantWarrior: Id.optional(),
  femaleWarlords: Positive.optional(),
  pokemonCount: Positive.optional(),
  collectionType: Id.optional(),
  warriorCount: Positive.optional(),
  species: Ids.optional(),
  warriors: Ids.optional(),
}).strict();

export const ConquestWarriorRankSchema = z.object({
  rank: Positive,
  skill: Id,
  stats: z.object({ power: Count, wisdom: Count, charisma: Count, capacity: Count }).strict(),
  transformation: ConquestTransformationSchema.optional(),
  linkLimits: z.record(Id, Count),
}).strict();

export const ConquestWarriorSchema = z.object({
  id: Id,
  name: Name,
  archetype: Id.optional(),
  gender: z.enum(['male', 'female']),
  specialties: Ids,
  ranks: z.array(ConquestWarriorRankSchema).min(1),
}).strict();

export const ConquestSkillSchema = z.object({ id: Id, name: Name }).strict();
export const ConquestKingdomSchema = z.object({ id: Id, name: Name, type: Id }).strict();
export const ConquestEpisodeSchema = z.object({ id: Id, name: Name, warriors: Ids.optional() }).strict();
