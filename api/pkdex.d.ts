// ===== client.d.ts =====
import type { Dex } from './dex.js';
import { type DexOptions } from './options.js';
import type { DataReader } from './source.js';
/** Builds a client over the entry's default reader. `createDex` in each entry point is this with its own reader. */
export declare function createClient(defaultReader: () => DataReader, options?: DexOptions): Dex;

// ===== core.d.ts =====
import { Loader } from './loader.js';
/** An ID is never all digits or hyphens (spec 5.1). */
export declare const isId: (value: unknown) => value is string;
export interface IndexData<Row> {
    rows: readonly Row[];
    byId: ReadonlyMap<string, Row>;
}
/** What every namespace module shares: the loader, memoised derived data, and ID resolution. */
export interface Core {
    loader: Loader;
    /** Memoises derived data until `clearCache`. With `cache: false` it recomputes. Failed makes are not kept. */
    memo<T>(key: string, make: () => Promise<T>): Promise<T>;
    /** Runs `make` without the caller's signal, because the result is shared, then races the caller's abort. */
    shared<T>(signal: AbortSignal | undefined, key: string, make: () => Promise<T>): Promise<T>;
    index<Row extends {
        id: string;
    }>(dir: string, signal?: AbortSignal): Promise<IndexData<Row>>;
    /** `renames.json`, loaded on the first call. A source without the file has no renames. */
    renames(signal?: AbortSignal): Promise<Readonly<Record<string, Readonly<Record<string, string>>>>>;
    /** The current ID for `id` in the index of `dir`: exact match, else one hop through `renames.json`. */
    resolveId(ns: string, dir: string, id: string, signal?: AbortSignal): Promise<string | undefined>;
    spriteBase: string | undefined;
    clear(): void;
}
export declare function createCore(loader: Loader, cache: boolean, spriteBase: string | undefined): Core;

// ===== dex.d.ts =====
import type { Filter } from './filters.js';
import type { Ability, AbilityId, AppearanceId, Appearance, Availability, DeepReadonly, EncounterBlock, EvolutionChain, Evolution, FormeId, FormeKind, FormeRef, Forme, Game, GameId, GenerationRecord, Generation, Item, ItemId, ItemSpriteUrl, LearnMethod, LearnMethodRecord, Learnset, Location, LocationArea, LocationAreaId, LocationId, Meta, Move, MoveCategory, MoveId, MoveLearners, NatureId, Nature, NonEmptyArray, Pokedex, PokedexId, PokemonType, RegionId, Species, SpeciesId, SpeciesTag, SpriteRequest, SpriteSubject, SpriteUrl, TypeId, VersionGroup, VersionGroupId, SourceIds, Fraction } from './records.js';
export interface CallOptions {
    /** An abort rejects this call with the signal's reason and never cancels a load other callers share. */
    signal?: AbortSignal;
}
/** Exactly one source key. */
export type SourceQuery = {
    showdown: string;
    pokeapi?: never;
} | {
    pokeapi: string;
    showdown?: never;
};
interface Head {
    id: string;
    name: string;
    sourceIds: SourceIds;
}
export interface SpeciesRow extends Head {
    num: number;
    introducedIn: Generation;
    formes: FormeId[];
    tags?: SpeciesTag[];
}
export interface FormeRow extends Head {
    species: SpeciesId;
    kind: FormeKind;
    battleOnly: boolean;
    types: TypeId[];
    abilities: AbilityId[];
    availability: Availability;
    region?: RegionId;
}
export interface MoveRow extends Head {
    type: TypeId;
    category: MoveCategory;
    power?: number;
    accuracy: number | 'always';
    pp: number;
    flags: string[];
    gimmick?: 'z' | 'max';
}
export interface ItemRow extends Head {
    category: string;
    pocket: string;
    attributes?: string[];
    availability?: Availability;
    introducedIn?: Generation;
}
export interface AbilityRow extends Head {
    introducedIn: Generation;
    flags: string[];
}
export interface PokedexRow extends Head {
    region?: RegionId;
    versionGroups: VersionGroupId[];
}
export interface LocationRow extends Head {
    region?: RegionId;
}
export interface LocationAreaRow extends Head {
    location: LocationId;
}
type Rows<Row> = Promise<readonly DeepReadonly<Row>[]>;
/** A type with an index: `get`, filtered `list` and `bySource`. */
export interface Lookup<Rec, Row, Id extends string = string> {
    /** `undefined` for an ID not in the index, including a string that is not an ID. A renamed ID resolves to the current record. */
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
    versionGroup?: VersionGroupId;
    /** One method, several (any of), or `{ not }`. `event` needs `includeEvents`. */
    method?: LearnMethod | 'event' | NonEmptyArray<LearnMethod | 'event'> | {
        not: LearnMethod | 'event' | NonEmptyArray<LearnMethod | 'event'>;
    };
    includeEvents?: boolean;
    includePrevoEggMoves?: boolean;
}
export interface LearnersOptions extends CallOptions {
    versionGroup?: VersionGroupId;
    method?: LearnMethod | NonEmptyArray<LearnMethod>;
    includeEvents?: boolean;
}
export interface FormesNamespace extends Lookup<Forme, FormeRow, FormeId> {
    /** The species ID of a forme, or `undefined`. */
    species(formeId: FormeId, options?: CallOptions): Promise<SpeciesId | undefined>;
    /** One appearance of a forme. Always the pair, never a joined string. */
    appearance(formeId: FormeId, appearanceId: AppearanceId, options?: CallOptions): Promise<DeepReadonly<Appearance> | undefined>;
}
export interface PokedexesNamespace extends Lookup<Pokedex, PokedexRow, PokedexId> {
    /** `[{ pokedex, number }]` in index order (`national` first), or `undefined` for an unknown species. */
    forSpecies(speciesId: SpeciesId, options?: CallOptions): Promise<readonly {
        pokedex: PokedexId;
        number: number;
    }[] | undefined>;
}
export interface MovesNamespace extends Lookup<Move, MoveRow, MoveId> {
    /** Who learns a move, by method. `undefined` for an unknown move. */
    learners(moveId: MoveId, options?: LearnersOptions): Promise<DeepReadonly<MoveLearners> | undefined>;
}
export interface LearnsetsNamespace {
    /** `undefined` for an unknown forme. */
    get(formeId: FormeId, options?: LearnsetOptions): Promise<DeepReadonly<Learnset> | undefined>;
    /** The version groups where the forme owns or borrows data. `undefined` for an unknown forme. */
    versionGroups(formeId: FormeId, options?: CallOptions): Promise<readonly VersionGroupId[] | undefined>;
}
export interface EncountersNamespace {
    /** One block per game in `games.json` order, or only `game`. `undefined` for an unknown forme. */
    forForme(formeId: FormeId, options?: CallOptions & {
        game?: GameId;
    }): Promise<readonly DeepReadonly<EncounterBlock>[] | undefined>;
    /** The formes' blocks merged per game. Each encounter names its forme. `undefined` for an unknown species. */
    forSpecies(speciesId: SpeciesId, options?: CallOptions & {
        game?: GameId;
    }): Promise<readonly DeepReadonly<EncounterBlock>[] | undefined>;
}
export interface SpritesNamespace {
    /** `undefined` when the stem is absent. An item has one sprite, so it takes no set or variant. */
    url(subject: {
        item: ItemId;
    }, options?: CallOptions): Promise<ItemSpriteUrl | undefined>;
    url(subject: FormeId | {
        forme: FormeId;
        appearance: AppearanceId;
    }, request: SpriteRequest, options?: CallOptions): Promise<SpriteUrl | undefined>;
    /** The first present entry of a caller-ordered list, with its set and variant. */
    first(subject: FormeId | {
        forme: FormeId;
        appearance: AppearanceId;
    }, requests: NonEmptyArray<SpriteRequest>, options?: CallOptions): Promise<SpriteUrl | undefined>;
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
    /** The machine item for a move in a version group. An unknown version group is `bad-argument`. */
    get(versionGroup: VersionGroupId, moveId: MoveId, options?: CallOptions): Promise<ItemId | undefined>;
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
    machines: MachinesNamespace;
    /** `meta.json`, which carries `dataVersion` and `schemaVersion`. */
    meta(options?: CallOptions): Promise<DeepReadonly<Meta>>;
    /** Tests the ID pattern without a lookup. */
    isId(value: unknown): value is string;
    /** Drops the parsed-file cache, cached `meta.json` included. In-flight loads finish for their callers but are not stored. */
    clearCache(): void;
}
export type { Fraction };

// ===== encounters.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
export declare function buildEncounters(core: Core, games: Dex['games']): Dex['encounters'];

// ===== entities.d.ts =====
import { type Core } from './core.js';
import type { CallOptions, Dex, FormesNamespace, PokedexesNamespace } from './dex.js';
import type { Forme, SpeciesFile } from './records.js';
/** The species file of a forme, found through `indexes/forme-species.json`. */
export declare function speciesOfForme(core: Core, formeId: string, signal?: AbortSignal): Promise<string | undefined>;
export declare const speciesFile: (core: Core, id: string, signal?: AbortSignal) => Promise<SpeciesFile>;
/** The forme record and its current ID, read from its species file. Resolves renames. */
export declare function findForme(core: Core, formeId: string, signal?: AbortSignal): Promise<{
    current: string;
    forme: Forme;
} | undefined>;
export declare function buildEntities(core: Core): Pick<Dex, 'species' | 'moves' | 'items' | 'abilities' | 'locations' | 'locationAreas' | 'types' | 'natures' | 'games' | 'versionGroups' | 'generations' | 'learnMethods'> & {
    formes: FormesNamespace;
    pokedexes: PokedexesNamespace;
};
export type { CallOptions };

// ===== errors.d.ts =====
export type PkdexErrorCode = 'load-failed' | 'bad-data' | 'schema-mismatch' | 'bad-argument';
/** Every failure the client raises. `path` is the data-tree path involved, absent for `bad-argument`. */
export declare class PkdexError extends Error {
    readonly name = "PkdexError";
    readonly code: PkdexErrorCode;
    readonly path?: string;
    constructor(code: PkdexErrorCode, message: string, options?: {
        path?: string;
        cause?: unknown;
    });
}
export declare const badArgument: (message: string) => PkdexError;

// ===== evolution.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
import type { Evolution, EvolutionChain } from './records.js';
/** The chain file of a species, or `undefined` for an unknown species. Every species sits in a chain (spec 13.4). */
export declare function chainOfSpecies(core: Core, speciesId: string, signal?: AbortSignal): Promise<EvolutionChain | undefined>;
/** Edges of the chain that end at `formeId`, whatever the appearance, for the prevo egg walk. */
export declare function edgesInto(core: Core, formeId: string, signal?: AbortSignal): Promise<readonly Evolution[]>;
export declare function buildEvolution(core: Core): Dex['evolution'];

// ===== exports.d.ts =====
export { PkdexError } from './errors.js';
export type { PkdexErrorCode } from './errors.js';
export type * from './records.js';
export type * from './dex.js';
export type { Filter, FieldFilter } from './filters.js';
export type { DexOptions, DataReader, DataSource } from './options.js';

// ===== filters.d.ts =====
import type { NonEmptyArray } from './records.js';
type Scalar<V> = V extends readonly (infer E)[] ? E : V;
type Numeric<V> = [Extract<NonNullable<V>, number>] extends [never] ? never : {
    min?: number;
    max?: number;
};
type AllOf<V> = V extends readonly (infer E)[] ? {
    all: NonEmptyArray<E>;
} : never;
/** One field's filter: a value (equals, or contains for an array field), a non-empty array (any of), `{ not }`, `{ all }` or `{ min, max }`. */
export type FieldFilter<V> = Scalar<NonNullable<V>> | NonEmptyArray<Scalar<NonNullable<V>>> | {
    not: Scalar<NonNullable<V>> | NonEmptyArray<Scalar<NonNullable<V>>>;
} | AllOf<NonNullable<V>> | Numeric<V>;
type RowHead = 'id' | 'name' | 'sourceIds';
/** The filter an index row accepts: every field except the head fields, combined with AND. */
export type Filter<Row> = {
    [K in Exclude<keyof Row, RowHead>]?: FieldFilter<Row[K]>;
};
/** Throws `bad-argument` for an unknown field or a malformed spec. Run before any row is tested. */
export declare function validateFilter(filter: unknown, fields: ReadonlySet<string>): void;
/** AND over fields. A field that is absent on the row matches nothing except `{ not }`. */
export declare function matchesFilter(row: Record<string, unknown>, filter: Record<string, unknown> | undefined): boolean;
export {};

// ===== generated/encounters.d.ts =====
/** Encounter method slugs in the data tree, verbatim from PokeAPI. */
export type EncounterMethod = "berry-trees" | "bridge-spots" | "bubbling-spots" | "cave-spots" | "ceiling-ambush" | "chase-water" | "colosseum-bonus-disc-jpn" | "colosseum-bonus-disc-us" | "dark-grass" | "devon-scope" | "dynamax-adventure" | "feebas-tile-fishing" | "gift" | "gift-egg" | "good-rod" | "grass-spots" | "ground-ambush" | "headbutt" | "headbutt-high" | "headbutt-low" | "headbutt-normal" | "hidden-grotto" | "honey-tree" | "horde" | "island-scan" | "max-raid" | "npc-trade" | "old-rod" | "overworld" | "overworld-dirt" | "overworld-flying" | "overworld-flying-special" | "overworld-special" | "overworld-water" | "overworld-water-special" | "pokeflute" | "pokemon-channel-pal" | "pokemon-ranger" | "pokespot" | "purple-flowers" | "red-flowers" | "roaming-grass" | "roaming-water" | "rock-smash" | "rough-terrain" | "rustling-bush-ambush" | "seaweed" | "sky-ambush" | "snag" | "snag-rematch" | "sos" | "sos-from-bubbling-spot" | "squirt-bottle" | "static" | "super-rod" | "super-rod-spots" | "surf" | "surf-spots" | "trash-can-ambush" | "wailmer-pail" | "walk" | "wanderer" | "wanderer-water" | "yellow-flowers";
/** Encounter condition slugs in the data tree, verbatim from PokeAPI. */
export type EncounterCondition = "alolan-diglett-found-10" | "alolan-diglett-found-100" | "alolan-diglett-found-150" | "alolan-diglett-found-20" | "alolan-diglett-found-30" | "alolan-diglett-found-40" | "alolan-diglett-found-5" | "alolan-diglett-found-50" | "alolan-diglett-found-75" | "backlot-mentioned" | "backlot-not-mentioned" | "berry-tree-type-blue" | "berry-tree-type-green" | "berry-tree-type-pink" | "berry-tree-type-purple" | "berry-tree-type-red" | "berry-tree-type-yellow" | "bug-catching-contest-no" | "bug-catching-contest-yes" | "coins-100" | "coins-1000" | "coins-120" | "coins-1200" | "coins-150" | "coins-1500" | "coins-180" | "coins-200" | "coins-2100" | "coins-2222" | "coins-230" | "coins-2500" | "coins-2680" | "coins-2800" | "coins-2880" | "coins-3333" | "coins-4600" | "coins-500" | "coins-5400" | "coins-5500" | "coins-5555" | "coins-620" | "coins-6500" | "coins-6666" | "coins-700" | "coins-750" | "coins-800" | "coins-8300" | "coins-8888" | "coins-9999" | "defeated-ghetsis" | "first-party-pokemon-high-friendship" | "friend-safari-slot-1" | "friend-safari-slot-2" | "friend-safari-slot-3" | "great-marsh-daily-slot-1-of-32" | "great-marsh-daily-slot-15-of-32" | "great-marsh-daily-slot-2-of-32" | "great-marsh-daily-slot-3-of-32" | "great-marsh-daily-slot-4-of-32" | "great-marsh-daily-slot-5-of-32" | "great-marsh-daily-slot-none" | "headbutt-tree-common" | "headbutt-tree-rare" | "headbutt-tree-secret" | "honey-tree-group-a" | "honey-tree-group-b" | "honey-tree-group-c" | "item-adamant-orb" | "item-armor-fossil" | "item-claw-fossil" | "item-clear-bell" | "item-cover-fossil" | "item-dark-stone" | "item-dome-fossil" | "item-fossilized-bird" | "item-fossilized-dino" | "item-fossilized-drake" | "item-fossilized-fish" | "item-helix-fossil" | "item-ice-key" | "item-iron-key" | "item-light-stone" | "item-lunar-wing" | "item-lustrous-orb" | "item-odd-keystone" | "item-old-amber" | "item-plume-fossil" | "item-reins-of-unity" | "item-root-fossil" | "item-skull-fossil" | "item-tidal-bell" | "johto-safari-blocks-forest-min-10" | "johto-safari-blocks-forest-min-14" | "johto-safari-blocks-forest-min-15" | "johto-safari-blocks-forest-min-18" | "johto-safari-blocks-forest-min-20" | "johto-safari-blocks-forest-min-28" | "johto-safari-blocks-forest-min-3" | "johto-safari-blocks-forest-min-35" | "johto-safari-blocks-forest-min-4" | "johto-safari-blocks-forest-min-42" | "johto-safari-blocks-forest-min-49" | "johto-safari-blocks-forest-min-5" | "johto-safari-blocks-forest-min-56" | "johto-safari-blocks-forest-min-8" | "johto-safari-blocks-inactive" | "johto-safari-blocks-peak-min-10" | "johto-safari-blocks-peak-min-15" | "johto-safari-blocks-peak-min-21" | "johto-safari-blocks-peak-min-24" | "johto-safari-blocks-peak-min-28" | "johto-safari-blocks-peak-min-3" | "johto-safari-blocks-peak-min-35" | "johto-safari-blocks-peak-min-4" | "johto-safari-blocks-peak-min-42" | "johto-safari-blocks-peak-min-49" | "johto-safari-blocks-peak-min-5" | "johto-safari-blocks-peak-min-56" | "johto-safari-blocks-peak-min-6" | "johto-safari-blocks-peak-min-63" | "johto-safari-blocks-peak-min-8" | "johto-safari-blocks-plains-min-10" | "johto-safari-blocks-plains-min-12" | "johto-safari-blocks-plains-min-14" | "johto-safari-blocks-plains-min-15" | "johto-safari-blocks-plains-min-2" | "johto-safari-blocks-plains-min-24" | "johto-safari-blocks-plains-min-28" | "johto-safari-blocks-plains-min-3" | "johto-safari-blocks-plains-min-35" | "johto-safari-blocks-plains-min-4" | "johto-safari-blocks-plains-min-49" | "johto-safari-blocks-plains-min-5" | "johto-safari-blocks-plains-min-6" | "johto-safari-blocks-water-min-10" | "johto-safari-blocks-water-min-12" | "johto-safari-blocks-water-min-13" | "johto-safari-blocks-water-min-14" | "johto-safari-blocks-water-min-15" | "johto-safari-blocks-water-min-16" | "johto-safari-blocks-water-min-18" | "johto-safari-blocks-water-min-2" | "johto-safari-blocks-water-min-20" | "johto-safari-blocks-water-min-24" | "johto-safari-blocks-water-min-28" | "johto-safari-blocks-water-min-3" | "johto-safari-blocks-water-min-35" | "johto-safari-blocks-water-min-4" | "johto-safari-blocks-water-min-42" | "johto-safari-blocks-water-min-49" | "johto-safari-blocks-water-min-5" | "johto-safari-blocks-water-min-6" | "johto-safari-blocks-water-min-7" | "johto-safari-blocks-water-min-8" | "johto-safari-blocks-water-min-9" | "max-den-rarity-common" | "max-den-rarity-rare" | "max-den-rarity-special" | "max-den-rating-1-star" | "max-den-rating-2-star" | "max-den-rating-3-star" | "max-den-rating-4-star" | "max-den-rating-5-star" | "other-captured-all-ultra-beasts" | "other-captured-reshiram-or-zekrom" | "other-castform-in-party" | "other-caught-articuno" | "other-caught-moltres" | "other-caught-zapdos" | "other-choose-regidrago-pattern" | "other-choose-regieleki-pattern" | "other-complete-mt-battle" | "other-correct-password" | "other-dialga-or-palkia-in-party" | "other-dialga-palkia-in-party" | "other-eat-curry-with-cobalion-terrakion-virizion" | "other-event-arceus-in-party" | "other-find-50-cavern-footprints" | "other-find-50-grassland-footprints" | "other-find-50-iron-will-footprints" | "other-found-11-times-roaming" | "other-giratina-not-caught-in-distortion-world" | "other-groudon-kyogre-in-party" | "other-grow-iceroot-carrot" | "other-grow-shaderoot-carrot" | "other-level-100-pokemon-in-party" | "other-nicknamed-cold-item-regice-regirock-registeel3" | "other-raikou-entei-in-party" | "other-received-kanto-starter" | "other-regirock-regice-registeel-in-party" | "other-regirock-regice-registeel-regieleki-regidrago-in-party" | "other-reshiram-zekrom-in-party" | "other-scan-qr-code" | "other-snorlax-11-beat-league" | "other-talk-to-cynthias-grandmother" | "other-talked-to-32-people" | "other-talked-to-32-people-underground" | "other-tornadus-thundurus-in-party" | "other-uxie-mesprit-azelf-in-party" | "other-virtual-console" | "other-witness-galarian-bird-fight" | "radar-off" | "radar-on" | "radio-hoenn" | "radio-off" | "radio-sinnoh" | "save-data-from-lets-go-eevee" | "save-data-from-lets-go-pikachu" | "season-autumn" | "season-spring" | "season-summer" | "season-winter" | "slot2-emerald" | "slot2-firered" | "slot2-leafgreen" | "slot2-none" | "slot2-ruby" | "slot2-sapphire" | "special-encounter-couldnt-capture-before" | "starter-bulbasaur" | "starter-charmander" | "starter-chespin" | "starter-fennekin" | "starter-froakie" | "starter-grookey" | "starter-scorbunny" | "starter-sobble" | "starter-squirtle" | "story-progress-awakened-beasts" | "story-progress-beat-elite-four-round-two" | "story-progress-beat-galactic-coronet" | "story-progress-beat-olivias-trial" | "story-progress-beat-red" | "story-progress-beat-team-galactic-iron-island" | "story-progress-before-hall-of-fame" | "story-progress-before-national-dex" | "story-progress-catch-all-shadow-pokemon" | "story-progress-catch-five-ultra-beasts" | "story-progress-cure-eldritch-nightmares" | "story-progress-defeat-jupiter" | "story-progress-defeat-mars" | "story-progress-defeated-groudon-or-kyogre" | "story-progress-finished-looker-sidequest" | "story-progress-hall-of-fame" | "story-progress-juniper-cave-of-being" | "story-progress-master-dojo-complete-first-trial" | "story-progress-master-dojo-complete-third-trial" | "story-progress-national-dex" | "story-progress-oak-eterna-city" | "story-progress-quake-badge" | "story-progress-receive-tm-from-claire" | "story-progress-returned-machine-part" | "story-progress-save-village-from-glastrier-spectrier" | "story-progress-vermilion-copycat" | "story-progress-zephyr-badge" | "swarm-no" | "swarm-yes" | "time-04-00-to-19-59" | "time-20-00-to-21-59" | "time-21-00-to-03-59" | "time-day" | "time-minute-00-to-19" | "time-minute-20-to-39" | "time-minute-40-to-59" | "time-morning" | "time-night" | "trade-abra" | "trade-any-pokemon" | "trade-bagon" | "trade-bellossom" | "trade-bellsprout" | "trade-boldore" | "trade-bonsly" | "trade-buizel" | "trade-bunnelby" | "trade-chansey" | "trade-cinccino" | "trade-clefairy" | "trade-corsola-galar" | "trade-cottonee" | "trade-cubone" | "trade-darumaka-galar" | "trade-ditto" | "trade-dragonair" | "trade-drowzee" | "trade-dugtrio" | "trade-emolga" | "trade-excadrill" | "trade-exeggutor" | "trade-farfetchd-galar" | "trade-finneon" | "trade-forretress" | "trade-frosmoth" | "trade-gloom" | "trade-golduck" | "trade-growlithe" | "trade-haunter" | "trade-hippowdon" | "trade-kangaskhan" | "trade-krabby" | "trade-lickitung" | "trade-machop" | "trade-mantine" | "trade-maractus" | "trade-marowak" | "trade-medicham" | "trade-meowth-galar" | "trade-minccino" | "trade-mr-mime-galar" | "trade-nidoran-f" | "trade-nidoran-m" | "trade-nidorina" | "trade-nidorino" | "trade-obstagoon" | "trade-petilil" | "trade-pikachu" | "trade-poliwhirl" | "trade-ponyta" | "trade-ponyta-galar" | "trade-raichu" | "trade-ralts" | "trade-skitty" | "trade-slakoth" | "trade-slowbro" | "trade-spearow" | "trade-stunfisk-galar" | "trade-surskit" | "trade-tangela" | "trade-togepi-or-togetic" | "trade-toxel" | "trade-trapinch" | "trade-vanillish" | "trade-venonat" | "trade-volbeat" | "trade-weezing-galar" | "trade-wooper" | "trade-yamask-galar" | "trade-zigzagoon-galar" | "trash-can-type-daily" | "trash-can-type-thursday" | "trash-can-type-tuesday" | "tv-option-blue" | "tv-option-red" | "weather-fog" | "weather-intense-sun" | "weather-normal" | "weather-overcast" | "weather-raining" | "weather-sandstorm" | "weather-snowing" | "weather-snowstorm" | "weather-thunderstorm" | "weekday-friday" | "weekday-monday" | "weekday-saturday" | "weekday-sunday" | "weekday-thursday" | "weekday-tuesday" | "weekday-wednesday";

// ===== generated/sprite-vocabulary.d.ts =====
/** `<set>/<variant>` → `<folder>/<extension>` below the sprite base (spec 9.3). */
export declare const SPRITE_FILES: Readonly<Record<string, string>>;
/** An item's single sprite: `<folder>/<stem>.<extension>`. */
export declare const ITEM_SPRITE: {
    readonly folder: "items";
    readonly extension: "png";
};

// ===== generated/version.d.ts =====
/** The package version the jsDelivr default source pins to. */
export declare const PACKAGE_VERSION = "<version>";
/** The `schemaVersion` this client reads. A data tree with another value is rejected (spec 14.8). */
export declare const SCHEMA_VERSION = 1;

// ===== index.d.ts =====
import type { Dex } from './dex.js';
import type { DexOptions } from './options.js';
/** Creates a client. This `default` entry reads from jsDelivr, pinned to this package's exact version. */
export declare function createDex(options?: DexOptions): Dex;
export * from './exports.js';

// ===== index.node.d.ts =====
import type { Dex } from './dex.js';
import type { DexOptions } from './options.js';
/** Creates a client. This `node` entry reads the installed package's `data/` directory. */
export declare function createDex(options?: DexOptions): Dex;
export * from './exports.js';

// ===== learnsets.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
export declare function buildLearnsets(core: Core, resolveGroup: (id: string, signal?: AbortSignal) => Promise<string | undefined>): Pick<Dex, 'learnsets'> & {
    learners: Dex['moves']['learners'];
};

// ===== loader.d.ts =====
import type { Meta } from './records.js';
import type { DataReader } from './source.js';
export declare function deepFreeze<T>(value: T): T;
/** Rejects with the signal's reason on abort. The underlying promise keeps running for any other waiter. */
export declare function raceAbort<T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T>;
/**
 * Reads, parses, freezes and caches data-tree files. Concurrent loads of one path share one read, a failed load
 * is never cached, and the first read of any data file checks `meta.json` (spec 14.8).
 */
export declare class Loader {
    private readonly reader;
    private readonly cache;
    private parsed;
    private inflight;
    private metaPromise;
    private generation;
    constructor(reader: DataReader, cache: boolean);
    clear(): void;
    private load;
    meta(signal?: AbortSignal): Promise<Meta>;
    /** The parsed file, or `undefined` when the source says the file is missing. */
    maybe<T>(path: string, signal?: AbortSignal): Promise<T | undefined>;
    /** The parsed file. A file that a lookup promised and the source lacks is `load-failed`. */
    need<T>(path: string, signal?: AbortSignal): Promise<T>;
}

// ===== options.d.ts =====
import { type DataReader, type DataSource } from './source.js';
export interface DexOptions {
    /** A base URL string or a reader. Defaults to the export condition's source. */
    dataSource?: DataSource;
    /** Replaces the sprite base URL. */
    spriteBase?: string;
    /** `false` turns the parsed-file cache off. Concurrent loads still share one read. Default `true`. */
    cache?: boolean;
}
export interface ResolvedOptions {
    dataSource: DataSource | undefined;
    spriteBase: string | undefined;
    cache: boolean;
}
/** Checks the options synchronously. A malformed option or unknown key throws `bad-argument`. */
export declare function resolveOptions(options: DexOptions | undefined): ResolvedOptions;
export type { DataReader, DataSource };

// ===== records.d.ts =====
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
export type DeepReadonly<T> = T extends readonly unknown[] ? {
    readonly [K in keyof T]: DeepReadonly<T[K]>;
} : T extends object ? {
    readonly [K in keyof T]: DeepReadonly<T[K]>;
} : T;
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
    abilities: {
        '0': AbilityId;
        '1'?: AbilityId;
        H?: AbilityId;
        S?: AbilityId;
    };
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
    genderRatio: 'genderless' | {
        female: number;
    };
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
    statChanges?: {
        stat: Stat | 'accuracy' | 'evasion';
        stages: number;
        target: 'user' | 'target';
        chance?: number;
    }[];
    ailments?: {
        status?: string;
        volatile?: string;
        target: 'user' | 'target';
        chance?: number;
    }[];
    drain?: Fraction;
    recoil?: Fraction;
    heal?: Fraction;
    multihit?: number | [number, number];
    ohko?: boolean;
    zMove?: {
        power?: number;
        boost?: Record<string, number>;
        effect?: string;
    };
    maxMove?: {
        power?: number;
        move: MoveId;
    };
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
    fling?: {
        power: number;
        status?: string;
        volatileStatus?: string;
    };
    naturalGift?: {
        power: number;
        type: TypeId;
    };
    type?: TypeId;
    users?: FormeId[];
    attributes?: string[];
    sprites?: {
        default: string;
    };
}
export interface Pokedex extends Keyed {
    introducedIn?: Generation;
    region?: RegionId;
    versionGroups: VersionGroupId[];
    isMainSeries: boolean;
    entries: {
        species: SpeciesId;
        number: number;
    }[];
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
    encounterCoverage: {
        status: EncounterCoverage;
        notes?: {
            note: string;
            cite: string;
        }[];
    };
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
    sources: {
        pkmn: Record<string, string>;
        pokeapi: string;
        sprites?: string;
    };
    counts: Record<string, number>;
}
export type Condition = {
    kind: 'level' | 'friendship' | 'affection' | 'beauty' | 'steps' | 'damageTaken';
    min: number;
} | {
    kind: 'timeOfDay';
    values: ('day' | 'night' | 'dusk')[];
} | {
    kind: 'fullMoon' | 'overworldRain' | 'upsideDown' | 'multiplayer';
} | {
    kind: 'gender';
    value: Gender;
} | {
    kind: 'heldItem' | 'useItem';
    item: ItemId;
} | {
    kind: 'knowsMove';
    move: MoveId;
} | {
    kind: 'knowsMoveType' | 'partyType';
    type: TypeId;
} | {
    kind: 'location';
    location: LocationId;
} | {
    kind: 'nearRock';
    rock: 'moss' | 'ice';
} | {
    kind: 'region';
    region: RegionId;
} | {
    kind: 'partySpecies' | 'tradePartner';
    species: SpeciesId;
} | {
    kind: 'relativeStats';
    value: 'atk>def' | 'atk=def' | 'atk<def';
} | {
    kind: 'moveUsed';
    move: MoveId;
    times: number;
} | {
    kind: 'criticalHits';
    count: number;
} | {
    kind: 'defeatedLeaders' | 'candy';
    species: SpeciesId;
    count: number;
} | {
    kind: 'itemCount';
    item: ItemId;
    count: number;
} | {
    kind: 'nature';
    values: NatureId[];
} | {
    kind: 'ability';
    ability: AbilityId;
} | {
    kind: 'individualChance';
    percent: number;
} | {
    kind: 'spin';
    direction?: 'clockwise' | 'counterclockwise';
    minSeconds?: number;
    belowSeconds?: number;
};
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
    event: {
        forme: FormeId;
        index: number;
    };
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
    events?: {
        forme: FormeId;
        index: number;
    }[];
}
export interface EncounterBlock {
    game: GameId;
    coverage: EncounterCoverage;
    notes?: {
        note: string;
        cite: string;
    }[];
    encounters: FormeEncounter[];
}
/** An encounter block of `encounters.forSpecies`: each row names its forme. */
export type SpeciesEncounterBlock = EncounterBlock;
export type SpriteSubject = FormeId | {
    forme: FormeId;
    appearance: AppearanceId;
} | {
    item: ItemId;
};
export type SpriteRequest = {
    set: string;
    variant: SpriteVariant;
};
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
export {};

// ===== source.d.ts =====
/** The seam for mirrors, the release zip and test fixtures. `undefined` means only "file missing". */
export interface DataReader {
    read(path: string): Promise<string | undefined>;
}
export type DataSource = string | DataReader;
/** Reads `path` under a base URL with `fetch`. A 404 is a missing file, any other failure is `load-failed`. */
export declare function urlReader(base: string, fetchImpl?: (url: string) => Promise<Response>): DataReader;
/** The `default` condition's source: jsDelivr, pinned to the exact package version baked in at build. */
export declare const jsdelivrBase: (version: string) => string;
export declare const isReader: (v: unknown) => v is DataReader;

// ===== source.node.d.ts =====
import type { DataReader } from './source.js';
/** Reads files below a directory URL. A missing file is `undefined`, any other failure is `load-failed`. */
export declare function fileReader(root: URL): DataReader;

// ===== sprites.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
export declare function buildSprites(core: Core, items: Dex['items']): Dex['sprites'];
