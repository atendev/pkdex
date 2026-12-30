/** Records of `data/cap/` and `data/special/`, which stay apart from ordinary data (ADR 0009). */
import { z } from 'zod';
import { SourceIdsSchema } from '../ids/sourceIds.ts';
import { SIMULATOR_TAGS } from '../build/lib/simulatorTags.ts';
import { ConditionSchema, EvolutionChainSchema, EvolutionMethodSchema, EvolutionSchema } from './evolution.ts';
import { ItemSchema } from './item.ts';
import { AbilitySchema, MoveSchema } from './moves.ts';
import { EventSchema, FormeSchema, SpeciesSchema } from './species.ts';
import { Gen, Id, Name, Stats } from './primitives.ts';

const num = z.number().int().negative();

const species = SpeciesSchema.shape;
export const CapSpeciesSchema = z.object({
  id: species.id, name: species.name, sourceIds: species.sourceIds, introducedIn: species.introducedIn,
  num, eggGroups: species.eggGroups, genderRatio: species.genderRatio, color: species.color, formes: species.formes,
}).strict();

const forme = FormeSchema.shape;
export const CapFormeSchema = z.object({
  id: forme.id, name: forme.name, sourceIds: forme.sourceIds, introducedIn: forme.introducedIn,
  species: forme.species, formeName: forme.formeName, kind: forme.kind, types: forme.types, baseStats: forme.baseStats,
  abilities: forme.abilities, weight: z.number().positive(), height: z.number().positive(),
  changesFrom: forme.changesFrom, revertsTo: forme.revertsTo, trigger: forme.trigger, fixedGender: forme.fixedGender,
  events: forme.events, eventOnly: forme.eventOnly,
}).strict();

export const CapSpeciesFileSchema = z.object({ species: CapSpeciesSchema, formes: z.array(CapFormeSchema).min(1) }).strict();

const { introducedIn: _moveGen, availability: _moveAvailability, ...moveShape } = MoveSchema.shape;
export const CapMoveSchema = z.object({ ...moveShape, num }).strict();
const { introducedIn: _abilityGen, availability: _abilityAvailability, ...abilityShape } = AbilitySchema.shape;
export const CapAbilitySchema = z.object({ ...abilityShape, num }).strict();

const item = ItemSchema.shape;
export const CapItemSchema = z.object({
  id: item.id, name: Name, sourceIds: item.sourceIds, introducedIn: Gen,
  effect: item.effect, shortEffect: item.shortEffect, fling: item.fling, users: item.users,
}).strict();

/** Showdown states no friendship threshold, so CAP's friendship condition has no `min`. */
const CapConditionSchema = z.union([z.object({ kind: z.literal('friendship') }).strict(), ConditionSchema]);
/** No game records a CAP evolution, so `recordedIn` is empty. */
const CapMethodSchema = EvolutionMethodSchema.extend({ conditions: z.array(CapConditionSchema), recordedIn: z.array(Id).max(0) });
export const CapEvolutionChainSchema = EvolutionChainSchema.extend({ evolutions: z.array(EvolutionSchema.extend({ methods: z.array(CapMethodSchema).min(1) })) });

export const SPECIAL_KINDS = ['pokestar', 'glitch'] as const;
/** Only MissingNo. has `bird`, which has no type record. */
export const SpecialSchema = z.object({
  id: Id,
  name: Name,
  kind: z.enum(SPECIAL_KINDS),
  num: z.number().int().max(0),
  types: z.array(Id).min(1).max(2),
  baseStats: Stats,
  abilities: forme.abilities.partial(),
  height: z.number().positive().optional(),
  weight: z.number().positive().optional(),
  color: Id.optional(),
  eggGroups: z.array(Id).min(1).max(2),
  genderRatio: species.genderRatio,
  versionGroups: z.array(Id).min(1),
  formeOf: Id.optional(),
  learnset: z.array(Id).min(1).optional(),
  events: z.array(EventSchema).min(1).optional(),
  simulatorTags: z.array(z.enum(SIMULATOR_TAGS)).min(1).optional(),
  sourceIds: SourceIdsSchema,
}).strict();

export type CapSpecies = z.infer<typeof CapSpeciesSchema>;
export type CapForme = z.infer<typeof CapFormeSchema>;
export type CapMove = z.infer<typeof CapMoveSchema>;
export type CapAbility = z.infer<typeof CapAbilitySchema>;
export type CapItem = z.infer<typeof CapItemSchema>;
export type CapEvolutionChain = z.infer<typeof CapEvolutionChainSchema>;
export type SpecialEntry = z.infer<typeof SpecialSchema>;
