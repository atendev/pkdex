import { z } from 'zod';
import { SourceIdsSchema } from '../ids/sourceIds.ts';
import { SIMULATOR_TAGS } from '../build/lib/simulatorTags.ts';
import { orMissing } from '../history/markers.ts';
import { HistorySchema } from './moves.ts';
import { Availability, Count, Gen, Gender, Id, Name, Stats, base } from './primitives.ts';
import { SpriteMapSchema } from './sprite.ts';

export const SPECIES_TAGS = ['legendary', 'restricted-legendary', 'sub-legendary', 'mythical', 'baby', 'ultra-beast', 'paradox', 'starter'] as const;
export const HABITATS = ['cave', 'forest', 'grassland', 'mountain', 'rare', 'rough-terrain', 'sea', 'urban', 'waters-edge'] as const;
import { STATUS_CONDITIONS } from './statusCondition.ts';

export const FORME_KINDS = ['default', 'regional', 'gender', 'mega', 'primal', 'gmax', 'totem', 'transformation', 'alternate'] as const;
/** A closed enum. Adding a value takes a reviewed commit (spec 6.3). */
export const TRIGGER_CONDITIONS = ['gigantamax', 'fusion', 'scripted', 'costume'] as const;

/** An appearance has no record of its own, but it ships `sourceIds` (spec 5.4). */
export const TriggerSchema = z.object({
  items: z.array(Id).min(1).optional(),
  ability: Id.optional(),
  move: Id.optional(),
  teraType: Id.optional(),
  condition: z.enum(TRIGGER_CONDITIONS).optional(),
  partner: Id.optional(),
}).strict().refine(t => Object.values(t).some(v => v !== undefined), 'a trigger needs at least one key')
  .refine(t => t.partner === undefined || t.condition === 'fusion', 'partner appears only with condition fusion');

export const EventSchema = z.object({
  generation: Gen,
  level: z.number().int(),
  moves: z.array(Id),
  shiny: z.enum(['always', 'possible']).optional(),
  gender: Gender.optional(),
  nature: Id.optional(),
  abilities: z.array(Id).optional(),
  hiddenAbility: z.boolean().optional(),
  ivs: z.object({ hp: z.number().int().optional(), atk: z.number().int().optional(), def: z.number().int().optional(), spa: z.number().int().optional(), spd: z.number().int().optional(), spe: z.number().int().optional() }).strict().optional(),
  perfectIvs: z.number().int().optional(),
  ball: Id.optional(),
  versionGroup: Id.optional(),
  emeraldEgg: z.literal(true).optional(),
  statPoints: Stats.partial().optional(),
  startDate: z.iso.date().optional(),
  endDate: z.iso.date().optional(),
}).strict();

export const SimulatorEncounterSchema = EventSchema.pick({ generation: true, level: true, ball: true, shiny: true, gender: true, nature: true, ivs: true, abilities: true })
  .extend({ hiddenAbility: z.literal(true).optional(), maxEggMoves: z.number().int().optional() }).strict();

const simulatorFacts = {
  events: z.array(EventSchema).optional(),
  eventOnly: z.literal(true).optional(),
  simulatorEncounters: z.array(SimulatorEncounterSchema).min(1).optional(),
};

const PokeathlonRangeSchema = z.object({ min: z.number().int(), base: z.number().int(), max: z.number().int() }).strict()
  .refine(r => r.min <= r.base && r.base <= r.max, 'min, base and max are in order');
export const PokeathlonStatsSchema = z.object({
  speed: PokeathlonRangeSchema, power: PokeathlonRangeSchema, skill: PokeathlonRangeSchema, stamina: PokeathlonRangeSchema, jump: PokeathlonRangeSchema,
}).strict();

/** An appearance has no record of its own, but it ships `sourceIds` (spec 5.4). */
export const AppearanceSchema = z.object({ id: Id, name: Name, sourceIds: SourceIdsSchema, height: z.number().positive().optional(), pokeathlon: PokeathlonStatsSchema.optional(), ...simulatorFacts }).strict();

export const HeldItemSchema = z.object({ item: Id, game: Id, rarity: z.number().int().min(1).max(100) }).strict();

export const ShadowPokemonSchema = z.object({
  game: z.enum(['colosseum', 'xd']),
  level: z.number().int().min(1).max(100),
  heartGauge: z.number().int().min(1),
  catchRate: z.number().int().min(1).max(255),
  moves: z.array(Id).min(1).max(4),
  purificationMoves: z.array(Id).min(1).max(4),
  eReader: z.literal(true).optional(),
  places: z.array(z.object({ location: Id, rematch: z.literal(true).optional() }).strict()).min(1).optional(),
}).strict();

export const FormeSchema = z.object({
  ...base,
  species: Id,
  formeName: z.string(),
  kind: z.enum(FORME_KINDS),
  region: Id.optional(),
  types: z.array(Id).min(1).max(2),
  baseStats: Stats,
  simulatorTags: z.array(z.enum(SIMULATOR_TAGS)).min(1).optional(),
  abilities: z.object({ '0': Id, '1': Id.optional(), H: Id.optional(), S: Id.optional() }).strict(),
  weight: orMissing(z.number()).optional(),
  height: orMissing(z.number()),
  evYield: orMissing(Stats.partial()),
  hiddenAbilityUnreleased: z.literal(true).optional(),
  hiddenAbilityMaleOnly: z.literal(true).optional(),
  revertsOn: z.array(z.enum(STATUS_CONDITIONS)).min(1).optional(),
  baseExperience: orMissing(z.number().int()),
  baseFriendship: Count.optional(),
  availability: Availability,
  changesFrom: Id.optional(),
  revertsTo: z.array(Id).min(1).optional(),
  fixedGender: Gender.optional(),
  trigger: TriggerSchema.optional(),
  fixedMaxHp: z.number().int().optional(),
  learnsetFrom: z.array(Id).min(1).optional(),
  ...simulatorFacts,
  mother: Id.optional(),
  cannotDynamax: z.literal(true).optional(),
  pokeathlon: PokeathlonStatsSchema.optional(),
  switchableAppearances: z.literal(true).optional(),
  heldItems: z.array(HeldItemSchema).optional(),
  shadowPokemon: z.array(ShadowPokemonSchema).min(1).optional(),
  appearances: z.array(AppearanceSchema).min(2).optional(),
  defaultAppearance: Id.optional(),
  sprites: SpriteMapSchema.optional(),
  history: HistorySchema.optional(),
}).strict().refine(f => (f.appearances === undefined) === (f.defaultAppearance === undefined), 'appearances and defaultAppearance appear together')
  .refine(f => f.defaultAppearance === undefined || f.appearances?.[0]?.id === f.defaultAppearance, 'the default appearance comes first');

export const SpeciesSchema = z.object({
  ...base,
  num: z.number().int().min(1),
  category: z.string().min(1),
  catchRate: Count,
  baseFriendship: Count,
  growthRate: Id,
  eggGroups: z.array(Id).min(1).max(2),
  hatchCycles: Count,
  canHatch: z.literal(true).optional(),
  genderRatio: z.union([z.literal('genderless'), z.object({ female: z.number().int().min(0).max(8) }).strict()]),
  color: Id,
  shape: Id,
  habitat: z.enum(HABITATS).optional(),
  genderDifferences: z.literal(true).optional(),
  flavorText: z.array(z.object({ game: Id, text: z.string().min(1) }).strict()).min(1).optional(),
  formes: z.array(Id).min(1),
  tags: z.array(z.enum(SPECIES_TAGS)).optional(),
  history: HistorySchema.optional(),
}).strict();

/** `species/{speciesId}.json`: the species with all its formes embedded (spec 13.2). */
export const SpeciesFileSchema = z.object({ species: SpeciesSchema, formes: z.array(FormeSchema).min(1) }).strict();

export type Species = z.infer<typeof SpeciesSchema>;
export type Forme = z.infer<typeof FormeSchema>;
export type PokeathlonStats = z.infer<typeof PokeathlonStatsSchema>;
export type Appearance = z.infer<typeof AppearanceSchema>;
export type Trigger = z.infer<typeof TriggerSchema>;
export type FormeEvent = z.infer<typeof EventSchema>;
export type SimulatorEncounter = z.infer<typeof SimulatorEncounterSchema>;
export type SpeciesFile = z.infer<typeof SpeciesFileSchema>;
