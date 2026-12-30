import { z } from 'zod';
import { Gen, Gender, Id, Name, Stats, base } from './primitives.ts';
import { SourceIdsSchema } from '../ids/sourceIds.ts';
import { orMissing } from '../history/markers.ts';

const slugBase = { id: Id, name: Name, sourceIds: SourceIdsSchema };
/**
 * `species-and-levels` and `species-and-levels-shared` hold no encounter rows: the game has a `wildLevels` index instead (see `WildLevelSchema`). A game with both
 * encounter rows and wild level rows is `present` or `partial` and names the wild file in `encounterCoverage.wildLevels` (`own` or `shared`).
 */
export const ENCOUNTER_COVERAGE = ['none', 'partial', 'present', 'species-and-levels', 'species-and-levels-shared'] as const;
const Coverage = z.enum(ENCOUNTER_COVERAGE);
export const WILD_LEVEL_FILES = ['own', 'shared'] as const;
export const HELD_ITEM_COVERAGE = ['present', 'absent', 'not-in-sources'] as const;
const CoverageNotes = z.array(z.object({ note: z.string().min(1), cite: z.string().min(1) }).strict());

export const LocationSchema = z.object({ ...slugBase, region: Id.optional(), areas: z.array(Id) }).strict();

const encounterShape = {
  version: Id,
  forme: Id,
  appearance: Id.optional(),
  method: z.string().min(1),
  conditions: z.array(z.string()),
  minLevel: z.number().int(),
  maxLevel: z.number().int(),
  rate: z.number().multipleOf(0.5),
};
const levelsOrdered = (e: { minLevel: number; maxLevel: number }) => e.minLevel <= e.maxLevel;

export const EncounterSchema = z.object(encounterShape).strict().refine(levelsOrdered, 'minLevel is at most maxLevel');

/** One row of `indexes/forme-encounters/{formeId}.json`: the encounter with the area and location it belongs to (spec 13.2). */
export const FormeEncounterSchema = z.object({ ...encounterShape, area: Id, location: Id }).strict().refine(levelsOrdered, 'minLevel is at most maxLevel');

/**
 * One row of `indexes/forme-wild-levels/{formeId}.json`: the lowest and highest level the game's wild file gives for the forme, over all its slots. It has no method,
 * place or rate, and a forme the file does not list is not thereby absent from the game. In a game with the `species-and-levels-shared` coverage the file is one list
 * for several games, and a row does not say the forme is in this one.
 */
export const WildLevelSchema = z.object({
  version: Id,
  forme: Id,
  minLevel: z.number().int().min(1).max(100),
  maxLevel: z.number().int().min(1).max(100),
}).strict().refine(levelsOrdered, 'minLevel is at most maxLevel');

/**
 * One row of `indexes/forme-wild-zones/{formeId}.json`: the forme lives in one zone of Legends: Z-A (`kind` `wild-zone`, zone `wild-zone-<number>`), comes in a mass
 * outbreak in one area of Legends: Arceus (`kind` `mass-outbreak`, zone the area's ID) or appears in one Grand Underground cave of Brilliant Diamond or Shining Pearl (`kind`
 * `grand-underground`, zone the cave's ID). It has no method, rate, level or condition.
 */
export const WildZoneSchema = z.object({
  version: Id,
  forme: Id,
  kind: z.enum(['wild-zone', 'mass-outbreak', 'grand-underground']),
  zone: Id,
}).strict();

/** The three kinds of row of the place index: the forme is on an area's wild list, is one of its fixed spawns, or is one of its wild Tera battles. */
export const WILD_PLACE_KINDS = ['wild', 'fixed', 'tera'] as const;

/**
 * One row of `indexes/forme-wild-places/{formeId}.json`: the forme is at one PokeAPI location (a place with no area of PokeAPI's) of Scarlet, Violet or a DLC game, as a wild
 * species of the place, a fixed spawn or a wild Tera battle. It has no area, method, rate or condition. Only a fixed spawn and a Tera battle give a level, one level, and a
 * `wild` row has none.
 */
export const WildPlaceSchema = z.object({
  version: Id,
  forme: Id,
  location: Id,
  kind: z.enum(WILD_PLACE_KINDS),
  level: z.number().int().min(1).max(100).optional(),
}).strict().refine(r => (r.kind === 'wild') === (r.level === undefined), 'only a fixed spawn or a Tera battle has a level');

export const SPECIAL_ENCOUNTER_KINDS = ['gift', 'egg', 'trade', 'static'] as const;

/** One row of `indexes/forme-special-encounters/{formeId}.json`: one Pokémon a game gives, trades or places once. */
export const SpecialEncounterSchema = z.object({
  game: Id,
  forme: Id,
  appearance: Id.optional(),
  kind: z.enum(SPECIAL_ENCOUNTER_KINDS).optional(),
  level: z.number().int().min(1).max(100).optional(),
  location: Id.optional(),
  asksFor: Id.optional(),
  gender: Gender.optional(),
  nature: Id.optional(),
  abilitySlot: z.enum(['0', '1', 'H']).optional(),
  ivs: z.union([z.object({ perfect: z.number().int().min(1).max(6) }).strict(), Stats.partial()]).optional(),
  statPoints: Stats.partial().optional(),
  moves: z.array(Id).min(1).max(4).optional(),
  ball: Id.optional(),
  heldItem: Id.optional(),
  teraType: Id.optional(),
  shinyLocked: z.literal(true).optional(),
  titan: z.literal(true).optional(),
}).strict();

export const RAID_KINDS = ['tera', 'tera-event', 'tera-seven-star', 'max-raid', 'max-raid-event', 'crystal-den', 'dynamax-adventure'] as const;
export const RAID_MAPS = ['paldea', 'kitakami', 'blueberry'] as const;
const Level = z.number().int().min(1).max(100);
const Stars = z.number().int().min(1).max(7);
const Scale = z.object({ min: z.number().int().min(0).max(255), max: z.number().int().min(0).max(255) }).strict();

/** One row of `indexes/forme-raids/{formeId}.json`: one Pokémon a group battle can offer in one game. */
export const RaidSchema = z.object({
  game: Id,
  forme: Id,
  appearance: Id.optional(),
  kind: z.enum(RAID_KINDS),
  map: z.enum(RAID_MAPS).optional(),
  locations: z.array(Id).min(1).optional(),
  minStars: Stars.optional(),
  maxStars: Stars.optional(),
  minLevel: Level,
  maxLevel: Level,
  teraType: Id.optional(),
  gender: Gender.optional(),
  nature: Id.optional(),
  abilitySlot: z.enum(['0', '1', 'H']).optional(),
  moves: z.array(Id).min(1).max(4).optional(),
  ivs: z.union([z.object({ perfect: z.number().int().min(1).max(6) }).strict(), Stats.partial()]).optional(),
  shiny: z.enum(['never', 'always']).optional(),
  scale: Scale.optional(),
  dynamaxLevel: z.number().int().min(1).max(10).optional(),
  gigantamax: z.literal(true).optional(),
  weights: z.array(z.object({ stage: z.number().int().min(0).max(3).optional(), weight: z.number().int().min(0), total: z.number().int().min(1) }).strict()).min(1).optional(),
}).strict().refine(levelsOrdered, 'minLevel is at most maxLevel');

/** One row of `indexes/forme-event-outbreaks/{formeId}.json`: a mass outbreak that was sent out for a limited time. */
export const EventOutbreakSchema = z.object({
  game: Id,
  forme: Id,
  appearance: Id.optional(),
  minLevel: Level,
  maxLevel: Level,
  locations: z.array(Id).min(1).optional(),
  gender: Gender.optional(),
  ribbon: Id.optional(),
  weather: z.array(Id).min(1).optional(),
  shiny: z.literal('always').optional(),
  scale: Scale.optional(),
}).strict().refine(levelsOrdered, 'minLevel is at most maxLevel');

/**
 * One row of `indexes/forme-drops/{formeId}.json`: the item a Pokémon of the forme drops in Legends: Arceus, with the chance in percent, and whether the row is the drop of an
 * Alpha Pokémon. It is not a held item: Legends: Arceus has none.
 */
export const DropSchema = z.object({
  version: Id,
  forme: Id,
  item: Id,
  chance: z.number().int().min(1).max(100),
  alpha: z.boolean(),
}).strict();

/**
 * One row of `drop-tiers.json`: an item dropped after a battle with a Pokémon of at least `minLevel`, whatever its species, with the chance in percent. A level belongs to the
 * highest tier it reaches.
 */
export const DropTierSchema = z.object({
  version: Id,
  minLevel: z.number().int().min(1).max(100),
  item: Id,
  chance: z.number().int().min(1).max(100),
}).strict();

/** `location-areas/{areaId}.json`: the area with its encounters (spec 13.2). */
export const LocationAreaSchema = z.object({ ...slugBase, location: Id, encounters: z.array(EncounterSchema) }).strict();

export const GameSchema = z.object({
  ...slugBase,
  versionGroup: Id,
  encounterCoverage: z.object({ status: Coverage, wildLevels: z.enum(WILD_LEVEL_FILES).optional(), wildPlaces: z.literal(true).optional(), notes: CoverageNotes.optional() }).strict(),
  heldItemCoverage: z.object({ status: z.enum(HELD_ITEM_COVERAGE), notes: CoverageNotes.optional() }).strict(),
}).strict();

export const MECHANIC_STATES = {
  abilities: ['present', 'stored', 'absent', 'not-in-sources'],
  hiddenAbilities: ['present', 'stored', 'absent', 'not-in-sources'],
  natures: ['present', 'absent', 'not-in-sources'],
  heldItems: ['present', 'absent', 'not-in-sources'],
  specialStat: ['split', 'combined', 'not-in-sources'],
  moveCategory: ['per-move', 'by-type', 'not-in-sources'],
  evolution: ['present', 'absent', 'not-in-sources'],
  breeding: ['present', 'stored', 'absent', 'not-in-sources'],
  effortYield: ['present', 'stored', 'not-in-sources'],
  accuracy: ['present', 'absent', 'not-in-sources'],
  pp: ['present', 'absent', 'not-in-sources'],
} as const;

export type MechanicKey = keyof typeof MECHANIC_STATES;
export type Mechanics = { [K in MechanicKey]: (typeof MECHANIC_STATES)[K][number] };

export const MechanicsSchema = z.object({
  abilities: z.enum(MECHANIC_STATES.abilities),
  hiddenAbilities: z.enum(MECHANIC_STATES.hiddenAbilities),
  natures: z.enum(MECHANIC_STATES.natures),
  heldItems: z.enum(MECHANIC_STATES.heldItems),
  specialStat: z.enum(MECHANIC_STATES.specialStat),
  moveCategory: z.enum(MECHANIC_STATES.moveCategory),
  evolution: z.enum(MECHANIC_STATES.evolution),
  breeding: z.enum(MECHANIC_STATES.breeding),
  effortYield: z.enum(MECHANIC_STATES.effortYield),
  accuracy: z.enum(MECHANIC_STATES.accuracy),
  pp: z.enum(MECHANIC_STATES.pp),
}).strict();

export const PRESENCE_KINDS = ['formes', 'moves', 'abilities', 'items'] as const;
export const PRESENCE_COVERAGE_STATES = ['sourced', 'partial', 'not-in-sources'] as const;

/** Spec 10.2: how far the sources reach for each kind of entity in one version group. */
export const PresenceCoverageSchema = z.object({
  formes: z.enum(PRESENCE_COVERAGE_STATES),
  moves: z.enum(PRESENCE_COVERAGE_STATES),
  abilities: z.enum(PRESENCE_COVERAGE_STATES),
  items: z.enum(PRESENCE_COVERAGE_STATES),
}).strict();

const sortedIds = (ids: readonly string[]) => ids.every((id, i) => i === 0 || ids[i - 1]! < id);

const KindRosterSchema = z.object({
  present: z.array(Id),
  unobtainable: z.array(Id).min(1).optional(),
  unknown: z.array(Id).min(1).optional(),
}).strict()
  .refine(r => sortedIds(r.present) && sortedIds(r.unobtainable ?? []) && sortedIds(r.unknown ?? []), 'IDs are sorted by code point, with no repeats')
  .refine(r => (r.unobtainable ?? []).every(id => r.present.includes(id)), 'present includes the unobtainable IDs')
  .refine(r => (r.unknown ?? []).every(id => !r.present.includes(id)), 'an unknown ID is not also present');

/** `presence/{vg}.json` (spec 10.2). A `not-in-sources` kind has no key. */
export const PresenceRosterSchema = z.object({
  formes: KindRosterSchema.optional(),
  moves: KindRosterSchema.optional(),
  abilities: KindRosterSchema.optional(),
  items: KindRosterSchema.optional(),
}).strict();

export const VersionGroupSchema = z.object({
  ...slugBase,
  generation: Gen,
  region: Id.optional(),
  versions: z.array(Id).min(1),
  expansionOf: Id.optional(),
  pokedexes: z.array(Id),
  pokedexCoverage: z.enum(['present', 'no-dex', 'not-in-sources']),
  mechanics: MechanicsSchema,
  presenceCoverage: PresenceCoverageSchema,
  granularity: z.record(z.string().regex(/^((move|forme|species|type|ability|item)\.[a-zA-Z]+|presence\.(formes|moves|abilities|items))$/), z.literal('version-group')),
}).strict();

export const GenerationSchema = z.object({ id: Gen, name: Name, versionGroups: z.array(Id).min(1) }).strict();

export const PokedexSchema = z.object({
  ...base,
  introducedIn: orMissing(Gen),
  region: Id.optional(),
  versionGroups: z.array(Id),
  isMainSeries: z.boolean(),
  entries: z.array(z.object({ species: Id, number: z.number().int().min(0) }).strict()),
}).strict();

export const GrowthRateSchema = z.object({ ...slugBase }).strict();
export const EggGroupSchema = z.object({ id: Id, name: Name, sourceIds: SourceIdsSchema }).strict();

export type Location = z.infer<typeof LocationSchema>;
export type LocationArea = z.infer<typeof LocationAreaSchema>;
export type Encounter = z.infer<typeof EncounterSchema>;
export type FormeEncounter = z.infer<typeof FormeEncounterSchema>;
export type WildLevel = z.infer<typeof WildLevelSchema>;
export type WildZone = z.infer<typeof WildZoneSchema>;
export type Drop = z.infer<typeof DropSchema>;
export type DropTier = z.infer<typeof DropTierSchema>;
export type WildPlace = z.infer<typeof WildPlaceSchema>;
export type SpecialEncounter = z.infer<typeof SpecialEncounterSchema>;
export type Raid = z.infer<typeof RaidSchema>;
export type EventOutbreak = z.infer<typeof EventOutbreakSchema>;
export type Game = z.infer<typeof GameSchema>;
export type VersionGroup = z.infer<typeof VersionGroupSchema>;
export type PresenceCoverage = z.infer<typeof PresenceCoverageSchema>;
export type Generation = z.infer<typeof GenerationSchema>;
export type Pokedex = z.infer<typeof PokedexSchema>;
