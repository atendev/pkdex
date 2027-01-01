import type { EvolutionStatus } from './evolutionStatus.js';
import type { Filter } from './filters.js';
import type { Missing, OVERLAY_ONLY_PLACES } from './missing.js';
import type {
  Ability, AbilityId, AppearanceId, Appearance, Availability, DeepReadonly, Drop, DropTier, EncounterBlock, EvolutionChain, Evolution, EvolutionMethod, FormeId,FormeKind, FormeRef, Forme, Game, GameId,
  GenerationRecord, Generation, Item, ItemId, ItemSpriteUrl, LearnMethod, LearnMethodRecord, Learnset, Location, LocationArea, LocationAreaId, LocationId, Meta, Move, MoveCategory,
  MoveId, MoveLearners, NatureId, Nature, NonEmptyArray, Pokedex, PokedexId, PokemonType, RegionId, Species, SpeciesId, Habitat, SpeciesTag, SpriteRequest, SpriteSubject, SpriteUrl, StatRules, BattleRules, Cooking, Eateries, PokePelago, SideFeatures, BattleFacility, BattleFacilityIndexRow, TrainerBattle, TrainerBattleIndexRow, Shop, ShopIndexRow, ItemPickup, StatusCondition, StatusConditionId, EffortLevelRules, EffortLevelSetId, Contests, FarmHarvest, ConquestAbility, ConquestEpisode, ConquestEpisodeId, ConquestKingdom, ConquestKingdomId, ConquestMove, ConquestMoveDisplacement, ConquestMoveEffect, ConquestMoveRange, ConquestSkill, ConquestSkillId, ConquestSpecies, ConquestSpeciesRow, ConquestWarrior, ConquestWarriorId, ConquestWarriorRow,
  TypeId, VersionGroup, VersionGroupId, SourceIds, Fraction,
  AbilityRatingsFile, CapTiersFile, CompetitiveRuleset, FormatsFile, TierFile,
  RandomBattleDraftFile, RandomBattleFactoryFile, RandomBattleFactoryKind, RandomBattleFile, RandomBattleKind, RandomBattlePoolFile, RandomBattlePoolKind, RandomBattleRuleset,
  CapSpecies, CapForme, CapMove, CapAbility, CapItem, CapEvolution, CapEvolutionChain, SpecialEntry, SpecialEncounter, Raid, EventOutbreak, UndergroundLevel,
} from './records.js';

export interface CallOptions {
  /** An abort rejects this call with the signal's reason and never cancels a load other callers share. */
  signal?: AbortSignal;
}

/** Exactly one source key. */
export type SourceQuery = { showdown: string; pokeapi?: never } | { pokeapi: string; showdown?: never };

interface Head {
  id: string;
  name: string;
  sourceIds: SourceIds;
}

export interface SpeciesRow extends Head { num: number; introducedIn: Generation; formes: FormeId[]; tags?: SpeciesTag[]; habitat?: Habitat }
export interface FormeRow extends Head { species: SpeciesId; introducedIn: Generation; kind: FormeKind; battleOnly: boolean; types: TypeId[]; abilities: AbilityId[]; availability: Availability; region?: RegionId; appearances?: { id: AppearanceId; sourceIds: SourceIds }[] }
/** `pp` and `flags` hold a `no-source` marker on the Shadow moves. Test them with `isMissing()`. */
export interface MoveRow extends Head { introducedIn: Generation; type: TypeId; category: MoveCategory; power?: number; accuracy: number | 'always'; pp: number | Missing; flags: string[] | Missing; gimmick?: 'z' | 'max' }
/** `name` and `introducedIn` hold a `no-source` marker for the items with a known hole. Test them with `isMissing()`. */
export interface ItemRow extends Omit<Head, 'name'> { name: string | Missing; category: string; pocket: string; attributes?: string[]; availability?: Availability; introducedIn: Generation | Missing }
export interface AbilityRow extends Head { introducedIn: Generation; flags: string[] }
export interface PokedexRow extends Head { region?: RegionId; versionGroups: VersionGroupId[] }
export interface LocationRow extends Head { region?: RegionId }
export interface LocationAreaRow extends Head { location: LocationId }

type Rows<Row> = Promise<readonly DeepReadonly<Row>[]>;

/** A type with an index: `get`, filtered `list` and `bySource`. */
export interface Lookup<Rec, Row, Id extends string = string> {
  /** `undefined` for a string that is neither a current ID nor a renamed one. A renamed ID resolves to the current record. */
  get(id: Id, options?: CallOptions): Promise<DeepReadonly<Rec> | undefined>;
  /** Index rows in index order. Filters run on index fields only. */
  list(filter?: Filter<Row>, options?: CallOptions): Rows<Row>;
  /** Canonical IDs in index order, `[]` when nothing matches. An array because a crosswalk `split` shares one source ID. */
  bySource(source: SourceQuery, options?: CallOptions): Promise<readonly Id[]>;
}

/** A small closed set, read from the data tree. `list` takes no filter. */
export interface ClosedSet<Rec, Id extends string | number = string> {
  get(id: Id, options?: CallOptions): Promise<DeepReadonly<Rec> | undefined>;
  list(options?: CallOptions): Promise<readonly DeepReadonly<Rec>[]>;
}

export interface SourcedSet<Rec, Id extends string = string> extends ClosedSet<Rec, Id> {
  bySource(source: SourceQuery, options?: CallOptions): Promise<readonly Id[]>;
}

export interface LearnsetOptions extends CallOptions {
  /** One method, several (any of), or `{ not }`. `event` needs `includeEvents`. */
  method?: LearnMethod | 'event' | NonEmptyArray<LearnMethod | 'event'> | { not: LearnMethod | 'event' | NonEmptyArray<LearnMethod | 'event'> };
  includeEvents?: boolean;
  includePrevoEggMoves?: boolean;
}

export interface CapLearnsetOptions extends LearnsetOptions {
  /** The version group to read. Without it, the default order picks one, newest data first. */
  versionGroup?: VersionGroupId;
}

export interface LearnersOptions extends CallOptions {
  method?: LearnMethod | NonEmptyArray<LearnMethod>;
  includeEvents?: boolean;
}

/** An appearance named as the pair, never a joined string. */
export interface AppearanceRef {
  forme: FormeId;
  appearance: AppearanceId;
}

export interface FormesNamespace extends Omit<Lookup<Forme, FormeRow, FormeId>, 'bySource'> {
  /**
   * References in index order, `[]` when nothing matches. A forme whose source ID matches comes as its ID and an appearance as its pair, with a forme's own entry first.
   * The default appearance shares its forme's Showdown ID, so that ID gives both.
   */
  bySource(source: SourceQuery, options?: CallOptions): Promise<readonly (FormeId | AppearanceRef)[]>;
  /** The species ID of a forme, or `undefined`. */
  species(formeId: FormeId, options?: CallOptions): Promise<SpeciesId | undefined>;
  /** One appearance of a forme. Always the pair, never a joined string. */
  appearance(formeId: FormeId, appearanceId: AppearanceId, options?: CallOptions): Promise<DeepReadonly<Appearance> | undefined>;
}

export interface PokedexesNamespace extends Lookup<Pokedex, PokedexRow, PokedexId> {
  /** `[{ pokedex, number }]` with `national` first and the other dexes after it in index order, or `undefined` for an unknown species. */
  forSpecies(speciesId: SpeciesId, options?: CallOptions): Promise<readonly { pokedex: PokedexId; number: number }[] | undefined>;
}

export interface MovesNamespace extends Lookup<Move, MoveRow, MoveId> {
  /** Who learns a move, by method. `undefined` for an unknown move. */
  learners(moveId: MoveId, options?: LearnersOptions): Promise<DeepReadonly<MoveLearners> | undefined>;
}

/** A forme that holds an item in a game, with the percent chance. */
export interface ItemHolder {
  forme: FormeId;
  game: GameId;
  rarity: number;
}

export interface ItemsNamespace extends Lookup<Item, ItemRow, ItemId> {
  /** The wild holders of an item. On a view, only in the view's games. `[]` for none, `undefined` for an unknown item. */
  heldBy(itemId: ItemId, options?: CallOptions): Promise<readonly DeepReadonly<ItemHolder>[] | undefined>;
  /**
   * Where the item lies on the ground, by game and location. Gifts, purchases and berry trees are not rows, and a game without rows may still have the item lying somewhere.
   * On a view, only in the view's games. `[]` for none, `undefined` for an unknown item.
   */
  pickups(itemId: ItemId, options?: CallOptions): Promise<readonly DeepReadonly<ItemPickup>[] | undefined>;
}

export interface LearnsetsNamespace {
  /** `undefined` for an unknown forme. */
  get(formeId: FormeId, options?: LearnsetOptions): Promise<DeepReadonly<Learnset> | undefined>;
  /** The version groups where the forme owns or borrows data. A DLC group is never listed, though `get` answers for it. `undefined` for an unknown forme. */
  versionGroups(formeId: FormeId, options?: CallOptions): Promise<readonly VersionGroupId[] | undefined>;
}

export interface CapLearnsetsNamespace extends LearnsetsNamespace {
  /** `undefined` for an unknown forme. An unknown `versionGroup` is `bad-argument`. */
  get(formeId: FormeId, options?: CapLearnsetOptions): Promise<DeepReadonly<Learnset> | undefined>;
}

export interface LocationsNamespace extends Lookup<Location, LocationRow, LocationId> {
  /** The levels of the Grand Underground's wild Pokémon by badges earned, the same in every cave. */
  undergroundLevels(options?: CallOptions): Promise<readonly DeepReadonly<UndergroundLevel>[]>;
}

export interface EncountersNamespace {
  /** One block per game in `games.json` order. On a view, only the view's games. `undefined` for an unknown forme. */
  forForme(formeId: FormeId, options?: CallOptions): Promise<readonly DeepReadonly<EncounterBlock>[] | undefined>;
  /** The formes' blocks merged per game. Each encounter names its forme. `undefined` for an unknown species. */
  forSpecies(speciesId: SpeciesId, options?: CallOptions): Promise<readonly DeepReadonly<EncounterBlock>[] | undefined>;
  /**
   * The raids that offer the forme: Scarlet and Violet's Tera raids, and Sword and Shield's Max Raid dens, event dens, Crystal dens and Dynamax Adventures. A view gives
   * the rows of its games. `undefined` for an unknown forme.
   */
  raids(formeId: FormeId, options?: CallOptions): Promise<readonly DeepReadonly<Raid>[] | undefined>;
  /** The event mass outbreaks of the forme in Scarlet and Violet. A view gives the rows of its games. `undefined` for an unknown forme. */
  outbreaks(formeId: FormeId, options?: CallOptions): Promise<readonly DeepReadonly<EventOutbreak>[] | undefined>;
  /**
   * The one-time Pokémon of a forme: gifts, Eggs, trades and fixed encounters. They overlap PokeAPI's encounter rows and some of `Forme.events`, so do not add them up.
   * On a view, only in the view's games. `[]` for a forme with none, `undefined` for an unknown forme.
   */
  special(formeId: FormeId, options?: CallOptions): Promise<readonly DeepReadonly<SpecialEncounter>[] | undefined>;
}

export interface DropsNamespace {
  /** The item drops of a forme in Legends: Arceus, which are not held items. On a view, only in the view's games. `[]` for a forme with none, `undefined` for an unknown forme. */
  forForme(formeId: FormeId, options?: CallOptions): Promise<readonly DeepReadonly<Drop>[] | undefined>;
  /** The drops of all the formes of a species. Each row names its forme. `undefined` for an unknown species. */
  forSpecies(speciesId: SpeciesId, options?: CallOptions): Promise<readonly DeepReadonly<Drop>[] | undefined>;
  /** The level tiers: items any Pokémon of at least a level drops, whatever its species. On a view, only in the view's games. */
  levelTiers(options?: CallOptions): Promise<readonly DeepReadonly<DropTier>[]>;
}

export interface SpritesNamespace {
  /** `undefined` when the stem is absent. An item has one sprite, so it takes no set or variant. */
  url(subject: { item: ItemId }, options?: CallOptions): Promise<ItemSpriteUrl | undefined>;
  url(subject: FormeId | { forme: FormeId; appearance: AppearanceId }, request: SpriteRequest, options?: CallOptions): Promise<SpriteUrl | undefined>;
  /** The first present entry of a caller-ordered list, with its set and variant. */
  first(subject: FormeId | { forme: FormeId; appearance: AppearanceId }, requests: NonEmptyArray<SpriteRequest>, options?: CallOptions): Promise<SpriteUrl | undefined>;
  /** Every present entry. */
  list(subject: SpriteSubject, options?: CallOptions): Promise<readonly (SpriteUrl | ItemSpriteUrl)[]>;
}

export interface EvolutionNamespace {
  /** The chain of a species. `undefined` for an unknown species. */
  chain(speciesId: SpeciesId, options?: CallOptions): Promise<DeepReadonly<EvolutionChain> | undefined>;
  /** Edges that start at a forme. `[]` for none, `undefined` for an unknown forme. */
  evolvesInto(forme: FormeId | FormeRef, options?: CallOptions): Promise<readonly DeepReadonly<Evolution>[] | undefined>;
  /** Edges that end at a forme. */
  evolvesFrom(forme: FormeId | FormeRef, options?: CallOptions): Promise<readonly DeepReadonly<Evolution>[] | undefined>;
}

export interface CapEvolutionNamespace {
  chain(speciesId: SpeciesId, options?: CallOptions): Promise<DeepReadonly<CapEvolutionChain> | undefined>;
  evolvesInto(forme: FormeId | FormeRef, options?: CallOptions): Promise<readonly DeepReadonly<CapEvolution>[] | undefined>;
  evolvesFrom(forme: FormeId | FormeRef, options?: CallOptions): Promise<readonly DeepReadonly<CapEvolution>[] | undefined>;
}

/** Index row of `dex.cap.species`. */
export type CapSpeciesRow = Omit<SpeciesRow, 'tags' | 'habitat'>;
/** Index row of `dex.cap.formes`. */
export type CapFormeRow = Omit<FormeRow, 'availability' | 'battleOnly' | 'region' | 'appearances'>;
export type CapMoveRow = Omit<MoveRow, 'introducedIn'>;
export type CapAbilityRow = Omit<AbilityRow, 'introducedIn'>;
export interface CapItemRow extends Head { introducedIn: Generation }

/** The sets Showdown's random formats use. A ruleset and kind with no file gives `undefined`. */
export interface RandomBattles {
  (ruleset: RandomBattleRuleset, kind: RandomBattlePoolKind, options?: CallOptions): Promise<DeepReadonly<RandomBattlePoolFile> | undefined>;
  (ruleset: RandomBattleRuleset, kind: RandomBattleFactoryKind, options?: CallOptions): Promise<DeepReadonly<RandomBattleFactoryFile> | undefined>;
  (ruleset: RandomBattleRuleset, kind: 'draft-factory', options?: CallOptions): Promise<DeepReadonly<RandomBattleDraftFile> | undefined>;
  (ruleset: RandomBattleRuleset, kind: RandomBattleKind, options?: CallOptions): Promise<DeepReadonly<RandomBattleFile> | undefined>;
}

/** Showdown's tiers, formats and ability ratings. They are dated opinion, apart from every record, and on the dex only. */
export interface CompetitiveNamespace {
  randomBattles: RandomBattles;
  tiers(ruleset: CompetitiveRuleset, options?: CallOptions): Promise<DeepReadonly<TierFile> | undefined>;
  formats(options?: CallOptions): Promise<DeepReadonly<FormatsFile>>;
  abilityRatings(options?: CallOptions): Promise<DeepReadonly<AbilityRatingsFile>>;
}

/** Smogon's fan-made Create-A-Pokémon entries. No ordinary lookup, list or index holds them. */
export interface CapNamespace {
  species: Lookup<CapSpecies, CapSpeciesRow, SpeciesId>;
  formes: Lookup<CapForme, CapFormeRow, FormeId> & Pick<FormesNamespace, 'species'>;
  moves: Lookup<CapMove, CapMoveRow, MoveId>;
  abilities: Lookup<CapAbility, CapAbilityRow, AbilityId>;
  items: Lookup<CapItem, CapItemRow, ItemId>;
  learnsets: CapLearnsetsNamespace;
  evolution: CapEvolutionNamespace;
  tiers(options?: CallOptions): Promise<DeepReadonly<CapTiersFile>>;
  randomBattles: RandomBattles;
}

export interface SpecialRow extends Head { num: number; kind: 'pokestar' | 'glitch'; types: TypeId[]; versionGroups: VersionGroupId[]; formeOf?: string }

export interface MachinesNamespace {
  /** The machine item for a move in the view's version group. */
  get(moveId: MoveId, options?: CallOptions): Promise<ItemId | undefined>;
}

/** One game, as `dex.at` takes it. */
export interface GameQuery {
  game: GameId;
}

/** The version group a view answers as of. */
export interface ViewVersionGroup extends Pick<VersionGroup, 'id' | 'generation' | 'mechanics' | 'presenceCoverage' | 'granularity'> {
  /** The games the view answers for: the group's games, or the one game asked for. */
  games: GameId[];
}

/** The presence of an entity that has values in a view. `unknown` means no source says whether it is there, and its values resolve like any other. */
export type ViewPresence = 'present' | 'unknown';

interface InView {
  presence: ViewPresence;
  /** Set when the entity is there and `@pkmn` labels it Unobtainable for the group. It is that label, not a claim that no way to get it exists. */
  unobtainable?: true;
}

/** The record whose overlays a record or index row reads. */
type OverlayRecord<T> = T extends { type: 'shadow' }
  ? 'ShadowMove'
  : T extends { pp: unknown; accuracy: unknown }
    ? 'Move'
    : T extends { species: unknown; kind: unknown }
      ? 'Forme'
      : T extends { eggGroups: unknown }
        ? 'Species'
        : T extends { damageTaken: unknown }
          ? 'PokemonType'
          : never;

type OverlayPlaces<R extends keyof typeof OVERLAY_ONLY_PLACES> = R extends unknown ? (typeof OVERLAY_ONLY_PLACES)[R][number] : never;

type MarkedKeys<V, Keys> = [Keys] extends [never]
  ? V
  : V extends readonly unknown[]
    ? V
    : V extends object
      ? { [K in keyof V]: K extends Keys ? V[K] | Missing : V[K] }
      : V;

type MarkedField<V, Name extends string, Places> =
  | MarkedKeys<V, Places extends `${Name}.${infer Key}` ? Key : never>
  | (Name extends Places ? Missing : never);

type AsOfFields<T, Places> = { [K in keyof T as K extends 'history' ? never : K]: MarkedField<T[K], K & string, Places> };

/**
 * A record or index row as of a view's group, without `history`. A field is `T | Missing` only where a view can hold a marker:
 * where the record type lists it, where only a group overlay fills it, and `heldItems`. Test those with `isMissing()`.
 */
export type ViewRow<Row> = Row extends unknown
  ? AsOfFields<Row, OverlayPlaces<OverlayRecord<Row>> | (OverlayRecord<Row> extends 'Forme' ? 'heldItems' : never)> & InView
  : never;

/** What `get` returns in a view, discriminated on `presence`. An `absent` or `future` entity has no values, so check `presence` before reading them. */
export type AsOf<Rec> = Rec extends { id: unknown; name: unknown }
  ? ViewRow<Rec> | { id: Rec['id']; name: Rec['name']; presence: 'absent' } | { id: Rec['id']; name: Rec['name']; presence: 'future' }
  : never;

/** A type with an index, as of a view's group. */
export interface ViewLookup<Rec, Row, Id extends string = string> {
  /** The matching IDs that are present or unknown in the group, in index order. */
  bySource(source: SourceQuery, options?: CallOptions): Promise<readonly Id[]>;
  /** `undefined` for an unknown ID. A renamed ID resolves to the current record. */
  get(id: Id, options?: CallOptions): Promise<DeepReadonly<AsOf<Rec>> | undefined>;
  /** The present and unknown rows in index order. Filters run on the row as of the group, and a missing marker matches only `{ not }`. */
  list(filter?: Filter<Omit<Row, 'availability'> & InView>, options?: CallOptions): Rows<ViewRow<Row>>;
}

/** A small closed set, as of a view's group. `list` holds the present and unknown records. */
export interface ViewClosedSet<Rec, Id extends string = string> {
  get(id: Id, options?: CallOptions): Promise<DeepReadonly<AsOf<Rec>> | undefined>;
  list(options?: CallOptions): Rows<ViewRow<Rec>>;
  /** The matching IDs that are present or unknown in the group. */
  bySource(source: SourceQuery, options?: CallOptions): Promise<readonly Id[]>;
}

/** Appearances carry no presence of their own, so an appearance reads with its forme's. */
export type AsOfAppearance =
  | (Appearance & InView)
  | { id: AppearanceId; name: string; presence: 'absent' }
  | { id: AppearanceId; name: string; presence: 'future' };

export interface ViewFormesNamespace extends Omit<ViewLookup<Forme, FormeRow, FormeId>, 'bySource'>, Pick<FormesNamespace, 'bySource' | 'species'> {
  /** One appearance of a forme, with the forme's presence. `undefined` for an unknown forme or appearance. */
  appearance(formeId: FormeId, appearanceId: AppearanceId, options?: CallOptions): Promise<DeepReadonly<AsOfAppearance> | undefined>;
}

/**
 * The Pokédexes as of a view's group. A dex is `present` when the group's `pokedexes` lists it, so a DLC group has its own dexes and not
 * those of the group it expands. `national` is listed by no group: it is `unknown`, or `absent` where the group has no Pokédex, and its
 * `entries` leave out `future` species. A regional dex keeps its entries and `versionGroups` as the dataset states them.
 */
export interface ViewPokedexesNamespace extends ViewLookup<Pokedex, PokedexRow, PokedexId> {
  /**
   * `[{ pokedex, number }]` from the present and unknown dexes whose entries in this view name the species, `national` first.
   * `[]` for none and for a species from a later generation, `undefined` for an unknown species.
   */
  forSpecies: PokedexesNamespace['forSpecies'];
}

/** An evolution method as of a view's group. `recorded` false means no source speaks, never that the method fails. */
export type ViewEvolutionMethod = Omit<EvolutionMethod, 'recordedIn'> & { recorded: boolean };

/** An evolution edge as of a view's group. */
export type ViewEvolution = Omit<Evolution, 'methods' | 'absentIn'> & { status: EvolutionStatus; methods: ViewEvolutionMethod[] };

export type ViewEvolutionChain = Omit<EvolutionChain, 'evolutions'> & { evolutions: ViewEvolution[] };

export interface ViewEvolutionNamespace {
  /** The chain of a species with every edge, absent ones included. `undefined` for an unknown species. */
  chain(speciesId: SpeciesId, options?: CallOptions): Promise<DeepReadonly<ViewEvolutionChain> | undefined>;
  /** Edges that start at a forme, absent ones left out. `undefined` for an unknown forme. */
  evolvesInto(forme: FormeId | FormeRef, options?: CallOptions): Promise<readonly DeepReadonly<ViewEvolution>[] | undefined>;
  /** Edges that end at a forme, absent ones left out. */
  evolvesFrom(forme: FormeId | FormeRef, options?: CallOptions): Promise<readonly DeepReadonly<ViewEvolution>[] | undefined>;
}

/** The dex as of one version group or one game. An unknown option key, `versionGroup` and `game` included, is `bad-argument`. */
export interface View {
  readonly versionGroup: DeepReadonly<ViewVersionGroup>;
  species: ViewLookup<Species, SpeciesRow, SpeciesId>;
  /** `heldItems` holds the rows of the view's games, or a missing marker where no game lists held items. */
  formes: ViewFormesNamespace;
  moves: ViewLookup<Move, MoveRow, MoveId> & Pick<MovesNamespace, 'learners'>;
  items: ViewLookup<Item, ItemRow, ItemId> & Pick<ItemsNamespace, 'heldBy' | 'pickups'>;
  abilities: ViewLookup<Ability, AbilityRow, AbilityId>;
  types: ViewClosedSet<PokemonType, TypeId>;
  natures: ViewClosedSet<Nature, NatureId>;
  pokedexes: ViewPokedexesNamespace;
  /** Not as of the group: no source says which locations a version group has, so every location answers. */
  locations: Dex['locations'];
  /** `get` keeps the encounters of the view's games. `list` and `bySource` are not as of the group. */
  locationAreas: Dex['locationAreas'];
  /** `games`, `versionGroups`, `generations`, `learnMethods`, `statusConditions`, `effortLevels`, `formes.species` and `meta` describe the whole dataset and answer as on the dex. */
  games: Dex['games'];
  versionGroups: Dex['versionGroups'];
  generations: Dex['generations'];
  learnMethods: Dex['learnMethods'];
  statusConditions: Dex['statusConditions'];
  effortLevels: Dex['effortLevels'];
  /** A view of a game other than Legends: Arceus has no harvests. */
  farmHarvests: Dex['farmHarvests'];
  /** A view of a game with no contests gives `undefined`. */
  contests: Dex['contests'];
  cooking: Dex['cooking'];
  eateries: Dex['eateries'];
  pelago: Dex['pelago'];
  refresh: Dex['refresh'];
  amie: Dex['amie'];
  /** The rows that name the view's group. */
  statRules: Dex['statRules'];
  battleRules: Dex['battleRules'];
  trainers: Dex['trainers'];
  shops: Dex['shops'];
  battleFacilities: Dex['battleFacilities'];
  learnsets: LearnsetsNamespace;
  encounters: EncountersNamespace;
  drops: DropsNamespace;
  /** A subject that is absent or future in the group has no sprites. */
  sprites: SpritesNamespace;
  evolution: ViewEvolutionNamespace;
  machines: MachinesNamespace;
  meta: Dex['meta'];
  isId: Dex['isId'];
  clearCache: Dex['clearCache'];
}

export interface ConquestSet<Rec, Id extends string | number, Row = Rec> {
  /** `undefined` for an unknown ID. A renamed species, move or ability ID resolves to the current record. */
  get(id: Id, options?: CallOptions): Promise<DeepReadonly<Rec> | undefined>;
  list(options?: CallOptions): Promise<readonly DeepReadonly<Row>[]>;
}

/** Pokémon Conquest, apart from every other record and outside version groups. */
export interface ConquestNamespace {
  species: ConquestSet<ConquestSpecies, SpeciesId, ConquestSpeciesRow>;
  warriors: ConquestSet<ConquestWarrior, ConquestWarriorId, ConquestWarriorRow>;
  moves: ConquestSet<ConquestMove, MoveId>;
  /** The effect, range and displacement text a move points at by number. */
  effects: ConquestSet<ConquestMoveEffect, number>;
  ranges: ConquestSet<ConquestMoveRange, number>;
  displacements: ConquestSet<ConquestMoveDisplacement, number>;
  abilities: ConquestSet<ConquestAbility, AbilityId>;
  skills: ConquestSet<ConquestSkill, ConquestSkillId>;
  kingdoms: ConquestSet<ConquestKingdom, ConquestKingdomId>;
  episodes: ConquestSet<ConquestEpisode, ConquestEpisodeId>;
}

export interface Dex {
  conquest: ConquestNamespace;
  species: Lookup<Species, SpeciesRow, SpeciesId>;
  formes: FormesNamespace;
  moves: MovesNamespace;
  items: ItemsNamespace;
  abilities: Lookup<Ability, AbilityRow, AbilityId>;
  pokedexes: PokedexesNamespace;
  locations: LocationsNamespace;
  locationAreas: Lookup<LocationArea, LocationAreaRow, LocationAreaId>;
  types: SourcedSet<PokemonType, TypeId>;
  natures: SourcedSet<Nature, NatureId>;
  games: SourcedSet<Game, GameId>;
  versionGroups: SourcedSet<VersionGroup, VersionGroupId>;
  generations: ClosedSet<GenerationRecord, Generation>;
  learnMethods: ClosedSet<LearnMethodRecord, LearnMethod>;
  /** The status conditions and what each does. Each rule names the version groups it holds in. */
  statusConditions: ClosedSet<StatusCondition, StatusConditionId>;
  /** The effort level rules of Legends: Arceus, which replace effort values: the starting level by IV, the Grit items and the stat multiplier of each level. */
  effortLevels: ClosedSet<EffortLevelRules, EffortLevelSetId>;
  /** The harvests of the Legends: Arceus farm. A view of another game has none. */
  farmHarvests: ClosedSet<FarmHarvest>;
  /** `contests.json`: the contest systems with their games, types and effect tables. A view of a game with no contests gives `undefined`. */
  contests: { get(options?: CallOptions): Promise<DeepReadonly<Contests> | undefined> };
  /**
   * `cooking/{food}.json`: `sandwiches`, `curries`, `donuts`, `poffins`, `pokeblocks`, `poke-puffs`, `aprijuice` or `poke-beans`, each read on the first call for it. An unknown food gives `undefined`, and so does a view of a
   * game that the file does not name.
   */
  cooking: { get<F extends keyof Cooking>(food: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<Cooking[F]>> | undefined> };
  /**
   * `eateries/{file}.json`: `paldea-meals`, `lumiose-cafes`, `lumiose-restaurants`, `juice-shoppe`, `alola-food`, `battle-cafe`, `battle-buffet` or `mauville-food-court`, each read on the first call for it. An unknown name gives `undefined`, and so does a view of a
   * game that the file does not name.
   */
  eateries: { get<F extends keyof Eateries>(file: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<Eateries[F]>> | undefined> };
  /** `side-features/poke-pelago.json`, read on the first call. A view of a game without the Poké Pelago gives `undefined`. */
  pelago: { get(options?: CallOptions): Promise<DeepReadonly<PokePelago> | undefined> };
  /**
   * `side-features/{file}.json` of Pokémon Refresh: `pokemon-refresh`, `petting` or `affection-messages`, each read on the first call for it. The last two keep the
   * rows of Sun, Moon, Ultra Sun and Ultra Moon and the rows that name no game. An unknown name gives `undefined`, and so does a view of a game without Refresh.
   */
  refresh: { get<F extends Exclude<keyof SideFeatures, 'poke-pelago' | 'pokemon-amie'>>(file: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<SideFeatures[F]>> | undefined> };
  /**
   * `side-features/{file}.json` of Pokémon-Amie: `pokemon-amie`, `petting` or `affection-messages`, each read on the first call for it. The last two keep the
   * rows of X, Y, Omega Ruby and Alpha Sapphire and the rows that name no game. An unknown name gives `undefined`, and so does a view of a game without Pokémon-Amie.
   */
  amie: { get<F extends Exclude<keyof SideFeatures, 'poke-pelago' | 'pokemon-refresh'>>(file: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<SideFeatures[F]>> | undefined> };
  /** `stat-rules.json`: stat formulas and training rules. A view keeps the rows of its version group. */
  statRules: { get(options?: CallOptions): Promise<DeepReadonly<StatRules> | undefined> };
  /** `battle-rules.json`: the constants of battles, catching, experience and friendship. A view keeps the rows of its version group. */
  battleRules: { get(options?: CallOptions): Promise<DeepReadonly<BattleRules> | undefined> };
  /**
   * `shops/`: what the shops of each game sell, read on the first call. `list` gives each shop without its stock and `get` one shop. A shop table lists what Bulbapedia's
   * page does, so a game without a shop here may still have one. A view gives the shops of its games.
   */
  shops: {
    get(shopId: string, options?: CallOptions): Promise<DeepReadonly<Shop> | undefined>;
    list(options?: CallOptions): Promise<readonly DeepReadonly<ShopIndexRow>[]>;
  };
  /**
   * `trainers/{versionGroupId}/`: the trainer battles of a version group, read on the first call. `list` gives the index rows and `get` one battle with every team.
   * A version group without trainers, and a view of another version group, gives `[]` or `undefined`.
   */
  /**
   * `battle-facilities/{id}.json`: the Pokémon sets a battle facility draws from and who draws from which, read on the first call. `list` gives the index rows and
   * `get` one file. An unknown ID gives `undefined`, and so does a view of a game no facility of the file is in.
   */
  battleFacilities: {
    get(id: string, options?: CallOptions): Promise<DeepReadonly<BattleFacility> | undefined>;
    list(options?: CallOptions): Promise<DeepReadonly<BattleFacilityIndexRow>[]>;
  };
  trainers: {
    get(versionGroup: VersionGroupId, id: string, options?: CallOptions): Promise<DeepReadonly<TrainerBattle> | undefined>;
    list(versionGroup: VersionGroupId, options?: CallOptions): Promise<DeepReadonly<TrainerBattleIndexRow>[]>;
    /** The label of each trainer class. */
    classes(options?: CallOptions): Promise<DeepReadonly<Record<string, string>>>;
  };
  learnsets: LearnsetsNamespace;
  encounters: EncountersNamespace;
  drops: DropsNamespace;
  sprites: SpritesNamespace;
  evolution: EvolutionNamespace;
  cap: CapNamespace;
  competitive: CompetitiveNamespace;
  /** Pokéstar props and MissingNo. No ordinary lookup, list or index holds them. */
  special: Lookup<SpecialEntry, SpecialRow>;
  /** A view as of a version group ID or `{ game }`. An unknown ID is `bad-argument`. */
  at(query: VersionGroupId | GameQuery, options?: CallOptions): Promise<View>;
  /** `meta.json`, which carries `dataVersion` and `schemaVersion`. */
  meta(options?: CallOptions): Promise<DeepReadonly<Meta>>;
  /** Tests the ID pattern without a lookup. */
  isId(value: unknown): value is string;
  /** Drops the parsed-file cache, cached `meta.json` included. In-flight loads finish for their callers but are not stored. */
  clearCache(): void;
}

export type { Fraction };
