import { z } from 'zod';
import { Gender, Id } from './primitives.ts';

export const EVOLUTION_EVENTS = ['level-up', 'trade', 'use-item', 'shed', 'spin', 'tower-of-darkness', 'tower-of-waters', 'three-critical-hits', 'take-damage', 'in-battle-level-up', 'agile-style-move', 'strong-style-move', 'recoil-damage', 'use-move', 'three-defeated-bisharp', 'gimmighoul-coins', 'meltan-candies'] as const;

const n = z.number().int();
const c = <K extends string, S extends z.ZodRawShape>(kind: K, shape: S) => z.object({ kind: z.literal(kind), ...shape }).strict();

const SpinSchema = c('spin', {
  direction: z.enum(['clockwise', 'counterclockwise']).optional(),
  minSeconds: n.optional(),
  belowSeconds: n.optional(),
}).refine(s => s.minSeconds !== undefined || s.belowSeconds !== undefined, 'spin needs at least one bound')
  .refine(s => s.minSeconds === undefined || s.belowSeconds === undefined || s.minSeconds < s.belowSeconds, 'minSeconds is below belowSeconds');

/** The closed catalogue of typed conditions (spec 8.3). There are no free-text kinds. */
export const ConditionSchema = z.union([
  c('level', { min: n }), c('friendship', { min: n }), c('affection', { min: n }), c('beauty', { min: n }),
  c('timeOfDay', { values: z.array(z.enum(['day', 'night', 'dusk'])).min(1) }),
  c('fullMoon', {}), c('gender', { value: Gender }),
  c('heldItem', { item: Id }), c('useItem', { item: Id }),
  c('knowsMove', { move: Id }), c('knowsMoveType', { type: Id }),
  c('location', { location: Id }), c('nearRock', { rock: z.enum(['moss', 'ice']) }),
  c('region', { region: Id }), c('partySpecies', { species: Id }), c('partyType', { type: Id }),
  c('tradePartner', { species: Id }),
  c('relativeStats', { value: z.enum(['atk>def', 'atk=def', 'atk<def']) }),
  c('overworldRain', {}), c('upsideDown', {}), c('multiplayer', {}),
  c('moveUsed', { move: Id, times: n }), c('steps', { min: n }), c('damageTaken', { min: n }),
  c('criticalHits', { count: n }), c('defeatedLeaders', { species: Id, count: n }),
  c('itemCount', { item: Id, count: n }), c('candy', { species: Id, count: n }),
  c('nature', { values: z.array(Id).min(1) }), c('ability', { ability: Id }),
  c('individualChance', { percent: z.number() }), SpinSchema,
]);

export const EvolutionMethodSchema = z.object({
  event: z.enum(EVOLUTION_EVENTS),
  conditions: z.array(ConditionSchema),
  recordedIn: z.array(Id).min(1),
  isDefault: z.boolean(),
}).strict();

const Endpoint = { forme: Id, appearance: Id.optional() };

export const EvolutionSchema = z.object({
  from: z.object(Endpoint).strict(),
  to: z.object(Endpoint).strict(),
  methods: z.array(EvolutionMethodSchema).min(1),
  absentIn: z.array(Id),
}).strict();

/** `evolution-chains/{rootSpeciesId}.json`, keyed by the root species (spec 8.1). */
export const EvolutionChainSchema = z.object({
  id: Id,
  species: z.array(Id).min(1),
  babyTriggerItem: Id.optional(),
  evolutions: z.array(EvolutionSchema),
}).strict();

export type Condition = z.infer<typeof ConditionSchema>;
export type EvolutionMethod = z.infer<typeof EvolutionMethodSchema>;
export type Evolution = z.infer<typeof EvolutionSchema>;
export type EvolutionChain = z.infer<typeof EvolutionChainSchema>;
