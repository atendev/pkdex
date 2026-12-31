import type { ZodType } from 'zod';
import { DropSchema, DropTierSchema, ENTITY_SCHEMAS, EventOutbreakSchema, FormeEncounterSchema, RaidSchema, SpecialEncounterSchema, UndergroundLevelSchema, WildLevelSchema, WildPlaceSchema, WildZoneSchema } from '../schema/index.ts';
import { ItemPickupSchema, ShopSchema } from '../schema/shops.ts';
import { z } from 'zod';
import {
  ConquestAbilitySchema, ConquestEpisodeSchema, ConquestKingdomSchema, ConquestMovesSchema, ConquestSkillSchema, ConquestSpeciesSchema, ConquestWarriorSchema,
} from '../schema/conquest.ts';
import { CompetitiveSchema } from '../schema/competitive.ts';
import { CapAbilitySchema, CapEvolutionChainSchema, CapFormeSchema, CapItemSchema, CapMoveSchema, CapSpeciesSchema, SpecialSchema } from '../schema/apart.ts';
import { Id } from '../schema/primitives.ts';
import { TrainerFilesSchema } from '../schema/trainers.ts';
import { BattleFacilityFilesSchema } from '../schema/battleFacilities.ts';
import type { Finding } from '../pipeline/report';

/** How to parse one output: `record` parses each value, `whole` parses the output as one value. */
export interface SchemaBinding {
  schema: ZodType;
  mode: 'record' | 'whole';
}
const CapSchema = z.object({
  species: z.record(Id, CapSpeciesSchema),
  formes: z.record(Id, CapFormeSchema),
  moves: z.record(Id, CapMoveSchema),
  abilities: z.record(Id, CapAbilitySchema),
  items: z.record(Id, CapItemSchema),
  learnsets: z.record(Id, ENTITY_SCHEMAS.learnset),
  evolutionChains: z.record(Id, CapEvolutionChainSchema),
}).strict();

/** Output name to schema. Outputs without a runtime schema yet (the legacy `pokemon` output and the pokedex indexes) are not listed. */
export const OUTPUT_SCHEMAS: Readonly<Record<string, SchemaBinding>> = {
  species: { schema: ENTITY_SCHEMAS.species, mode: 'record' },
  formes: { schema: ENTITY_SCHEMAS.forme, mode: 'record' },
  moves: { schema: ENTITY_SCHEMAS.move, mode: 'record' },
  abilities: { schema: ENTITY_SCHEMAS.ability, mode: 'record' },
  types: { schema: ENTITY_SCHEMAS.type, mode: 'record' },
  natures: { schema: ENTITY_SCHEMAS.nature, mode: 'record' },
  items: { schema: ENTITY_SCHEMAS.item, mode: 'record' },
  learnsets: { schema: ENTITY_SCHEMAS.learnset, mode: 'record' },
  machines: { schema: ENTITY_SCHEMAS.machines, mode: 'whole' },
  evolutions: { schema: ENTITY_SCHEMAS.evolutionChain, mode: 'record' },
  locations: { schema: ENTITY_SCHEMAS.location, mode: 'record' },
  locationAreas: { schema: ENTITY_SCHEMAS.locationArea, mode: 'record' },
  games: { schema: ENTITY_SCHEMAS.game, mode: 'record' },
  pokedexes: { schema: ENTITY_SCHEMAS.pokedex, mode: 'record' },
  versionGroups: { schema: ENTITY_SCHEMAS.versionGroup, mode: 'record' },
  generations: { schema: ENTITY_SCHEMAS.generation, mode: 'record' },
  learnMethods: { schema: ENTITY_SCHEMAS.learnMethod, mode: 'record' },
  statusConditions: { schema: ENTITY_SCHEMAS.statusCondition, mode: 'record' },
  effortLevels: { schema: ENTITY_SCHEMAS.effortLevelRules, mode: 'record' },
  contests: { schema: ENTITY_SCHEMAS.contests, mode: 'whole' },
  farmHarvests: { schema: ENTITY_SCHEMAS.farmHarvest, mode: 'record' },
  cooking: { schema: ENTITY_SCHEMAS.cooking, mode: 'whole' },
  eateries: { schema: ENTITY_SCHEMAS.eateries, mode: 'whole' },
  sideFeatures: { schema: ENTITY_SCHEMAS.sideFeatures, mode: 'whole' },
  trainers: { schema: TrainerFilesSchema, mode: 'whole' },
  battleFacilities: { schema: BattleFacilityFilesSchema, mode: 'whole' },
  statRules: { schema: ENTITY_SCHEMAS.statRules, mode: 'whole' },
  battleRules: { schema: ENTITY_SCHEMAS.battleRules, mode: 'whole' },
  formeEncounters: { schema: z.array(FormeEncounterSchema), mode: 'record' },
  formeWildLevels: { schema: z.array(WildLevelSchema), mode: 'record' },
  formeWildZones: { schema: z.array(WildZoneSchema), mode: 'record' },
  formeWildPlaces: { schema: z.array(WildPlaceSchema), mode: 'record' },
  undergroundLevels: { schema: z.array(UndergroundLevelSchema), mode: 'whole' },
  formeDrops: { schema: z.array(DropSchema), mode: 'record' },
  formeSpecialEncounters: { schema: z.array(SpecialEncounterSchema), mode: 'record' },
  formeRaids: { schema: z.array(RaidSchema), mode: 'record' },
  formeEventOutbreaks: { schema: z.array(EventOutbreakSchema), mode: 'record' },
  shops: { schema: ShopSchema, mode: 'record' },
  itemPickups: { schema: z.array(ItemPickupSchema), mode: 'record' },
  dropTiers: { schema: z.array(DropTierSchema), mode: 'whole' },
  sprites: { schema: ENTITY_SCHEMAS.sprites, mode: 'record' },
  cap: { schema: CapSchema, mode: 'whole' },
  competitive: { schema: CompetitiveSchema, mode: 'whole' },
  special: { schema: SpecialSchema, mode: 'record' },
  presence: { schema: ENTITY_SCHEMAS.presenceRoster, mode: 'record' },
  conquestSpecies: { schema: ConquestSpeciesSchema, mode: 'record' },
  conquestMoves: { schema: ConquestMovesSchema, mode: 'whole' },
  conquestAbilities: { schema: ConquestAbilitySchema, mode: 'record' },
  conquestWarriors: { schema: ConquestWarriorSchema, mode: 'record' },
  conquestSkills: { schema: ConquestSkillSchema, mode: 'record' },
  conquestKingdoms: { schema: ConquestKingdomSchema, mode: 'record' },
  conquestEpisodes: { schema: ConquestEpisodeSchema, mode: 'record' },
};

const MAX_REPORTED = 20;

/**
 * Spec 12.3 check 1. Parses every bound output and returns the parsed data, which the writer serializes
 * so object keys come out in schema order (spec 12.2). Every failure is collected, none stops the run.
 */
export function checkSchemas(
  data: ReadonlyMap<string, unknown>,
  bindings: Readonly<Record<string, SchemaBinding>> = OUTPUT_SCHEMAS,
): { findings: Finding[]; parsed: Map<string, unknown> } {
  const findings: Finding[] = [];
  const parsed = new Map<string, unknown>();
  for (const name of Object.keys(bindings).sort()) {
    const value = data.get(name);
    if (value === undefined) continue;
    const { schema, mode } = bindings[name]!;
    const fail = (where: string, error: z.ZodError) => {
      const issue = error.issues[0]!;
      const more = error.issues.length > 1 ? ` (+${error.issues.length - 1} more)` : '';
      findings.push({ severity: 'error', check: `schema:${name}`, message: `${where}: ${issue.path.join('.') || '(root)'}: ${issue.message}${more}` });
    };
    if (mode === 'whole') {
      const r = schema.safeParse(value);
      if (r.success) parsed.set(name, r.data); else fail(name, r.error);
      continue;
    }
    const out: Record<string, unknown> = {};
    let failures = 0;
    for (const [id, record] of Object.entries(value as Record<string, unknown>)) {
      const r = schema.safeParse(record);
      if (r.success) out[id] = r.data;
      else if (++failures <= MAX_REPORTED) fail(id, r.error);
    }
    if (failures > MAX_REPORTED) findings.push({ severity: 'error', check: `schema:${name}`, message: `${failures - MAX_REPORTED} more records failed the ${name} schema` });
    if (failures === 0) parsed.set(name, out);
  }
  return { findings, parsed };
}
