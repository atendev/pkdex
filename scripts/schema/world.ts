import { z } from 'zod';
import { Gen, Id, Name, base } from './primitives.ts';
import { SourceIdsSchema } from '../ids/sourceIds.ts';

const slugBase = { id: Id, name: Name, sourceIds: SourceIdsSchema };
const Coverage = z.enum(['none', 'partial', 'present']);

export const LocationSchema = z.object({ ...slugBase, region: Id.optional(), areas: z.array(Id) }).strict();

export const EncounterSchema = z.object({
  version: Id,
  forme: Id,
  appearance: Id.optional(),
  method: z.string().min(1),
  conditions: z.array(z.string()),
  minLevel: z.number().int(),
  maxLevel: z.number().int(),
  rate: z.number().int(),
}).strict().refine(e => e.minLevel <= e.maxLevel, 'minLevel is at most maxLevel');

/** `location-areas/{areaId}.json`: the area with its encounters (spec 13.2). */
export const LocationAreaSchema = z.object({ ...slugBase, location: Id, encounters: z.array(EncounterSchema) }).strict();

export const GameSchema = z.object({
  ...slugBase,
  versionGroup: Id,
  encounterCoverage: z.object({ status: Coverage, notes: z.array(z.object({ note: z.string().min(1), cite: z.string().min(1) }).strict()).optional() }).strict(),
}).strict();

export const VersionGroupSchema = z.object({
  ...slugBase,
  generation: Gen,
  region: Id.optional(),
  versions: z.array(Id).min(1),
  pokedexes: z.array(Id),
  pokedexCoverage: z.enum(['present', 'no-dex', 'not-in-sources']),
}).strict();

export const PokedexSchema = z.object({
  ...base,
  introducedIn: Gen.optional(),
  region: Id.optional(),
  versionGroups: z.array(Id),
  isMainSeries: z.boolean(),
  entries: z.array(z.object({ species: Id, number: z.number().int().min(1) }).strict()),
}).strict();

export const GrowthRateSchema = z.object({ ...slugBase }).strict();
export const EggGroupSchema = z.object({ id: Id, name: Name, sourceIds: SourceIdsSchema }).strict();

export type Location = z.infer<typeof LocationSchema>;
export type LocationArea = z.infer<typeof LocationAreaSchema>;
export type Encounter = z.infer<typeof EncounterSchema>;
export type Game = z.infer<typeof GameSchema>;
export type VersionGroup = z.infer<typeof VersionGroupSchema>;
export type Pokedex = z.infer<typeof PokedexSchema>;
