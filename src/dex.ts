import type { Filter } from './filters.js';
import type { Missing } from './missing.js';
import type {
  Ability, AbilityId, AppearanceId, Appearance, Availability, DeepReadonly, EncounterBlock, EvolutionChain, Evolution, FormeId, FormeKind, FormeRef, Forme, Game, GameId,
  GenerationRecord, Generation, Item, ItemId, ItemSpriteUrl, LearnMethod, LearnMethodRecord, Learnset, Location, LocationArea, LocationAreaId, LocationId, Meta, Move, MoveCategory,
  MoveId, MoveLearners, NatureId, Nature, NonEmptyArray, Pokedex, PokedexId, PokemonType, RegionId, Species, SpeciesId, SpeciesTag, SpriteRequest, SpriteSubject, SpriteUrl,
  TypeId, VersionGroup, VersionGroupId, SourceIds, Fraction,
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

export interface SpeciesRow extends Head { num: number; introducedIn: Generation; formes: FormeId[]; tags?: SpeciesTag[] }
export interface FormeRow extends Head { species: SpeciesId; kind: FormeKind; battleOnly: boolean; types: TypeId[]; abilities: AbilityId[]; availability: Availability; region?: RegionId; appearances?: { id: AppearanceId; sourceIds: SourceIds }[] }
export interface MoveRow extends Head { type: TypeId; category: MoveCategory; power?: number; accuracy: number | 'always'; pp: number; flags: string[]; gimmick?: 'z' | 'max' }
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
  /** `[{ pokedex, number }]` in index order (`national` first), or `undefined` for an unknown species. */
  forSpecies(speciesId: SpeciesId, options?: CallOptions): Promise<readonly { pokedex: PokedexId; number: number }[] | undefined>;
}

export interface MovesNamespace extends Lookup<Move, MoveRow, MoveId> {
  /** Who learns a move, by method. `undefined` for an unknown move. */
  learners(moveId: MoveId, options?: LearnersOptions): Promise<DeepReadonly<MoveLearners> | undefined>;
}

export interface LearnsetsNamespace {
  /** `undefined` for an unknown forme. */
  get(formeId: FormeId, options?: LearnsetOptions): Promise<DeepReadonly<Learnset> | undefined>;
  /** The version groups where the forme owns or borrows data. A DLC group is never listed, though `get` answers for it. `undefined` for an unknown forme. */
  versionGroups(formeId: FormeId, options?: CallOptions): Promise<readonly VersionGroupId[] | undefined>;
}

export interface EncountersNamespace {
  /** One block per game in `games.json` order. On a view, only the view's games. `undefined` for an unknown forme. */
  forForme(formeId: FormeId, options?: CallOptions): Promise<readonly DeepReadonly<EncounterBlock>[] | undefined>;
  /** The formes' blocks merged per game. Each encounter names its forme. `undefined` for an unknown species. */
  forSpecies(speciesId: SpeciesId, options?: CallOptions): Promise<readonly DeepReadonly<EncounterBlock>[] | undefined>;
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

/** The dex as of one version group or one game. An unknown option key, `versionGroup` and `game` included, is `bad-argument`. */
export interface View {
  readonly versionGroup: DeepReadonly<ViewVersionGroup>;
  moves: Pick<MovesNamespace, 'learners'>;
  learnsets: LearnsetsNamespace;
  encounters: EncountersNamespace;
  machines: MachinesNamespace;
}

export interface Dex {
  species: Lookup<Species, SpeciesRow, SpeciesId>;
  formes: FormesNamespace;
  moves: MovesNamespace;
  items: Lookup<Item, ItemRow, ItemId>;
  abilities: Lookup<Ability, AbilityRow, AbilityId>;
  pokedexes: PokedexesNamespace;
  locations: Lookup<Location, LocationRow, LocationId>;
  locationAreas: Lookup<LocationArea, LocationAreaRow, LocationAreaId>;
  types: SourcedSet<PokemonType, TypeId>;
  natures: SourcedSet<Nature, NatureId>;
  games: SourcedSet<Game, GameId>;
  versionGroups: SourcedSet<VersionGroup, VersionGroupId>;
  generations: ClosedSet<GenerationRecord, Generation>;
  learnMethods: ClosedSet<LearnMethodRecord, LearnMethod>;
  learnsets: LearnsetsNamespace;
  encounters: EncountersNamespace;
  sprites: SpritesNamespace;
  evolution: EvolutionNamespace;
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
