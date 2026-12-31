import { BattleRulesSchema } from './battleRules.ts';
import { StatRulesSchema } from './statRules.ts';
import { CookingSchema } from './cooking.ts';
import { EateriesSchema } from './eateries.ts';
import { SideFeaturesSchema } from './sideFeatures.ts';
import { z } from 'zod';
import { SpeciesFileSchema, SpeciesSchema, FormeSchema } from './species.ts';
import { AbilitySchema, AnyMoveSchema, AnyTypeSchema, NatureSchema } from './moves.ts';
import { ItemSchema } from './item.ts';
import { LearnMethodSchema, LearnsetFileSchema, MachinesSchema } from './learnset.ts';
import { StatusConditionSchema } from './statusCondition.ts';
import { ContestsSchema } from './contest.ts';
import { FarmHarvestSchema } from './farm.ts';
import { EffortLevelRulesSchema } from './effortLevel.ts';
import { EvolutionChainSchema } from './evolution.ts';
import { EggGroupSchema, GameSchema, GenerationSchema, GrowthRateSchema, LocationAreaSchema, LocationSchema, PokedexSchema, PresenceRosterSchema, VersionGroupSchema } from './world.ts';
import { SpriteFileSchema } from './sprite.ts';
import { indexSchemas } from './indexes.ts';
import { overlaySchemas, type OverlayEntity } from './overlay.ts';

export * from './primitives.ts';
export * from './species.ts';
export * from './moves.ts';
export * from './item.ts';
export * from './learnset.ts';
export * from './evolution.ts';
export * from './world.ts';
export * from './sprite.ts';
export { deriveOverlaySchema, overlaySchemas, OVERLAY_SOURCES, placeCodes, type OverlayEntity } from './overlay.ts';

/** One runtime schema per entity. TS types are inferred from these, and no code imports data JSON for its types (spec 12.5). */
export const ENTITY_SCHEMAS = {
  species: SpeciesSchema,
  forme: FormeSchema,
  speciesFile: SpeciesFileSchema,
  move: AnyMoveSchema,
  ability: AbilitySchema,
  type: AnyTypeSchema,
  nature: NatureSchema,
  item: ItemSchema,
  eggGroup: EggGroupSchema,
  growthRate: GrowthRateSchema,
  learnset: LearnsetFileSchema,
  machines: MachinesSchema,
  evolutionChain: EvolutionChainSchema,
  location: LocationSchema,
  locationArea: LocationAreaSchema,
  game: GameSchema,
  versionGroup: VersionGroupSchema,
  generation: GenerationSchema,
  learnMethod: LearnMethodSchema,
  statusCondition: StatusConditionSchema,
  contests: ContestsSchema,
  cooking: CookingSchema,
  eateries: EateriesSchema,
  sideFeatures: SideFeaturesSchema,
  farmHarvest: FarmHarvestSchema,
  statRules: StatRulesSchema,
  battleRules: BattleRulesSchema,
  effortLevelRules: EffortLevelRulesSchema,
  pokedex: PokedexSchema,
  presenceRoster: PresenceRosterSchema,
  sprites: SpriteFileSchema,
} as const;

export type EntityName = keyof typeof ENTITY_SCHEMAS;

/** The name an entity's derived overlay schema exports under. */
export type OverlaySchemaName = `${OverlayEntity}Overlay`;
export type IndexSchemaName = keyof ReturnType<typeof indexSchemas>;

/** JSON Schema for every entity, in schema key order, then the derived strict overlay schema of each record with history (spec 12.1), then the generated index files (spec 10.2). */
export function toJsonSchemas(): Record<EntityName | OverlaySchemaName | IndexSchemaName, unknown> {
  const out = {} as Record<EntityName | OverlaySchemaName | IndexSchemaName, unknown>;
  for (const [name, schema] of Object.entries(ENTITY_SCHEMAS)) {
    const json = z.toJSONSchema(schema as z.ZodType, { io: 'output' });
    out[name as EntityName] = json.anyOf ? { type: 'object', ...json } : json;
  }
  for (const [name, schema] of Object.entries(overlaySchemas())) out[`${name as OverlayEntity}Overlay`] = z.toJSONSchema(schema, { io: 'output' });
  for (const [name, schema] of Object.entries(indexSchemas())) out[name as IndexSchemaName] = z.toJSONSchema(schema as z.ZodType, { io: 'output' });
  return out;
}
