import type { EncounterCondition, EncounterMethod } from './generated/encounters.js';

/** IDs are plain aliases: no brands, no literal unions. An ID matches `^[a-z0-9]+(-[a-z0-9]+)*$`. */
export type SpeciesId = string;
export type FormeId = string;
export type AppearanceId = string;
export type MoveId = string;
export type AbilityId = string;
export type ItemId = string;
export type TypeId = string;
export type NatureId = string;
export type GameId = string;
export type VersionGroupId = string;
export type PokedexId = string;
export type LocationId = string;
export type LocationAreaId = string;
export type RegionId = string;

export type DeepReadonly<T> = T extends readonly unknown[]
  ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
  : T extends object
    ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
    : T;

export type NonEmptyArray<T> = readonly [T, ...T[]];

export type Generation = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Availability = 'standard' | 'past' | 'future' | 'lgpe' | 'unobtainable';
export type Stat = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
export type StatTable = Record<Stat, number>;
export type Gender = 'M' | 'F';
export type SpeciesTag = 'legendary' | 'mythical' | 'baby' | 'ultra-beast' | 'paradox' | 'starter';
export type FormeKind = 'default' | 'regional' | 'gender' | 'mega' | 'primal' | 'gmax' | 'totem' | 'transformation' | 'alternate';
export type LearnMethod = 'level-up' | 'machine' | 'tutor' | 'egg' | 'reminder' | 'form-change' | 'train' | 'xd-purification' | 'zygarde-cube' | 'light-ball-egg' | 'stadium-surfing-pikachu';
export type SpriteVariant = 'front' | 'front-shiny' | 'front-female' | 'front-shiny-female' | 'back' | 'back-shiny' | 'back-female' | 'back-shiny-female';
export type EncounterCoverage = 'none' | 'partial' | 'present';

export interface SourceIds {
  showdown?: string;
  pokeapi?: string;
}

/** Fields every keyed record carries. */
interface Keyed {
  id: string;
  name: string;
  sourceIds: SourceIds;
}

export interface Appearance {
  id: AppearanceId;
  name: string;
  sourceIds: SourceIds;
}

export interface FormeTrigger {
  items?: ItemId[];
  ability?: AbilityId;
  move?: MoveId;
  teraType?: TypeId;
  condition?: 'gigantamax' | 'fusion' | 'scripted' | 'costume';
  partner?: FormeId;
}

export interface FormeEvent {
  generation: Generation;
  level: number;
  moves: MoveId[];
  shiny?: 'always' | 'possible';
  gender?: Gender;
  nature?: NatureId;
  abilities?: AbilityId[];
  hiddenAbility?: boolean;
  ivs?: Partial<StatTable>;
  perfectIvs?: number;
  ball?: ItemId;
}

export interface HeldItem {
  item: ItemId;
  game: GameId;
  rarity: number;
}

/** Sprite set → variant → file stem. */
export type SpriteMap = Record<string, Partial<Record<SpriteVariant, string>>>;

export interface Forme extends Keyed {
  introducedIn: Generation;
  species: SpeciesId;
  formeName: string;
  kind: FormeKind;
  region?: RegionId;
  types: TypeId[];
  baseStats: StatTable;
  abilities: { '0': AbilityId; '1'?: AbilityId; H?: AbilityId; S?: AbilityId };
  weight?: number;
  height?: number;
  evYield?: Partial<StatTable>;
  baseExperience?: number;
  availability: Availability;
  changesFrom?: FormeId;
  revertsTo?: FormeId[];
  fixedGender?: Gender;
  trigger?: FormeTrigger;
  fixedMaxHp?: number;
  learnsetFrom?: FormeId[];
  events?: FormeEvent[];
  heldItems?: HeldItem[];
  appearances?: Appearance[];
  defaultAppearance?: AppearanceId;
  sprites?: SpriteMap;
}

export interface Species extends Keyed {
  introducedIn: Generation;
  num: number;
  category: string;
  catchRate: number;
  baseFriendship: number;
  growthRate: string;
  eggGroups: string[];
  hatchCycles: number;
  genderRatio: 'genderless' | { female: number };
  color: string;
  shape: string;
  formes: FormeId[];
  tags?: SpeciesTag[];
}

export type MoveCategory = 'physical' | 'special' | 'status';
export type Fraction = [number, number];

export interface Move extends Keyed {
  introducedIn: Generation;
  num: number;
  availability: Availability;
  type: TypeId;
  category: MoveCategory;
  power?: number;
  accuracy: number | 'always';
  pp: number;
  priority: number;
  target: string;
  critRatio?: number;
  flags: string[];
  gimmick?: 'z' | 'max';
  effect?: string;
  shortEffect?: string;
  statChanges?: { stat: Stat | 'accuracy' | 'evasion'; stages: number; target: 'user' | 'target'; chance?: number }[];
  ailments?: { status?: string; volatile?: string; target: 'user' | 'target'; chance?: number }[];
  drain?: Fraction;
  recoil?: Fraction;
  heal?: Fraction;
  multihit?: number | [number, number];
  ohko?: boolean;
  zMove?: { power?: number; boost?: Record<string, number>; effect?: string };
  maxMove?: { power?: number; move: MoveId };
  zCrystal?: ItemId;
  gmaxForme?: FormeId;
}

export interface Ability extends Keyed {
  introducedIn: Generation;
  num: number;
  availability: Availability;
  effect?: string;
  shortEffect?: string;
  flags: string[];
}

export interface PokemonType extends Keyed {
  introducedIn: Generation;
  /** Damage taken from each attacking type, as a multiplier. */
  damageTaken: Record<TypeId, number>;
}

export interface Nature extends Keyed {
  introducedIn: Generation;
  increased?: Stat;
  decreased?: Stat;
}

export interface Item extends Keyed {
  name: string;
  introducedIn?: Generation;
  category: string;
  pocket: string;
  availability?: Availability;
  effect?: string;
  shortEffect?: string;
  fling?: { power: number; status?: string; volatileStatus?: string };
  naturalGift?: { power: number; type: TypeId };
  type?: TypeId;
  users?: FormeId[];
  attributes?: string[];
  sprites?: { default: string };
}

export interface Pokedex extends Keyed {
  introducedIn?: Generation;
  region?: RegionId;
  versionGroups: VersionGroupId[];
  isMainSeries: boolean;
  entries: { species: SpeciesId; number: number }[];
}

export interface Location extends Keyed {
  region?: RegionId;
  areas: LocationAreaId[];
}

export interface Encounter {
  version: GameId;
  forme: FormeId;
  appearance?: AppearanceId;
  method: EncounterMethod;
  conditions: EncounterCondition[];
  minLevel: number;
  maxLevel: number;
  rate: number;
}

/** A row of `indexes/forme-encounters/{formeId}.json`. */
export interface FormeEncounter extends Encounter {
  area: LocationAreaId;
  location: LocationId;
}

export interface LocationArea extends Keyed {
  location: LocationId;
  encounters: Encounter[];
}

export interface Game extends Keyed {
  versionGroup: VersionGroupId;
  encounterCoverage: { status: EncounterCoverage; notes?: { note: string; cite: string }[] };
}

export interface VersionGroup extends Keyed {
  generation: Generation;
  region?: RegionId;
  versions: GameId[];
  pokedexes: PokedexId[];
  pokedexCoverage: 'present' | 'no-dex' | 'not-in-sources';
}

export interface GenerationRecord {
  id: Generation;
  name: string;
  versionGroups: VersionGroupId[];
}

export interface LearnMethodRecord {
  id: LearnMethod;
  name: string;
}

export interface Meta {
  schemaVersion: number;
  dataVersion: string;
  generatedAt: string;
  sources: { pkmn: Record<string, string>; pokeapi: string; sprites?: string };
  counts: Record<string, number>;
}

export type Condition =
  | { kind: 'level' | 'friendship' | 'affection' | 'beauty' | 'steps' | 'damageTaken'; min: number }
  | { kind: 'timeOfDay'; values: ('day' | 'night' | 'dusk')[] }
  | { kind: 'fullMoon' | 'overworldRain' | 'upsideDown' | 'multiplayer' }
  | { kind: 'gender'; value: Gender }
  | { kind: 'heldItem' | 'useItem'; item: ItemId }
  | { kind: 'knowsMove'; move: MoveId }
  | { kind: 'knowsMoveType' | 'partyType'; type: TypeId }
  | { kind: 'location'; location: LocationId }
  | { kind: 'nearRock'; rock: 'moss' | 'ice' }
  | { kind: 'region'; region: RegionId }
  | { kind: 'partySpecies' | 'tradePartner'; species: SpeciesId }
  | { kind: 'relativeStats'; value: 'atk>def' | 'atk=def' | 'atk<def' }
  | { kind: 'moveUsed'; move: MoveId; times: number }
  | { kind: 'criticalHits'; count: number }
  | { kind: 'defeatedLeaders' | 'candy'; species: SpeciesId; count: number }
  | { kind: 'itemCount'; item: ItemId; count: number }
  | { kind: 'nature'; values: NatureId[] }
  | { kind: 'ability'; ability: AbilityId }
  | { kind: 'individualChance'; percent: number }
  | { kind: 'spin'; direction?: 'clockwise' | 'counterclockwise'; minSeconds?: number; belowSeconds?: number };

export type EvolutionEvent = 'level-up' | 'trade' | 'use-item' | 'shed' | 'spin' | 'tower-of-darkness' | 'tower-of-waters' | 'three-critical-hits' | 'take-damage' | 'in-battle-level-up' | 'agile-style-move' | 'strong-style-move' | 'recoil-damage' | 'use-move' | 'three-defeated-bisharp' | 'gimmighoul-coins' | 'meltan-candies';

export interface EvolutionMethod {
  event: EvolutionEvent;
  conditions: Condition[];
  versionGroups: VersionGroupId[];
  current: boolean;
}

export interface EvolutionEndpoint {
  forme: FormeId;
  appearance?: AppearanceId;
}

export interface Evolution {
  from: EvolutionEndpoint;
  to: EvolutionEndpoint;
  methods: EvolutionMethod[];
}

export interface EvolutionChain {
  id: SpeciesId;
  species: SpeciesId[];
  babyTriggerItem?: ItemId;
  evolutions: Evolution[];
}

/** A learn record as `learnsets.get` returns it. */
export interface LearnRecord {
  move: MoveId;
  method: LearnMethod;
  level?: number;
  order?: number;
  enhancementLevel?: number;
  /** The machine item, joined from `machines.json` for method `machine`. */
  machine?: ItemId;
  /** Ancestor formes that learn the move by this method in the group, nearest stage first. Added by `includePrevoEggMoves`. */
  fromPrevo?: FormeId[];
}

export interface EventLearnRecord {
  move: MoveId;
  method: 'event';
  event: { forme: FormeId; index: number };
  generation: Generation;
}

export interface Learnset {
  forme: FormeId;
  /** `null` only when no group outside Champions has data. */
  versionGroup: VersionGroupId | null;
  borrowedFrom?: FormeId[];
  records: (LearnRecord | EventLearnRecord)[];
}

export interface MoveLearners {
  versionGroup: VersionGroupId | null;
  formes: Record<string, FormeId[]>;
  events?: { forme: FormeId; index: number }[];
}

export interface EncounterBlock {
  game: GameId;
  coverage: EncounterCoverage;
  notes?: { note: string; cite: string }[];
  encounters: FormeEncounter[];
}

/** An encounter block of `encounters.forSpecies`: each row names its forme. */
export type SpeciesEncounterBlock = EncounterBlock;

export type SpriteSubject = FormeId | { forme: FormeId; appearance: AppearanceId } | { item: ItemId };
export type SpriteRequest = { set: string; variant: SpriteVariant };
export interface SpriteUrl extends SpriteRequest {
  url: string;
}
export interface ItemSpriteUrl {
  url: string;
}

export interface FormeRef {
  forme: FormeId;
  appearance?: AppearanceId;
}

/** `species/{speciesId}.json`: the species with all its formes embedded. */
export interface SpeciesFile {
  species: Species;
  formes: Forme[];
}
