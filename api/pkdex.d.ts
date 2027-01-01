// ===== battleFacilities.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
/** `dex.battleFacilities`. A view limits the answers to the files a facility of its games draws from. */
export declare function buildBattleFacilityLookup(core: Core, games?: readonly string[]): Dex['battleFacilities'];

// ===== client.d.ts =====
import type { Dex } from './dex.js';
import { type DexOptions } from './options.js';
import type { DataReader } from './source.js';
/** Builds a client over the entry's default reader. `createDex` in each entry point is this with its own reader. */
export declare function createClient(defaultReader: () => DataReader, options?: DexOptions): Dex;

// ===== competitive.d.ts =====
import type { Core } from './core.js';
import type { CompetitiveNamespace, RandomBattles } from './dex.js';
/** The random-battle files under `dir`, read only by this call. A file split into parts is returned whole. */
export declare function buildRandomBattles(core: Core, call: string, dir: string): RandomBattles;
/** `competitive/`, read only by these calls. */
export declare function buildCompetitive(core: Core): CompetitiveNamespace;

// ===== conquest.d.ts =====
import type { Core } from './core.js';
import type { ConquestNamespace } from './dex.js';
/** `conquest/`, read only by these calls. Conquest sits outside version groups and history. */
export declare function buildConquest(core: Core): ConquestNamespace;

// ===== core.d.ts =====
import { Loader } from './loader.js';
/** An ID is never all digits or hyphens. */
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
    /** `renames.json`, loaded on the first call. It is keyed by data directory or root file name, such as `location-areas` or `version-groups`. A source without the file has no renames. */
    renames(signal?: AbortSignal): Promise<Readonly<Record<string, Readonly<Record<string, string>>>>>;
    /** `aliases.json`, loaded on the first call: the older names of one record only, as IDs, keyed like `renames.json`. */
    aliases(signal?: AbortSignal): Promise<Readonly<Record<string, Readonly<Record<string, string>>>>>;
    /** The current ID for `id` in the index of `dir`: exact match, else one hop through the `dir` table of `renames.json`, else of `aliases.json`. `ns` names the client namespace in errors. */
    resolveId(ns: string, dir: string, id: string, signal?: AbortSignal): Promise<string | undefined>;
    spriteBase: string | undefined;
    clear(): void;
}
export declare function createCore(loader: Loader, cache: boolean, spriteBase: string | undefined): Core;

// ===== dex.d.ts =====
import type { EvolutionStatus } from './evolutionStatus.js';
import type { Filter } from './filters.js';
import type { Missing, OVERLAY_ONLY_PLACES } from './missing.js';
import type { Ability, AbilityId, AppearanceId, Appearance, Availability, DeepReadonly, Drop, DropTier, EncounterBlock, EvolutionChain, Evolution, EvolutionMethod, FormeId, FormeKind, FormeRef, Forme, Game, GameId, GenerationRecord, Generation, Item, ItemId, ItemSpriteUrl, LearnMethod, LearnMethodRecord, Learnset, Location, LocationArea, LocationAreaId, LocationId, Meta, Move, MoveCategory, MoveId, MoveLearners, NatureId, Nature, NonEmptyArray, Pokedex, PokedexId, PokemonType, RegionId, Species, SpeciesId, Habitat, SpeciesTag, SpriteRequest, SpriteSubject, SpriteUrl, StatRules, BattleRules, Cooking, Eateries, PokePelago, SideFeatures, BattleFacility, BattleFacilityIndexRow, TrainerBattle, TrainerBattleIndexRow, Shop, ShopIndexRow, ItemPickup, StatusCondition, StatusConditionId, EffortLevelRules, EffortLevelSetId, Contests, FarmHarvest, ConquestAbility, ConquestEpisode, ConquestEpisodeId, ConquestKingdom, ConquestKingdomId, ConquestMove, ConquestMoveDisplacement, ConquestMoveEffect, ConquestMoveRange, ConquestSkill, ConquestSkillId, ConquestSpecies, ConquestSpeciesRow, ConquestWarrior, ConquestWarriorId, ConquestWarriorRow, TypeId, VersionGroup, VersionGroupId, SourceIds, Fraction, AbilityRatingsFile, CapTiersFile, CompetitiveRuleset, FormatsFile, TierFile, RandomBattleDraftFile, RandomBattleFactoryFile, RandomBattleFactoryKind, RandomBattleFile, RandomBattleKind, RandomBattlePoolFile, RandomBattlePoolKind, RandomBattleRuleset, CapSpecies, CapForme, CapMove, CapAbility, CapItem, CapEvolution, CapEvolutionChain, SpecialEntry, SpecialEncounter, Raid, EventOutbreak, UndergroundLevel } from './records.js';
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
    habitat?: Habitat;
}
export interface FormeRow extends Head {
    species: SpeciesId;
    introducedIn: Generation;
    kind: FormeKind;
    battleOnly: boolean;
    types: TypeId[];
    abilities: AbilityId[];
    availability: Availability;
    region?: RegionId;
    appearances?: {
        id: AppearanceId;
        sourceIds: SourceIds;
    }[];
}
/** `pp` and `flags` hold a `no-source` marker on the Shadow moves. Test them with `isMissing()`. */
export interface MoveRow extends Head {
    introducedIn: Generation;
    type: TypeId;
    category: MoveCategory;
    power?: number;
    accuracy: number | 'always';
    pp: number | Missing;
    flags: string[] | Missing;
    gimmick?: 'z' | 'max';
}
/** `name` and `introducedIn` hold a `no-source` marker for the items with a known hole. Test them with `isMissing()`. */
export interface ItemRow extends Omit<Head, 'name'> {
    name: string | Missing;
    category: string;
    pocket: string;
    attributes?: string[];
    availability?: Availability;
    introducedIn: Generation | Missing;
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
    method?: LearnMethod | 'event' | NonEmptyArray<LearnMethod | 'event'> | {
        not: LearnMethod | 'event' | NonEmptyArray<LearnMethod | 'event'>;
    };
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
    forSpecies(speciesId: SpeciesId, options?: CallOptions): Promise<readonly {
        pokedex: PokedexId;
        number: number;
    }[] | undefined>;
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
export interface CapItemRow extends Head {
    introducedIn: Generation;
}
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
export interface SpecialRow extends Head {
    num: number;
    kind: 'pokestar' | 'glitch';
    types: TypeId[];
    versionGroups: VersionGroupId[];
    formeOf?: string;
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
/** The presence of an entity that has values in a view. `unknown` means no source says whether it is there, and its values resolve like any other. */
export type ViewPresence = 'present' | 'unknown';
interface InView {
    presence: ViewPresence;
    /** Set when the entity is there and `@pkmn` labels it Unobtainable for the group. It is that label, not a claim that no way to get it exists. */
    unobtainable?: true;
}
/** The record whose overlays a record or index row reads. */
type OverlayRecord<T> = T extends {
    type: 'shadow';
} ? 'ShadowMove' : T extends {
    pp: unknown;
    accuracy: unknown;
} ? 'Move' : T extends {
    species: unknown;
    kind: unknown;
} ? 'Forme' : T extends {
    eggGroups: unknown;
} ? 'Species' : T extends {
    damageTaken: unknown;
} ? 'PokemonType' : never;
type OverlayPlaces<R extends keyof typeof OVERLAY_ONLY_PLACES> = R extends unknown ? (typeof OVERLAY_ONLY_PLACES)[R][number] : never;
type MarkedKeys<V, Keys> = [Keys] extends [never] ? V : V extends readonly unknown[] ? V : V extends object ? {
    [K in keyof V]: K extends Keys ? V[K] | Missing : V[K];
} : V;
type MarkedField<V, Name extends string, Places> = MarkedKeys<V, Places extends `${Name}.${infer Key}` ? Key : never> | (Name extends Places ? Missing : never);
type AsOfFields<T, Places> = {
    [K in keyof T as K extends 'history' ? never : K]: MarkedField<T[K], K & string, Places>;
};
/**
 * A record or index row as of a view's group, without `history`. A field is `T | Missing` only where a view can hold a marker:
 * where the record type lists it, where only a group overlay fills it, and `heldItems`. Test those with `isMissing()`.
 */
export type ViewRow<Row> = Row extends unknown ? AsOfFields<Row, OverlayPlaces<OverlayRecord<Row>> | (OverlayRecord<Row> extends 'Forme' ? 'heldItems' : never)> & InView : never;
/** What `get` returns in a view, discriminated on `presence`. An `absent` or `future` entity has no values, so check `presence` before reading them. */
export type AsOf<Rec> = Rec extends {
    id: unknown;
    name: unknown;
} ? ViewRow<Rec> | {
    id: Rec['id'];
    name: Rec['name'];
    presence: 'absent';
} | {
    id: Rec['id'];
    name: Rec['name'];
    presence: 'future';
} : never;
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
export type AsOfAppearance = (Appearance & InView) | {
    id: AppearanceId;
    name: string;
    presence: 'absent';
} | {
    id: AppearanceId;
    name: string;
    presence: 'future';
};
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
export type ViewEvolutionMethod = Omit<EvolutionMethod, 'recordedIn'> & {
    recorded: boolean;
};
/** An evolution edge as of a view's group. */
export type ViewEvolution = Omit<Evolution, 'methods' | 'absentIn'> & {
    status: EvolutionStatus;
    methods: ViewEvolutionMethod[];
};
export type ViewEvolutionChain = Omit<EvolutionChain, 'evolutions'> & {
    evolutions: ViewEvolution[];
};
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
    contests: {
        get(options?: CallOptions): Promise<DeepReadonly<Contests> | undefined>;
    };
    /**
     * `cooking/{food}.json`: `sandwiches`, `curries`, `donuts`, `poffins`, `pokeblocks`, `poke-puffs`, `aprijuice` or `poke-beans`, each read on the first call for it. An unknown food gives `undefined`, and so does a view of a
     * game that the file does not name.
     */
    cooking: {
        get<F extends keyof Cooking>(food: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<Cooking[F]>> | undefined>;
    };
    /**
     * `eateries/{file}.json`: `paldea-meals`, `lumiose-cafes`, `lumiose-restaurants`, `juice-shoppe`, `alola-food`, `battle-cafe`, `battle-buffet` or `mauville-food-court`, each read on the first call for it. An unknown name gives `undefined`, and so does a view of a
     * game that the file does not name.
     */
    eateries: {
        get<F extends keyof Eateries>(file: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<Eateries[F]>> | undefined>;
    };
    /** `side-features/poke-pelago.json`, read on the first call. A view of a game without the Poké Pelago gives `undefined`. */
    pelago: {
        get(options?: CallOptions): Promise<DeepReadonly<PokePelago> | undefined>;
    };
    /**
     * `side-features/{file}.json` of Pokémon Refresh: `pokemon-refresh`, `petting` or `affection-messages`, each read on the first call for it. The last two keep the
     * rows of Sun, Moon, Ultra Sun and Ultra Moon and the rows that name no game. An unknown name gives `undefined`, and so does a view of a game without Refresh.
     */
    refresh: {
        get<F extends Exclude<keyof SideFeatures, 'poke-pelago' | 'pokemon-amie'>>(file: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<SideFeatures[F]>> | undefined>;
    };
    /**
     * `side-features/{file}.json` of Pokémon-Amie: `pokemon-amie`, `petting` or `affection-messages`, each read on the first call for it. The last two keep the
     * rows of X, Y, Omega Ruby and Alpha Sapphire and the rows that name no game. An unknown name gives `undefined`, and so does a view of a game without Pokémon-Amie.
     */
    amie: {
        get<F extends Exclude<keyof SideFeatures, 'poke-pelago' | 'pokemon-refresh'>>(file: F, options?: CallOptions): Promise<DeepReadonly<NonNullable<SideFeatures[F]>> | undefined>;
    };
    /** `stat-rules.json`: stat formulas and training rules. A view keeps the rows of its version group. */
    statRules: {
        get(options?: CallOptions): Promise<DeepReadonly<StatRules> | undefined>;
    };
    /** `battle-rules.json`: the constants of battles, catching, experience and friendship. A view keeps the rows of its version group. */
    battleRules: {
        get(options?: CallOptions): Promise<DeepReadonly<BattleRules> | undefined>;
    };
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

// ===== drops.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export declare function buildDrops(core: Core, scope?: readonly string[]): Dex['drops'];

// ===== encounters.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export declare function buildEncounters(core: Core, games: Dex['games'], scope?: readonly string[]): Dex['encounters'];

// ===== entities.d.ts =====
import type { Core } from './core.js';
import type { CallOptions, Dex, FormesNamespace, ItemsNamespace, Lookup, PokedexesNamespace } from './dex.js';
import type { Forme, SpeciesFile } from './records.js';
type Row = Record<string, unknown> & {
    id: string;
    sourceIds: {
        showdown?: string;
        pokeapi?: string;
    };
};
interface EntitySpec {
    /** The client namespace. */
    ns: string;
    dir: string;
    /** Index fields a filter accepts. */
    fields: readonly string[];
    /** Filter fields holding IDs of another type, each with that type's `renames.json` key, so an old ID resolves to the current one. */
    refs?: Readonly<Record<string, string>>;
}
export declare const SPECS: {
    readonly species: {
        readonly ns: "species";
        readonly dir: "species";
        readonly fields: readonly ["num", "introducedIn", "formes", "tags", "habitat"];
        readonly refs: {
            readonly formes: "formes";
        };
    };
    readonly formes: {
        readonly ns: "formes";
        readonly dir: "formes";
        readonly fields: readonly ["species", "introducedIn", "kind", "battleOnly", "types", "abilities", "availability", "region"];
        readonly refs: {
            readonly species: "species";
            readonly types: "types";
            readonly abilities: "abilities";
        };
    };
    readonly moves: {
        readonly ns: "moves";
        readonly dir: "moves";
        readonly fields: readonly ["introducedIn", "type", "category", "power", "accuracy", "pp", "flags", "gimmick"];
        readonly refs: {
            readonly type: "types";
        };
    };
    readonly items: {
        readonly ns: "items";
        readonly dir: "items";
        readonly fields: readonly ["category", "pocket", "attributes", "availability", "introducedIn"];
    };
    readonly abilities: {
        readonly ns: "abilities";
        readonly dir: "abilities";
        readonly fields: readonly ["introducedIn", "flags"];
    };
    readonly pokedexes: {
        readonly ns: "pokedexes";
        readonly dir: "pokedexes";
        readonly fields: readonly ["region", "versionGroups"];
        readonly refs: {
            readonly versionGroups: "version-groups";
        };
    };
    readonly locations: {
        readonly ns: "locations";
        readonly dir: "locations";
        readonly fields: readonly ["region"];
    };
    readonly locationAreas: {
        readonly ns: "locationAreas";
        readonly dir: "location-areas";
        readonly fields: readonly ["location"];
        readonly refs: {
            readonly location: "locations";
        };
    };
    readonly special: {
        readonly ns: "special";
        readonly dir: "special";
        readonly fields: readonly ["num", "kind", "types", "versionGroups", "formeOf"];
        readonly refs: {
            readonly types: "types";
            readonly versionGroups: "version-groups";
            readonly formeOf: "special";
        };
    };
};
export declare function rewriteFilter(core: Core, spec: EntitySpec, filter: Record<string, unknown> | undefined, signal?: AbortSignal): Promise<Record<string, unknown> | undefined>;
type Fetch<Rec> = (id: string, signal?: AbortSignal) => Promise<Rec | undefined>;
export declare function lookup<Rec, R extends Row, Id extends string>(core: Core, spec: EntitySpec, fetch: Fetch<Rec>): Lookup<Rec, R, Id>;
/** The version groups with Pokémon Refresh. */
export declare const GEN7_GROUPS: readonly string[];
/** The version groups with Pokémon-Amie. */
export declare const AMIE_GROUPS: readonly string[];
/** Pokémon-Amie and Refresh share the petting and message files: a list keeps the rows that name one of `groups` or no game. */
export declare function gameRows(file: object, groups: readonly string[]): object;
/** The species file of a forme, found through `indexes/forme-species.json`. */
export declare function speciesOfForme(core: Core, formeId: string, signal?: AbortSignal): Promise<string | undefined>;
export declare const speciesFile: (core: Core, id: string, signal?: AbortSignal) => Promise<SpeciesFile>;
/** The forme record and its current ID, read from its species file. Resolves renames. */
export declare function findForme(core: Core, formeId: string, signal?: AbortSignal): Promise<{
    current: string;
    forme: Forme;
} | undefined>;
/** The one Pokédex no version group lists. */
export declare const NATIONAL = "national";
/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export declare function buildHeldBy(core: Core, scope?: readonly string[]): ItemsNamespace['heldBy'];
export declare function buildEntities(core: Core): Pick<Dex, 'species' | 'moves' | 'items' | 'abilities' | 'locations' | 'locationAreas' | 'types' | 'natures' | 'games' | 'versionGroups' | 'generations' | 'learnMethods' | 'statusConditions' | 'effortLevels' | 'farmHarvests' | 'contests' | 'cooking' | 'eateries' | 'pelago' | 'refresh' | 'amie' | 'statRules' | 'battleRules' | 'trainers' | 'shops' | 'battleFacilities'> & {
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
import type { Dex, ViewEvolutionNamespace } from './dex.js';
import { type FormePresence } from './evolutionStatus.js';
import type { Evolution, EvolutionChain, VersionGroup } from './records.js';
/** The chain file of a species, or `undefined` for an unknown species. Every species sits in a chain. */
export declare function chainOfSpecies(core: Core, speciesId: string, signal?: AbortSignal): Promise<EvolutionChain | undefined>;
/** Edges of the chain that end at `formeId`, whatever the appearance, for the prevo egg walk. */
export declare function edgesInto(core: Core, formeId: string, signal?: AbortSignal): Promise<readonly Evolution[]>;
type PresenceOfFormes = (formes: readonly string[], signal?: AbortSignal) => Promise<readonly FormePresence[]>;
/** The evolution reads as of one group. `chain` keeps absent edges, `evolvesInto` and `evolvesFrom` skip them. */
export declare function buildViewEvolution(plain: Dex['evolution'], group: VersionGroup, presenceOf: PresenceOfFormes): ViewEvolutionNamespace;
export declare function buildEvolution(core: Core): Dex['evolution'];
export {};

// ===== evolutionStatus.d.ts =====
import type { Evolution, EvolutionMethod, VersionGroupId } from './records.js';
/** Whether an edge, a forme or a method's game holds in a version group. `unknown` means no source speaks. */
export type EvolutionStatus = 'present' | 'absent' | 'unknown';
/** What presence says about one forme in the group. */
export type FormePresence = 'present' | 'absent' | 'unknown';
export interface EdgeStatusInput {
    /** The group's `mechanics.evolution`. */
    mechanic: 'present' | 'absent' | 'not-in-sources';
    /** Presence of the forme at the earlier end of the edge in the group. */
    from: FormePresence;
    /** Presence of the forme at the later end of the edge in the group. */
    to: FormePresence;
    /** The edge's stored `absentIn`. */
    absentIn: readonly VersionGroupId[];
    /** The group the status is for. */
    group: VersionGroupId;
}
/**
 * Edge status in one version group, decided in order:
 * 1. The group's `evolution` mechanic. `not-in-sources` makes every edge `unknown`, `absent` makes it `absent`.
 * 2. Forme presence. An absent end makes the edge `absent`, else an unknown end makes it `unknown`.
 * 3. A source that drops the edge (`absentIn`) makes it `absent`.
 * Anything left is `present`.
 */
export declare function evolutionStatus({ mechanic, from, to, absentIn, group }: EdgeStatusInput): EvolutionStatus;
/** One method of an edge in one group. `recorded` is true when PokeAPI recorded the method there. False means no source speaks, never that the method fails. */
export interface EvolutionMethodView {
    method: EvolutionMethod;
    recorded: boolean;
}
/** An edge read in one version group. */
export interface EvolutionAt {
    status: EvolutionStatus;
    methods: EvolutionMethodView[];
}
/** The edge in one group: its status and every method, each marked `recorded` or not. */
export declare function evolutionAt(edge: Evolution, input: Omit<EdgeStatusInput, 'absentIn'>): EvolutionAt;
/** A presence roster as `presence/<group>.json` holds one kind of entity. */
export interface PresenceRoster {
    present?: readonly string[];
    unknown?: readonly string[];
}
/** One kind's roster as the build writes it, with `present` always there. */
export interface Roster extends PresenceRoster {
    present: readonly string[];
    unobtainable?: readonly string[];
}
/** One version group's rosters. A kind with no key is `not-in-sources`. */
export type GroupRoster = Readonly<Partial<Record<'formes' | 'moves' | 'abilities' | 'items', Roster>>>;
/** An ID in neither list is absent. A group with no roster for the kind says nothing, so the ID is `unknown`. */
export declare function presenceIn(roster: PresenceRoster | undefined, id: string): FormePresence;

// ===== exports.d.ts =====
export { PkdexError } from './errors.js';
export type { PkdexErrorCode } from './errors.js';
export type * from './records.js';
export { isMissing } from './missing.js';
export type { Missing, MissingCode } from './missing.js';
export { applyOverlay } from './overlay.js';
export type { History, Overlay } from './overlay.js';
export type * from './dex.js';
export type { Filter, FieldFilter } from './filters.js';
export type { DexOptions, DataReader, DataSource } from './options.js';
export { evolutionAt, evolutionStatus, presenceIn } from './evolutionStatus.js';
export type { EdgeStatusInput, EvolutionAt, EvolutionMethodView, EvolutionStatus, FormePresence, PresenceRoster } from './evolutionStatus.js';

// ===== filters.d.ts =====
import { type Missing } from './missing.js';
import type { NonEmptyArray } from './records.js';
/** The values a filter can name: a missing marker is not one, so it matches only `{ not }`. */
type Plain<V> = Exclude<NonNullable<V>, Missing>;
type Scalar<V> = V extends readonly (infer E)[] ? E : V;
type Numeric<V> = [Extract<NonNullable<V>, number>] extends [never] ? never : {
    min?: number;
    max?: number;
};
type AllOf<V> = V extends readonly (infer E)[] ? {
    all: NonEmptyArray<E>;
} : never;
/** One field's filter: a value (equals, or contains for an array field), a non-empty array (any of), `{ not }`, `{ all }` or `{ min, max }`. */
export type FieldFilter<V> = Scalar<Plain<V>> | NonEmptyArray<Scalar<Plain<V>>> | {
    not: Scalar<Plain<V>> | NonEmptyArray<Scalar<Plain<V>>>;
} | AllOf<Plain<V>> | Numeric<V>;
/** Fields an index row carries that no filter takes: the head and the forme appearances kept for `bySource`. */
type RowHead = 'id' | 'name' | 'sourceIds' | 'appearances';
/** The filter an index row accepts: every field except the head and lookup-only fields, combined with AND. */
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
/** Encounter condition slugs in the data tree, verbatim from PokeAPI except honey-tree-munchlax, which pkdex adds. */
export type EncounterCondition = "alolan-diglett-found-10" | "alolan-diglett-found-100" | "alolan-diglett-found-150" | "alolan-diglett-found-20" | "alolan-diglett-found-30" | "alolan-diglett-found-40" | "alolan-diglett-found-5" | "alolan-diglett-found-50" | "alolan-diglett-found-75" | "backlot-mentioned" | "backlot-not-mentioned" | "berry-tree-type-blue" | "berry-tree-type-green" | "berry-tree-type-pink" | "berry-tree-type-purple" | "berry-tree-type-red" | "berry-tree-type-yellow" | "bug-catching-contest-no" | "bug-catching-contest-yes" | "coins-100" | "coins-1000" | "coins-120" | "coins-1200" | "coins-150" | "coins-1500" | "coins-180" | "coins-200" | "coins-2100" | "coins-2222" | "coins-230" | "coins-2500" | "coins-2680" | "coins-2800" | "coins-2880" | "coins-3333" | "coins-4600" | "coins-500" | "coins-5400" | "coins-5500" | "coins-5555" | "coins-620" | "coins-6500" | "coins-6666" | "coins-700" | "coins-750" | "coins-800" | "coins-8300" | "coins-8888" | "coins-9999" | "defeated-ghetsis" | "first-party-pokemon-high-friendship" | "friend-safari-slot-1" | "friend-safari-slot-2" | "friend-safari-slot-3" | "great-marsh-daily-slot-1-of-32" | "great-marsh-daily-slot-15-of-32" | "great-marsh-daily-slot-2-of-32" | "great-marsh-daily-slot-3-of-32" | "great-marsh-daily-slot-4-of-32" | "great-marsh-daily-slot-5-of-32" | "great-marsh-daily-slot-none" | "headbutt-tree-common" | "headbutt-tree-rare" | "headbutt-tree-secret" | "honey-tree-group-a" | "honey-tree-group-b" | "honey-tree-group-c" | "honey-tree-munchlax" | "item-adamant-orb" | "item-armor-fossil" | "item-claw-fossil" | "item-clear-bell" | "item-cover-fossil" | "item-dark-stone" | "item-dome-fossil" | "item-fossilized-bird" | "item-fossilized-dino" | "item-fossilized-drake" | "item-fossilized-fish" | "item-helix-fossil" | "item-ice-key" | "item-iron-key" | "item-light-stone" | "item-lunar-wing" | "item-lustrous-orb" | "item-odd-keystone" | "item-old-amber" | "item-plume-fossil" | "item-reins-of-unity" | "item-root-fossil" | "item-skull-fossil" | "item-tidal-bell" | "johto-safari-blocks-forest-min-10" | "johto-safari-blocks-forest-min-14" | "johto-safari-blocks-forest-min-15" | "johto-safari-blocks-forest-min-18" | "johto-safari-blocks-forest-min-20" | "johto-safari-blocks-forest-min-28" | "johto-safari-blocks-forest-min-3" | "johto-safari-blocks-forest-min-35" | "johto-safari-blocks-forest-min-4" | "johto-safari-blocks-forest-min-42" | "johto-safari-blocks-forest-min-49" | "johto-safari-blocks-forest-min-5" | "johto-safari-blocks-forest-min-56" | "johto-safari-blocks-forest-min-8" | "johto-safari-blocks-inactive" | "johto-safari-blocks-peak-min-10" | "johto-safari-blocks-peak-min-15" | "johto-safari-blocks-peak-min-21" | "johto-safari-blocks-peak-min-24" | "johto-safari-blocks-peak-min-28" | "johto-safari-blocks-peak-min-3" | "johto-safari-blocks-peak-min-35" | "johto-safari-blocks-peak-min-4" | "johto-safari-blocks-peak-min-42" | "johto-safari-blocks-peak-min-49" | "johto-safari-blocks-peak-min-5" | "johto-safari-blocks-peak-min-56" | "johto-safari-blocks-peak-min-6" | "johto-safari-blocks-peak-min-63" | "johto-safari-blocks-peak-min-8" | "johto-safari-blocks-plains-min-10" | "johto-safari-blocks-plains-min-12" | "johto-safari-blocks-plains-min-14" | "johto-safari-blocks-plains-min-15" | "johto-safari-blocks-plains-min-2" | "johto-safari-blocks-plains-min-24" | "johto-safari-blocks-plains-min-28" | "johto-safari-blocks-plains-min-3" | "johto-safari-blocks-plains-min-35" | "johto-safari-blocks-plains-min-4" | "johto-safari-blocks-plains-min-49" | "johto-safari-blocks-plains-min-5" | "johto-safari-blocks-plains-min-6" | "johto-safari-blocks-water-min-10" | "johto-safari-blocks-water-min-12" | "johto-safari-blocks-water-min-13" | "johto-safari-blocks-water-min-14" | "johto-safari-blocks-water-min-15" | "johto-safari-blocks-water-min-16" | "johto-safari-blocks-water-min-18" | "johto-safari-blocks-water-min-2" | "johto-safari-blocks-water-min-20" | "johto-safari-blocks-water-min-24" | "johto-safari-blocks-water-min-28" | "johto-safari-blocks-water-min-3" | "johto-safari-blocks-water-min-35" | "johto-safari-blocks-water-min-4" | "johto-safari-blocks-water-min-42" | "johto-safari-blocks-water-min-49" | "johto-safari-blocks-water-min-5" | "johto-safari-blocks-water-min-6" | "johto-safari-blocks-water-min-7" | "johto-safari-blocks-water-min-8" | "johto-safari-blocks-water-min-9" | "max-den-rarity-common" | "max-den-rarity-rare" | "max-den-rarity-special" | "max-den-rating-1-star" | "max-den-rating-2-star" | "max-den-rating-3-star" | "max-den-rating-4-star" | "max-den-rating-5-star" | "other-captured-all-ultra-beasts" | "other-captured-reshiram-or-zekrom" | "other-castform-in-party" | "other-caught-articuno" | "other-caught-moltres" | "other-caught-zapdos" | "other-choose-regidrago-pattern" | "other-choose-regieleki-pattern" | "other-complete-mt-battle" | "other-correct-password" | "other-dialga-or-palkia-in-party" | "other-dialga-palkia-in-party" | "other-eat-curry-with-cobalion-terrakion-virizion" | "other-event-arceus-in-party" | "other-find-50-cavern-footprints" | "other-find-50-grassland-footprints" | "other-find-50-iron-will-footprints" | "other-found-11-times-roaming" | "other-giratina-not-caught-in-distortion-world" | "other-groudon-kyogre-in-party" | "other-grow-iceroot-carrot" | "other-grow-shaderoot-carrot" | "other-level-100-pokemon-in-party" | "other-nicknamed-cold-item-regice-regirock-registeel3" | "other-raikou-entei-in-party" | "other-received-kanto-starter" | "other-regirock-regice-registeel-in-party" | "other-regirock-regice-registeel-regieleki-regidrago-in-party" | "other-reshiram-zekrom-in-party" | "other-scan-qr-code" | "other-snorlax-11-beat-league" | "other-talk-to-cynthias-grandmother" | "other-talked-to-32-people" | "other-talked-to-32-people-underground" | "other-tornadus-thundurus-in-party" | "other-uxie-mesprit-azelf-in-party" | "other-virtual-console" | "other-witness-galarian-bird-fight" | "radar-off" | "radar-on" | "radio-hoenn" | "radio-off" | "radio-sinnoh" | "save-data-from-lets-go-eevee" | "save-data-from-lets-go-pikachu" | "season-autumn" | "season-spring" | "season-summer" | "season-winter" | "slot2-emerald" | "slot2-firered" | "slot2-leafgreen" | "slot2-none" | "slot2-ruby" | "slot2-sapphire" | "special-encounter-couldnt-capture-before" | "starter-bulbasaur" | "starter-charmander" | "starter-chespin" | "starter-fennekin" | "starter-froakie" | "starter-grookey" | "starter-scorbunny" | "starter-sobble" | "starter-squirtle" | "story-progress-awakened-beasts" | "story-progress-beat-elite-four-round-two" | "story-progress-beat-galactic-coronet" | "story-progress-beat-olivias-trial" | "story-progress-beat-red" | "story-progress-beat-team-galactic-iron-island" | "story-progress-before-hall-of-fame" | "story-progress-before-national-dex" | "story-progress-catch-all-shadow-pokemon" | "story-progress-catch-five-ultra-beasts" | "story-progress-cure-eldritch-nightmares" | "story-progress-defeat-jupiter" | "story-progress-defeat-mars" | "story-progress-defeated-groudon-or-kyogre" | "story-progress-finished-looker-sidequest" | "story-progress-hall-of-fame" | "story-progress-juniper-cave-of-being" | "story-progress-master-dojo-complete-first-trial" | "story-progress-master-dojo-complete-third-trial" | "story-progress-national-dex" | "story-progress-oak-eterna-city" | "story-progress-quake-badge" | "story-progress-receive-tm-from-claire" | "story-progress-returned-machine-part" | "story-progress-save-village-from-glastrier-spectrier" | "story-progress-vermilion-copycat" | "story-progress-zephyr-badge" | "swarm-no" | "swarm-yes" | "time-04-00-to-19-59" | "time-20-00-to-21-59" | "time-21-00-to-03-59" | "time-day" | "time-minute-00-to-19" | "time-minute-20-to-39" | "time-minute-40-to-59" | "time-morning" | "time-night" | "trade-abra" | "trade-any-pokemon" | "trade-bagon" | "trade-bellossom" | "trade-bellsprout" | "trade-boldore" | "trade-bonsly" | "trade-buizel" | "trade-bunnelby" | "trade-chansey" | "trade-cinccino" | "trade-clefairy" | "trade-corsola-galar" | "trade-cottonee" | "trade-cubone" | "trade-darumaka-galar" | "trade-ditto" | "trade-dragonair" | "trade-drowzee" | "trade-dugtrio" | "trade-emolga" | "trade-excadrill" | "trade-exeggutor" | "trade-farfetchd-galar" | "trade-finneon" | "trade-forretress" | "trade-frosmoth" | "trade-gloom" | "trade-golduck" | "trade-growlithe" | "trade-haunter" | "trade-hippowdon" | "trade-kangaskhan" | "trade-krabby" | "trade-lickitung" | "trade-machop" | "trade-mantine" | "trade-maractus" | "trade-marowak" | "trade-medicham" | "trade-meowth-galar" | "trade-minccino" | "trade-mr-mime-galar" | "trade-nidoran-f" | "trade-nidoran-m" | "trade-nidorina" | "trade-nidorino" | "trade-obstagoon" | "trade-petilil" | "trade-pikachu" | "trade-poliwhirl" | "trade-ponyta" | "trade-ponyta-galar" | "trade-raichu" | "trade-ralts" | "trade-skitty" | "trade-slakoth" | "trade-slowbro" | "trade-spearow" | "trade-stunfisk-galar" | "trade-surskit" | "trade-tangela" | "trade-togepi-or-togetic" | "trade-toxel" | "trade-trapinch" | "trade-vanillish" | "trade-venonat" | "trade-volbeat" | "trade-weezing-galar" | "trade-wooper" | "trade-yamask-galar" | "trade-zigzagoon-galar" | "trash-can-type-daily" | "trash-can-type-thursday" | "trash-can-type-tuesday" | "tv-option-blue" | "tv-option-red" | "weather-fog" | "weather-intense-sun" | "weather-normal" | "weather-overcast" | "weather-raining" | "weather-sandstorm" | "weather-snowing" | "weather-snowstorm" | "weather-thunderstorm" | "weekday-friday" | "weekday-monday" | "weekday-saturday" | "weekday-sunday" | "weekday-thursday" | "weekday-tuesday" | "weekday-wednesday";

// ===== generated/sprite-vocabulary.d.ts =====
/** `<set>/<variant>` → `<folder>/<extension>` below the sprite base. */
export declare const SPRITE_FILES: Readonly<Record<string, string>>;
/** An item's single sprite: `<folder>/<stem>.<extension>`. */
export declare const ITEM_SPRITE: {
    readonly folder: "items";
    readonly extension: "png";
};

// ===== generated/version.d.ts =====
/** The package version the jsDelivr default source pins to. */
export declare const PACKAGE_VERSION = "<version>";
/** The `schemaVersion` this client reads. A data tree with another value is rejected. */
export declare const SCHEMA_VERSION = 2;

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
/** The current ID behind an old or current one, or `undefined`. */
type Resolve = (id: string, signal?: AbortSignal) => Promise<string | undefined>;
/** `scope` is the current version group ID of a view. Without it, each lookup takes the default order. */
export declare function buildLearnsets(core: Core, resolveMethod: Resolve, scope?: string): Pick<Dex, 'learnsets'> & {
    learners: Dex['moves']['learners'];
};
export {};

// ===== loader.d.ts =====
import type { Meta } from './records.js';
import type { DataReader } from './source.js';
export declare function deepFreeze<T>(value: T): T;
/** Rejects with the signal's reason on abort. The underlying promise keeps running for any other waiter. */
export declare function raceAbort<T>(promise: Promise<T>, signal: AbortSignal | undefined): Promise<T>;
/**
 * Reads, parses, freezes and caches data-tree files. Concurrent loads of one path share one read, a failed load
 * is never cached, and the first read of any data file checks `meta.json`.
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

// ===== machines.d.ts =====
import type { Core } from './core.js';
import type { MachinesNamespace } from './dex.js';
/** The machines of one version group. `group` is a current ID. A DLC group keeps its own table. */
export declare function buildMachines(core: Core, group: string): MachinesNamespace;

// ===== missing.d.ts =====
/** Why a value is missing. */
export type MissingCode = 'no-source' | 'did-not-exist' | 'none-in-this-game';
/**
 * A value that is missing, written where the value belongs. It reads in the raw JSON without the library.
 * `no-source`: no source supplies the value. `did-not-exist`: the mechanic or thing did not exist in that game.
 * `none-in-this-game`: an optional field the snapshot has that has no value in that game.
 */
export interface Missing {
    /** Why the value is missing. */
    missing: MissingCode;
    /** A plain sentence that gives the cause and never names the game. */
    note: string;
}
/** The fixed note for each code. A note gives the cause and never names the game, so equal causes give equal markers. */
export declare const NOTES: Readonly<Record<MissingCode, string>>;
/**
 * The places only a version group overlay fills with a marker, as `field` or `field.key` per record, so the record type does not list `Missing` there.
 * The overlay schemas and the view types both read this list.
 */
export declare const OVERLAY_ONLY_PLACES: {
    readonly Move: readonly ["type", "power", "accuracy", "pp", "critRatio", "cooldown", "duration", "windUpFrames", "executionFrames", "range", "plusMove", "rogueMega", "styles", "effect", "shortEffect", "statChanges", "ailments", "drain", "recoil", "heal", "multihit", "ohko", "hpCut", "alwaysCrits", "breaksProtect", "stalling", "callsMove", "thawsTarget", "cures", "switchesTarget", "switchesUser", "crashDamage", "ignoresDefenseStages", "ignoresEvasionStages", "ignoresAbility", "typeImmunity", "accuracyPerHit", "noPpBoosts", "ignoresRedirection", "usableAsleep", "boostedBySheerForce", "stealsBoosts", "smartTarget", "defensiveStat", "offensiveStat", "offensiveStatOwner", "fixedDamage", "weather", "fieldEffect", "effectTurns"];
    readonly ShadowMove: readonly ["power", "effect", "shortEffect"];
    readonly Forme: readonly ["abilities", "abilities.H", "baseStats.atk", "hiddenAbilityUnreleased", "evYield"];
    readonly Species: readonly ["eggGroups"];
    readonly PokemonType: readonly ["immuneTo"];
};
/** The marker for one code, with its fixed note. */
export declare const marker: (code: MissingCode) => Missing;
/** True for a missing marker. Plain JavaScript treats the marker object as truthy, so test with this and never with `if (value)`. */
export declare function isMissing(value: unknown): value is Readonly<Missing>;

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
type Call = [at: number | ((args: readonly unknown[]) => number), ...keys: string[]];
/** Every client call: where its options sit and which keys it takes beside `signal`. */
declare const CALLS: Record<string, Record<string, Call>>;
declare function checkKeys(name: string, options: unknown, keys: readonly string[], hint: string): void;
/** Wraps every method of the given namespaces so an unknown option key rejects with `bad-argument`. A method that `CALLS` does not list fails here, at construction. */
/** `dex.cap` takes the ordinary options, and a version group for its learnsets because it has no `at` view. */
export declare const CAP_CALLS: typeof CALLS;
export declare function strictOptions<N extends Record<string, object>>(namespaces: N, hint: string, calls?: Record<string, Record<string, Call>>): N;
export { checkKeys };
export type { DataReader, DataSource };

// ===== overlay.d.ts =====
/** One version group's differences from the snapshot: each field holds a value or a missing marker. */
export type Overlay = Readonly<Record<string, unknown>>;
/** The `history` of a record, keyed by version group ID in `version-groups.json` order. */
export type History = Readonly<Record<string, Overlay>>;
/**
 * The record as of one version group: the snapshot with the group's overlay laid over it, and `history` removed.
 * An overlay value replaces the whole snapshot value, an object or array included, and may add a field the snapshot lacks.
 * A group with no overlay gives the snapshot. Pure: no I/O, and the input is not changed.
 */
export declare function applyOverlay<R extends {
    history?: History;
}>(record: R, versionGroup: string): Omit<R, 'history'>;

// ===== parts.d.ts =====
import type { Core } from './core.js';
/**
 * A folder split into `index.json` and numbered parts. Nothing is read before the first call. A folder the source
 * lacks has no rows, so a `list` over it gives `[]` and a `get` gives `undefined`.
 */
export declare function splitFolder<Row extends {
    id: string;
    part: number;
}, Rec extends {
    id: string;
}>(core: Core, dir: string): {
    index: (signal?: AbortSignal) => Promise<{
        rows: Row[];
        byId: Map<string, Row>;
    }>;
    get(id: string, signal?: AbortSignal): Promise<Rec | undefined>;
};

// ===== places.d.ts =====
import type { Core } from './core.js';
import type { Dex, ItemsNamespace } from './dex.js';
/** `scope` is the game IDs a view answers for. Without it, every game answers. */
export declare function buildShopLookup(core: Core, scope?: readonly string[]): Dex['shops'];
export declare function buildPickups(core: Core, scope?: readonly string[]): ItemsNamespace['pickups'];

// ===== records.d.ts =====
import type { EncounterCondition, EncounterMethod } from './generated/encounters.js';
import type { Missing } from './missing.js';
import type { History } from './overlay.js';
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
export type Habitat = 'cave' | 'forest' | 'grassland' | 'mountain' | 'rare' | 'rough-terrain' | 'sea' | 'urban' | 'waters-edge';
export type BerryFlavor = 'spicy' | 'dry' | 'sweet' | 'bitter' | 'sour';
export type SimulatorTag = 'true-past' | 'past-unobtainable';
export type TypeImmunity = 'par' | 'brn' | 'psn' | 'tox' | 'frz' | 'powder' | 'prankster' | 'sandstorm' | 'hail';
export type SpeciesTag = 'legendary' | 'restricted-legendary' | 'sub-legendary' | 'mythical' | 'baby' | 'ultra-beast' | 'paradox' | 'starter';
export type FormeKind = 'default' | 'regional' | 'gender' | 'mega' | 'primal' | 'gmax' | 'totem' | 'transformation' | 'alternate';
export type LearnMethod = 'level-up' | 'machine' | 'tutor' | 'egg' | 'reminder' | 'form-change' | 'train' | 'xd-purification' | 'zygarde-cube' | 'light-ball-egg' | 'stadium-surfing-pikachu' | 'dream-world' | 'pokewalker' | 'alpha';
export type SpriteVariant = 'front' | 'front-shiny' | 'front-female' | 'front-shiny-female' | 'back' | 'back-shiny' | 'back-female' | 'back-shiny-female';
export type EncounterCoverage = 'none' | 'partial' | 'present' | 'species-and-levels' | 'species-and-levels-shared';
/** Whose wild file a game's `WildLevel` rows come from when the game also has encounter rows: its `own`, or one `shared` with other games. */
export type WildLevelFile = 'own' | 'shared';
export type HeldItemCoverage = 'present' | 'absent' | 'not-in-sources';
export interface SourceIds {
    /**
     * ID of the record in @pkmn/dex (Pokémon Showdown). Absent when @pkmn has no matching entry.
     * @source pkmn
     */
    showdown?: string;
    /**
     * Name of the record in PokeAPI. Absent when PokeAPI has no matching row.
     * @source pokeapi
     */
    pokeapi?: string;
}
/** Fields every keyed record carries. */
interface Keyed {
    /**
     * The pkdex ID, built from the source name by the ID rules and the crosswalk, and unique within its type.
     * @source derived
     */
    id: string;
    /**
     * English display name.
     * @source pkmn > pokeapi
     */
    name: string;
    /**
     * The IDs of the same record in each upstream source, written by the crosswalk step.
     * @source derived
     */
    sourceIds: SourceIds;
}
export interface Appearance {
    /**
     * The appearance ID, unique within its forme.
     * @source derived
     */
    id: AppearanceId;
    /**
     * English display name of the cosmetic look.
     * @source pkmn > pokeapi
     */
    name: string;
    /**
     * The IDs of the same look in each upstream source.
     * @source derived
     */
    sourceIds: SourceIds;
    /**
     * In metres, set only where it differs from the forme's.
     * @source pokeapi
     */
    height?: number;
    /**
     * The look's Pokéathlon stats, set only where they differ from the forme's.
     * @source pokeapi
     */
    pokeathlon?: PokeathlonStats;
    /**
     * Event distributions of this look, where `@pkmn` gives the look its own. The same shapes as on a forme. They do not enter learnsets.
     * @source pkmn
     */
    events?: FormeEvent[];
    /**
     * Set where the simulator labels this look as obtainable only from events. Never `false`.
     * @source pkmn
     */
    eventOnly?: true;
    /**
     * The simulator's encounters of this look.
     * @source pkmn
     */
    simulatorEncounters?: SimulatorEncounter[];
}
export interface FormeTrigger {
    /**
     * Items that cause the change. Any one of them is enough.
     * @source pkmn > curated:tables/forme-triggers.json
     */
    items?: ItemId[];
    /**
     * Ability the Pokémon needs for the change.
     * @source pkmn > curated:tables/forme-triggers.json
     */
    ability?: AbilityId;
    /**
     * Move the Pokémon needs to know for the change.
     * @source pkmn > curated:tables/forme-triggers.json
     */
    move?: MoveId;
    /**
     * Tera Type the Pokémon needs for the change.
     * @source pkmn > curated:tables/forme-triggers.json
     */
    teraType?: TypeId;
    /**
     * Closed list of conditions no other key can state.
     * @source curated:tables/forme-triggers.json
     */
    condition?: 'gigantamax' | 'fusion' | 'scripted' | 'costume';
    /**
     * Species the Pokémon fuses with. Present only with condition `fusion`.
     * @source curated:tables/forme-triggers.json
     */
    partner?: FormeId;
}
/** How the game gives a one-time Pokémon: as a gift, as an Egg, for a trade with a character, or as a fixed encounter the player battles. */
export type SpecialEncounterKind = 'gift' | 'egg' | 'trade' | 'static';
/**
 * A row of `indexes/forme-special-encounters/{formeId}.json`: one Pokémon a game gives, trades or places once. This is the full list of one-time Pokémon. It overlaps
 * PokeAPI's `gift`, `static` and `npc-trade` encounter rows and some of `Forme.events`, so do not add them up. A field the source does not fix is absent. A forme can
 * have several rows in one game, which differ in level, place or any other field.
 */
export interface SpecialEncounter {
    /**
     * The game that has the Pokémon.
     * @source pkhex > bulbapedia
     */
    game: GameId;
    /**
     * The forme. Where the game picks the forme at random, such as a Vivillon pattern, this is the species' base forme.
     * @source pkhex > bulbapedia
     */
    forme: FormeId;
    /**
     * The appearance, where it is not the default one.
     * @source pkhex
     */
    appearance?: AppearanceId;
    /**
     * `trade` and `egg` are PKHeX's. `gift` and `static` are set only where PokeAPI or Bulbapedia says so for this forme and game, and `kind` is absent elsewhere.
     * @source pkhex > pokeapi > bulbapedia
     */
    kind?: SpecialEncounterKind;
    /**
     * The level it arrives at. Absent where the game gives a range of levels or none, and in Champions, which has no levels.
     * @source pkhex
     */
    level?: number;
    /**
     * Where the player gets it. Absent where the game has no place, or the source's place matches none of pkdex's.
     * @source pkhex > pokeapi > bulbapedia
     */
    location?: LocationId;
    /**
     * The forme the player hands over in a trade. Absent where any Pokémon is taken and where no source says.
     * @source pokeapi > bulbapedia
     */
    asksFor?: FormeId;
    /**
     * Fixed gender.
     * @source pkhex > bulbapedia
     */
    gender?: Gender;
    /**
     * Fixed nature.
     * @source pkhex > bulbapedia
     */
    nature?: NatureId;
    /**
     * The fixed ability slot: `0`, `1` or `H` for the hidden ability.
     * @source pkhex > bulbapedia
     */
    abilitySlot?: '0' | '1' | 'H';
    /**
     * The IVs the game fixes, by stat, or `{perfect: n}` for `n` stats of 31. In Generations 1 and 2 the values are DVs from 0 to 15, and `spa` and `spd` are the one Special DV.
     * @source pkhex
     */
    ivs?: Partial<StatTable> | {
        perfect: number;
    };
    /**
     * Stat points by stat, in Champions only.
     * @source bulbapedia
     */
    statPoints?: Partial<StatTable>;
    /**
     * The moves it arrives with, where the game fixes them.
     * @source pkhex > bulbapedia
     */
    moves?: MoveId[];
    /**
     * The ball it arrives in.
     * @source pkhex
     */
    ball?: ItemId;
    /**
     * The item it holds.
     * @source pkhex > bulbapedia
     */
    heldItem?: ItemId;
    /**
     * The Tera Type, in Scarlet and Violet.
     * @source pkhex
     */
    teraType?: TypeId;
    /**
     * Set where it can never be shiny. Never `false`.
     * @source pkhex
     */
    shinyLocked?: true;
    /**
     * Set on a Titan Pokémon of Scarlet and Violet. Never `false`.
     * @source pkhex
     */
    titan?: true;
}
export type RaidKind = 'tera' | 'tera-event' | 'tera-seven-star' | 'max-raid' | 'max-raid-event' | 'crystal-den' | 'dynamax-adventure';
/** What a shop takes. `pokedollar` is Pokémon money, `coin` Game Corner coins, `poke-coupon` Colosseum's Poké Coupons. */
export type ShopCurrency = 'pokedollar' | 'coin' | 'battle-point' | 'watt' | 'league-point' | 'blueberry-point' | 'colorful-screw' | 'victory-point' | 'poke-coupon';
/** When a shop sells a line. `other` says the page adds a condition that is not one of these; its words are not shipped. */
export interface ShopCondition {
    /**
     * Gym badges needed.
     * @source bulbapedia
     */
    badges?: number;
    /**
     * Island trials passed, in Alola.
     * @source bulbapedia
     */
    trials?: number;
    /**
     * The game update that added the line.
     * @source bulbapedia
     */
    gameVersion?: string;
    /**
     * Needs the National Pokédex.
     * @source bulbapedia
     */
    nationalDex?: true;
    /**
     * Sold after the story.
     * @source bulbapedia
     */
    postgame?: true;
    /**
     * The page adds a condition not listed here.
     * @source bulbapedia
     */
    other?: true;
}
/** One thing a shop sells. */
export interface ShopStock {
    /**
     * The item.
     * @source bulbapedia
     */
    item: ItemId;
    /**
     * The price in `currency`.
     * @source bulbapedia
     */
    price: number;
    /**
     * What it takes.
     * @source bulbapedia
     */
    currency: ShopCurrency;
    /**
     * How many one purchase gives, where it is more than one.
     * @source bulbapedia
     */
    quantity?: number;
    /**
     * How many the shop sells in all, where a source says.
     * @source bulbapedia
     */
    limit?: number;
    /**
     * When the line is sold.
     * @source bulbapedia
     */
    condition?: ShopCondition;
}
/** `shops/{shopId}.json`: one shop table of one place. IDs can change between releases. */
export interface Shop {
    /**
     * The page's name and the table's place on it.
     * @source bulbapedia
     */
    id: string;
    /**
     * The games whose shop it is. A game covers its DLC.
     * @source bulbapedia
     */
    games: GameId[];
    /**
     * The location the shop is in. Absent for a shop that is in no pkdex location.
     * @source bulbapedia
     */
    location?: LocationId;
    /**
     * The counter or building, where the page names one.
     * @source bulbapedia
     */
    name?: string;
    /**
     * What it sells. The Colorful Screw prices are from za-textport.
     * @source bulbapedia
     */
    stock: ShopStock[];
}
/** A row of `shops/index.json`: a shop without its stock. */
export type ShopIndexRow = Omit<Shop, 'stock'>;
/** A row of `indexes/item-pickups/{itemId}.json`: an item lying at a location in one game. Gifts, purchases and berry trees are not rows. */
export interface ItemPickup {
    /**
     * The game.
     * @source bulbapedia
     */
    game: GameId;
    /**
     * Where it lies.
     * @source bulbapedia
     */
    location: LocationId;
    /**
     * The item.
     * @source bulbapedia
     */
    item: ItemId;
    /**
     * How many lie there, where more than one.
     * @source bulbapedia
     */
    count?: number;
    /**
     * Set for an item that cannot be seen.
     * @source bulbapedia
     */
    hidden?: true;
}
/**
 * A row of `indexes/forme-raids/{formeId}.json`: one Pokémon a group battle can offer in one game. A row says nothing about when an event ran. Rows of kind `max-raid` and
 * `dynamax-adventure` overlap the `max-raid` and `dynamax-adventure` rows of the encounters, so do not add them up.
 */
export interface Raid {
    /**
     * The game that offers the raid.
     * @source pkhex
     */
    game: GameId;
    /**
     * The forme of the raid Pokémon.
     * @source pkhex
     */
    forme: FormeId;
    /**
     * The appearance, where it is not the default one.
     * @source pkhex
     */
    appearance?: string;
    /**
     * What sort of raid it is.
     * @source pkhex
     */
    kind: RaidKind;
    /**
     * The map of a permanent Tera raid.
     * @source pkhex
     */
    map?: 'paldea' | 'kitakami' | 'blueberry';
    /**
     * Every place of the den. Absent for Tera raids and event dens, which no source places, and for the few ordinary dens PKHeX gives no place.
     * @source pkhex
     */
    locations?: string[];
    /**
     * The lowest star rank. Absent for event dens, Crystal dens and Dynamax Adventures.
     * @source pkhex
     */
    minStars?: number;
    /**
     * The highest star rank, absent with `minStars`.
     * @source pkhex
     */
    maxStars?: number;
    /**
     * The lowest level of the raid Pokémon.
     * @source pkhex
     */
    minLevel: number;
    /**
     * The highest level of the raid Pokémon.
     * @source pkhex
     */
    maxLevel: number;
    /**
     * The Tera type. Absent where it is random.
     * @source pkhex
     */
    teraType?: string;
    /**
     * The gender. Absent where it is random.
     * @source pkhex
     */
    gender?: 'M' | 'F' | 'N';
    /**
     * The fixed nature. Absent where it is random.
     * @source pkhex
     */
    nature?: string;
    /**
     * The ability slot. Absent where the slot is not fixed.
     * @source pkhex
     */
    abilitySlot?: '0' | '1' | 'H';
    /**
     * The moves. Absent where the Pokémon has the moves of its level.
     * @source pkhex
     */
    moves?: string[];
    /**
     * The IVs the game fixes, or the count of perfect IVs.
     * @source pkhex
     */
    ivs?: {
        perfect: number;
    } | Partial<StatTable>;
    /**
     * Whether it is never or always shiny. Absent where the raid leaves it to chance, and for Dynamax Adventures and Crystal dens, whose sources fix none.
     * @source pkhex
     */
    shiny?: 'never' | 'always';
    /**
     * The size, from 0 to 255. Absent where it is random.
     * @source pkhex
     */
    scale?: {
        min: number;
        max: number;
    };
    /**
     * The Dynamax Level. Absent for ordinary dens, where it varies.
     * @source pkhex
     */
    dynamaxLevel?: number;
    /**
     * Set where the Pokémon can Gigantamax.
     * @source pkhex
     */
    gigantamax?: true;
    /**
     * `weight` over `total` is the chance of the row within the pool the game draws from: the pool of its star rank and map, or for an event, of its event at that `stage` of the story. Only Tera raids have it.
     * @source pkhex
     */
    weights?: {
        stage?: number;
        weight: number;
        total: number;
    }[];
}
/**
 * A row of `indexes/forme-event-outbreaks/{formeId}.json`: a mass outbreak that was sent out for a limited time. A row says nothing about when it ran. These are not the
 * game's ordinary mass outbreaks.
 */
export interface EventOutbreak {
    /**
     * The game that had the outbreak.
     * @source pkhex
     */
    game: GameId;
    /**
     * The forme of the outbreak Pokémon.
     * @source pkhex
     */
    forme: FormeId;
    /**
     * The appearance, where it is not the default one.
     * @source pkhex
     */
    appearance?: string;
    /**
     * The lowest level.
     * @source pkhex
     */
    minLevel: number;
    /**
     * The highest level.
     * @source pkhex
     */
    maxLevel: number;
    /**
     * Every place of the outbreak. Absent where none joins to a location.
     * @source pkhex
     */
    locations?: string[];
    /**
     * The fixed gender. Absent where it is random.
     * @source pkhex
     */
    gender?: 'M' | 'F' | 'N';
    /**
     * The ID of the ribbon or mark every Pokémon of the outbreak has.
     * @source pkhex
     */
    ribbon?: string;
    /**
     * The weathers of the places, from `normal`, `overcast`, `raining`, `thunderstorm`, `mist`, `snowing`, `snowstorm` and `sandstorm`.
     * @source pkhex
     */
    weather?: string[];
    /**
     * Set where every Pokémon of the outbreak is shiny.
     * @source pkhex
     */
    shiny?: 'always';
    /**
     * The size, from 0 to 255. Absent where it is random.
     * @source pkhex
     */
    scale?: {
        min: number;
        max: number;
    };
}
export interface FormeEvent {
    /**
     * Generation of the distribution.
     * @source pkmn > pkhex > bulbapedia
     */
    generation: Generation;
    /**
     * Level the Pokémon is given at. A Champions gift reads 50, the level Champions battles every Pokémon at, because Champions has no levels.
     * @source pkmn > pkhex > bulbapedia
     */
    level: number;
    /**
     * Moves the Pokémon is given with. Empty where the source fixes none.
     * @source pkmn > pkhex > bulbapedia
     */
    moves: MoveId[];
    /**
     * `always` when the event is always shiny, `possible` when it may be. Absent when never.
     * @source pkmn > pkhex > bulbapedia
     */
    shiny?: 'always' | 'possible';
    /**
     * Fixed gender of the event Pokémon.
     * @source pkmn > pkhex > bulbapedia
     */
    gender?: Gender;
    /**
     * Fixed nature of the event Pokémon.
     * @source pkmn > pkhex > bulbapedia
     */
    nature?: NatureId;
    /**
     * Abilities the event Pokémon may have.
     * @source pkmn > pkhex > bulbapedia
     */
    abilities?: AbilityId[];
    /**
     * Whether the event Pokémon may have its hidden ability.
     * @source pkmn > pkhex > bulbapedia
     */
    hiddenAbility?: boolean;
    /**
     * Fixed IVs, for the stats the event sets.
     * @source pkmn > pkhex > bulbapedia
     */
    ivs?: Partial<StatTable>;
    /**
     * Number of guaranteed perfect IVs.
     * @source pkmn > pkhex > bulbapedia
     */
    perfectIvs?: number;
    /**
     * Ball the event Pokémon comes in.
     * @source pkmn > pkhex > bulbapedia
     */
    ball?: ItemId;
    /**
     * Version group of the event, for one from Brilliant Diamond and Shining Pearl, Legends: Arceus or Legends: Z-A.
     * @source pkmn > pkhex > bulbapedia
     */
    versionGroup?: VersionGroupId;
    /**
     * Set on an event Egg that hatches in Emerald. Never `false`.
     * @source pkmn > pkhex > bulbapedia
     */
    emeraldEgg?: true;
    /**
     * Stat points by stat, on a Champions gift.
     * @source bulbapedia > serebii
     */
    statPoints?: Partial<StatTable>;
    /**
     * The first day of a Champions gift, as `YYYY-MM-DD`.
     * @source bulbapedia > serebii
     */
    startDate?: string;
    /**
     * The last day of a Champions gift, as `YYYY-MM-DD`. Absent where the gift has no end.
     * @source bulbapedia > serebii
     */
    endDate?: string;
}
/** One encounter as the simulator lists it, apart from `events`. The source names no game. */
export interface SimulatorEncounter {
    /**
     * Generation of the encounter.
     * @source pkmn
     */
    generation: Generation;
    /**
     * Level of the Pokémon.
     * @source pkmn
     */
    level: number;
    /**
     * Ball the Pokémon comes in.
     * @source pkmn
     */
    ball?: ItemId;
    /**
     * The most Egg moves it can know.
     * @source pkmn
     */
    maxEggMoves?: number;
    /**
     * `always` when it is always shiny, `possible` when it may be. Absent when never.
     * @source pkmn
     */
    shiny?: 'always' | 'possible';
    /**
     * Fixed gender.
     * @source pkmn
     */
    gender?: Gender;
    /**
     * Fixed nature.
     * @source pkmn
     */
    nature?: NatureId;
    /**
     * Fixed IVs, for the stats that have one.
     * @source pkmn
     */
    ivs?: Partial<StatTable>;
    /**
     * Abilities the Pokémon may have.
     * @source pkmn
     */
    abilities?: AbilityId[];
    /**
     * Set where the Pokémon may have its hidden ability. Never `false`.
     * @source pkmn
     */
    hiddenAbility?: true;
}
/** A description of a move, ability or item, with every version group that uses it. */
export interface DescriptionText {
    /**
     * The games' own text, with line breaks removed.
     *
     * @source pokeapi
     */
    text: string;
    /**
     * The version groups that show this text, oldest first. A version group is in at most one entry of a record.
     *
     * @source pokeapi
     */
    versionGroups: VersionGroupId[];
}
/** The Pokédex entry of a species in one game. */
export interface FlavorText {
    /**
     * The game ID, such as `red` or `sword`.
     * @source pokeapi
     */
    game: string;
    /**
     * The entry, with the games' line breaks removed.
     * @source pokeapi
     */
    text: string;
}
/** A Shadow Pokémon of Colosseum or XD: the forme as the player snags it. The item it holds is in `heldItems`. A game can have two rows for one forme, which differ in level, heart gauge or moves. */
export interface ShadowPokemon {
    /**
     * The game that has the Shadow Pokémon.
     * @source bulbapedia
     */
    game: 'colosseum' | 'xd';
    /**
     * The level it is snagged at.
     * @source pkhex > bulbapedia
     */
    level: number;
    /**
     * The size of the heart gauge the player empties before the Pokémon can be purified.
     * @source pkhex > bulbapedia
     */
    heartGauge: number;
    /**
     * The catch rate of this Shadow Pokémon, which can differ from the species'.
     * @source bulbapedia
     */
    catchRate: number;
    /**
     * The moves it has when snagged, one to four. The Shadow moves come first. In Colosseum the only Shadow move is the first one.
     * @source bulbapedia
     */
    moves: MoveId[];
    /**
     * The moves it learns on purification: `purificationMoves[i]` replaces `moves[i]`, one for each Shadow move.
     * @source pkhex > bulbapedia
     */
    purificationMoves: MoveId[];
    /**
     * Set where only the Japanese Colosseum offers it, through an e-Reader card.
     * @source pkhex
     */
    eReader?: true;
    /**
     * Where it is snagged with this level, heart gauge and moves. A game can have two rows for one forme.
     * @source pkhex
     */
    places?: ShadowPlace[];
}
export interface ShadowPlace {
    /**
     * The location.
     * @source pkhex
     */
    location: LocationId;
    /**
     * Set where the Pokémon can be snagged again here after it was missed. Never `false`.
     * @source pokeapi
     */
    rematch?: true;
}
export interface HeldItem {
    /**
     * The item Pokémon of this forme hold in the game.
     * @source pret > pokeapi
     */
    item: ItemId;
    /**
     * The game the rarity applies to.
     * @source pret > pokeapi
     */
    game: GameId;
    /**
     * Percent chance that the Pokémon holds the item, from 1 to 100.
     * @source pret > pokeapi
     */
    rarity: number;
}
/** Sprite set → variant → file stem. */
export type SpriteMap = Record<string, Partial<Record<SpriteVariant, string>>>;
export interface Forme extends Keyed {
    /**
     * Generation the forme was introduced in.
     * @source pkmn > pokeapi
     */
    introducedIn: Generation;
    /**
     * ID of the species that owns the forme.
     * @source derived
     */
    species: SpeciesId;
    /**
     * The forme part of the name, such as `Alola`. Empty for the default forme.
     * @source pkmn
     */
    formeName: string;
    /**
     * Showdown's labels for why the forme is `past`.
     * @source pkmn
     */
    simulatorTags?: SimulatorTag[];
    /**
     * What kind of forme it is.
     * @source curated:tables/forme-kinds.json
     */
    kind: FormeKind;
    /**
     * Region of a regional forme.
     * @source curated:tables/forme-kinds.json
     */
    region?: RegionId;
    /**
     * Types, first slot first.
     * @source pkmn
     * @history
     * @mechanic presence:type values
     */
    types: TypeId[];
    /**
     * Base stats.
     * @source pkmn
     * @history
     * @mechanic specialStat shape
     */
    baseStats: StatTable;
    /**
     * Ability by slot: `0` and `1` regular, `H` hidden, `S` special.
     * @source pkmn
     * @history
     * @mechanic abilities field; hiddenAbilities part
     */
    abilities: {
        '0': AbilityId;
        '1'?: AbilityId;
        H?: AbilityId;
        S?: AbilityId;
    };
    /**
     * Set where the hidden ability could not be obtained. Never `false`.
     * @source pkmn
     * @history
     * @mechanic hiddenAbilities field
     */
    hiddenAbilityUnreleased?: true;
    /**
     * Set where only a male can have the hidden ability, which is so in the Generation 5 games. Never `false`.
     * @source pkmn
     * @history
     * @mechanic hiddenAbilities field
     */
    hiddenAbilityMaleOnly?: true;
    /**
     * The statuses that turn the forme back into its base forme: `freeze` and `frostbite` on Shaymin's Sky Forme. No source states it for Legends: Z-A.
     * @source curated:scripts/build/statusMoves.ts
     */
    revertsOn?: StatusConditionId[];
    /**
     * Weight in kilograms. Left out on Gigantamax formes. A `no-source` marker where an exceptions entry says so.
     * @source pkhex > pkmn
     * @crosscheck pokeapi
     * @history
     * @mechanic none
     */
    weight?: number | Missing;
    /**
     * Height in metres. A `no-source` marker where an exceptions entry says so.
     * @source pkhex > pokeapi
     * @history
     * @mechanic none
     */
    height: number | Missing;
    /**
     * EVs given on defeat, for the stats that give any. A `no-source` marker where an exceptions entry says so.
     * @source pkhex > pokeapi
     * @history
     * @mechanic effortYield field
     */
    evYield: Partial<StatTable> | Missing;
    /**
     * Base experience given on defeat. A `no-source` marker where an exceptions entry says so.
     * @source xdcode > pkhex > pokeapi
     * @history
     * @mechanic none
     */
    baseExperience: number | Missing;
    /**
     * The forme's own friendship when caught, set only in a game where it differs from the species' `baseFriendship`.
     * @source za-textport
     * @history
     * @mechanic none
     */
    baseFriendship?: number;
    /**
     * Availability in the Generation 9 games.
     * @source pkmn
     */
    availability: Availability;
    /**
     * The forme this one is changed into from. Set on formes with a trigger.
     * @source pkmn
     */
    changesFrom?: FormeId;
    /**
     * The formes a battle-only forme returns to.
     * @source pkmn
     */
    revertsTo?: FormeId[];
    /**
     * Gender the forme is fixed to.
     * @source pkmn > curated:exceptions/forme-fixed-gender.json
     */
    fixedGender?: Gender;
    /**
     * What changes a Pokémon into this forme.
     * @source pkmn > curated:tables/forme-triggers.json
     */
    trigger?: FormeTrigger;
    /**
     * Fixed maximum HP. Only Shedinja has it.
     * @source pkmn
     */
    fixedMaxHp?: number;
    /**
     * Formes whose learnset this forme shares, when it has none of its own.
     * @source derived
     */
    learnsetFrom?: FormeId[];
    /**
     * Event distributions of the forme.
     * @source pkmn
     */
    events?: FormeEvent[];
    /**
     * Set where the simulator labels the forme as obtainable only from events. The label is the simulator's and names no game. Never `false`.
     * @source pkmn
     */
    eventOnly?: true;
    /**
     * The simulator's encounters of the forme. The source names no game.
     * @source pkmn
     */
    simulatorEncounters?: SimulatorEncounter[];
    /**
     * The female forme whose Egg can hatch into this one.
     * @source pkmn
     */
    mother?: FormeId;
    /**
     * Set on a forme that cannot Dynamax in Sword and Shield. Never `false`.
     * @source pkmn
     */
    cannotDynamax?: true;
    /**
     * The Pokéathlon stats of HeartGold and SoulSilver. A forme with appearances holds its default look's.
     * @source pokeapi
     */
    pokeathlon?: PokeathlonStats;
    /**
     * Set where a Pokémon of the forme can be switched between its looks. Never `false`.
     * @source curated:tables/switchable-appearances.json
     */
    switchableAppearances?: true;
    /**
     * Items Pokémon of the forme hold when the player gets them in a game, as PokeAPI lists them, one entry per item per game. Gold, Silver and Crystal have none in PokeAPI, so their rows are read from the pokegold and pokecrystal base data (`heldItemCoverage` notes the chances). In most games these are wild Pokémon. In Colosseum and XD see the game's held item coverage notes.
     * @source pret > pokeapi
     */
    heldItems?: HeldItem[];
    /**
     * The games where the forme is a Shadow Pokémon the player can snag, Colosseum first.
     * @source bulbapedia
     */
    shadowPokemon?: ShadowPokemon[];
    /**
     * Cosmetic looks of the forme, the default first. Present only when there are at least two.
     * @source pkmn > pokeapi
     */
    appearances?: Appearance[];
    /**
     * ID of the default appearance. Present only with `appearances`.
     * @source pkmn > pokeapi
     */
    defaultAppearance?: AppearanceId;
    /**
     * Sprite stems by set and variant. Absent when the forme has none.
     * @source pokeapi
     */
    sprites?: SpriteMap;
    /**
     * Each version group's differences from the snapshot, keyed by version group ID. The snapshot is scarlet-violet's final patch.
     * @source derived
     */
    history?: History;
}
export interface Species extends Keyed {
    /**
     * Generation the species was introduced in.
     * @source pkmn > pokeapi
     */
    introducedIn: Generation;
    /**
     * National Pokédex number.
     * @source pkmn
     */
    num: number;
    /**
     * English genus, such as `Seed Pokémon`.
     * @source pokeapi
     */
    category: string;
    /**
     * Capture rate, 0 to 255.
     * @source xdcode > pkhex > pokeapi
     * @history
     * @mechanic none
     */
    catchRate: number;
    /**
     * Base friendship. Generation 2's value is the engine's constant for every species, read from pokegold and pokecrystal.
     * @source pret > xdcode > pkhex > pokeapi
     * @history
     * @mechanic none
     */
    baseFriendship: number;
    /**
     * Name of the growth rate.
     * @source xdcode > pkhex > pokeapi
     * @history
     * @mechanic none
     */
    growthRate: string;
    /**
     * Egg groups.
     * @source pokeapi
     * @crosscheck pkmn
     * @history
     * @mechanic breeding field
     */
    eggGroups: string[];
    /**
     * Egg cycles to hatch.
     * @source pkhex > pokeapi
     * @history
     * @mechanic none
     */
    hatchCycles: number;
    /**
     * `true` where an egg can give the species, taken from its base forme. It does not follow from what breeds: Manaphy breeds, but no egg gives a Manaphy.
     * @source pkmn
     */
    canHatch?: true;
    /**
     * `genderless`, or the female share in eighths from 0 to 8.
     * @source xdcode > pkhex > pokeapi
     * @history
     * @mechanic none
     */
    genderRatio: 'genderless' | {
        female: number;
    };
    /**
     * Pokédex colour.
     * @source pokeapi
     */
    color: string;
    /**
     * Body shape.
     * @source pokeapi
     */
    shape: string;
    /**
     * Where the species lives, as FireRed and LeafGreen's Pokédex groups it. Left out for a species with none.
     * @source pokeapi
     */
    habitat?: Habitat;
    /**
     * Set where males and females look different. Never `false`.
     * @source pokeapi
     */
    genderDifferences?: true;
    /**
     * The Pokédex entries in English, one per game, in game order. Left out for a species with none.
     * @source pokeapi
     */
    flavorText?: FlavorText[];
    /**
     * IDs of the species' formes in @pkmn forme order.
     * @source derived
     */
    formes: FormeId[];
    /**
     * Tags from @pkmn flags and the curated tag tables. Only species carry tags.
     * @source derived
     */
    tags?: SpeciesTag[];
    /**
     * Each version group's differences from the snapshot, keyed by version group ID. The snapshot is scarlet-violet's final patch.
     * @source derived
     */
    history?: History;
}
export type MoveCategory = 'physical' | 'special' | 'status';
export type Fraction = [number, number];
/** A cut of HP a move makes (`ShadowMove.hpCut`): the share of its HP each affected Pokémon loses. */
export interface HpCut {
    /**
     * Who loses the HP: the user alone, or every Pokémon in the battle, the user included.
     * @source bulbapedia
     */
    target: 'user' | 'all';
    /**
     * The share of the HP lost, as `[numerator, denominator]`.
     * @source bulbapedia
     */
    fraction: Fraction;
    /**
     * The HP the fraction is taken of: the HP a Pokémon has when the effect applies, or its maximum HP.
     * @source bulbapedia
     */
    of: 'current' | 'max';
    /**
     * The cost is paid only by a user of this type: Curse costs a Ghost. Left out where every user pays.
     * @source bulbapedia
     */
    userType?: TypeId;
}
/** The values of a Legends: Z-A move's Plus Move or Rogue Mega Evolution variant (`Move.plusMove`, `Move.rogueMega`): its own power, left out where the variant has none, its cooldown, and its timing and range. */
export interface MoveVariant {
    /**
     * The variant's power, left out where the variant has none.
     * @source bulbapedia
     */
    power?: number;
    /**
     * How many times the variant hits, where the Legends: Z-A move list states a count. Left out where it states none.
     * @source bulbapedia
     */
    multihit?: number;
    /**
     * The variant's cooldown, in the unit of `Move.cooldown`.
     * @source za-textport
     */
    cooldown: number;
    /**
     * The variant's duration, read like `Move.duration`.
     * @source za-textport
     */
    duration: number;
    /**
     * The variant's wind-up, in frames.
     * @source za-textport
     */
    windUpFrames: number;
    /**
     * The variant's execution, in frames.
     * @source za-textport
     */
    executionFrames: number;
    /**
     * The variant's range.
     * @source za-textport
     */
    range: MoveRange;
    /**
     * The HP the Plus Move restores, where it differs from the plain move.
     * @source curated:scripts/history/zaPageFacts.ts
     */
    heal?: Fraction;
    /**
     * The share of the damage the Plus Move drains.
     * @source curated:scripts/history/zaPageFacts.ts
     */
    drain?: Fraction;
    /**
     * The chance in percent of the Plus Move's effect.
     * @source curated:scripts/history/zaPageFacts.ts
     */
    chance?: number;
    /**
     * The Plus Move's critical stage plus one, as `Move.critRatio`.
     * @source curated:scripts/history/zaPageFacts.ts
     */
    critRatio?: number;
}
/** The range of a Legends: Z-A move (`Move.range`), in the units of the za-textport dump, which names none. */
export interface MoveRange {
    /**
     * The minimum range.
     * @source za-textport
     */
    min: number;
    /**
     * The maximum range.
     * @source za-textport
     */
    max: number;
    /**
     * The effective range.
     * @source za-textport
     */
    effective: number;
}
/** A value of the Agile and Strong styles. The Standard style's value is the move's top-level field. A style left out is not known, not the same as Standard. */
export interface ByStyle<T> {
    /**
     * The Agile style's value.
     * @source bulbapedia
     */
    agile?: T;
    /**
     * The Strong style's value.
     * @source bulbapedia > serebii
     */
    strong?: T;
}
/**
 * The style values of a Legends: Arceus move (`Move.styles`): the Agile and Strong power, accuracy, `critRatio`, effect chance and shares of HP, and the action time and effect turns of all three styles.
 * The Agile style's accuracy is the standard style's. The Standard value of `critRatio`, `chance`, `drain`, `recoil`, `heal` and `hpCut` is the top-level field of the move, and a style value
 * stands only beside one.
 */
export interface MoveStyles {
    /**
     * The Agile style's power.
     * @source bulbapedia > serebii
     */
    agile?: {
        power: number;
    };
    /**
     * The Strong style's power, left out where it has none, and its accuracy (`always` where it never misses).
     * @source bulbapedia > serebii
     */
    strong?: {
        power?: number;
        accuracy: number | 'always';
    };
    /**
     * What the move adds to the action time after it is used (turn order: the higher the value, the later the next turn; a negative value brings it sooner). `user` is the user's
     * value in each style. `target` is the target's value, `standard` for the Standard and Strong styles (one shared value) and `agile` for the Agile style, and is left out for a move that has no target
     * values (21 of the 177 moves).
     * @source bulbapedia > serebii
     */
    actionTime: {
        user: {
            standard: number;
            agile: number;
            strong: number;
        };
        target?: {
            standard: number;
            agile: number;
        };
    };
    /**
     * The `critRatio` (critical-hit stage plus one) of the styles, where the move has a raised one.
     * @source bulbapedia > serebii
     */
    critRatio?: ByStyle<number>;
    /**
     * The chance in percent of the move's `statChanges` or `ailments`.
     * @source bulbapedia > serebii
     */
    chance?: ByStyle<number>;
    /**
     * The share of damage dealt that the user recovers.
     * @source bulbapedia > serebii
     */
    drain?: ByStyle<Fraction>;
    /**
     * The share of damage dealt that the user takes.
     * @source bulbapedia > serebii
     */
    recoil?: ByStyle<Fraction>;
    /**
     * The share of maximum HP the move heals.
     * @source bulbapedia > serebii
     */
    heal?: ByStyle<Fraction>;
    /**
     * The fraction of the move's cost in HP. Who pays, and of which HP, are those of the one `hpCut` entry of the move.
     * @source bulbapedia > serebii
     */
    hpCut?: ByStyle<Fraction>;
    /**
     * The turns each effect the move ships lasts, per style. Left out where the move ships no `statChanges` or `ailments`.
     * @source bulbapedia > serebii
     */
    turns?: {
        standard: number;
        agile: number;
        strong: number;
    };
}
/** The type IDs other than the Shadow type. `unknown` is the `???` type. */
export type StandardTypeId = 'bug' | 'dark' | 'dragon' | 'electric' | 'fairy' | 'fighting' | 'fire' | 'flying' | 'ghost' | 'grass' | 'ground' | 'ice' | 'normal' | 'poison' | 'psychic' | 'rock' | 'steel' | 'stellar' | 'unknown' | 'water';
/** The five contest types. */
export type ContestTypeId = 'cool' | 'beauty' | 'cute' | 'smart' | 'tough';
export interface ContestBlock {
    /**
     * The contest type of the move in this system.
     * @source pokeapi > bulbapedia
     */
    type: ContestTypeId;
    /**
     * A key of the effect table of the system in `contests.json`.
     * @source derived
     */
    effect: number;
    /**
     * The moves that may follow for a combination.
     * @source pokeapi > bulbapedia
     */
    combosInto?: MoveId[];
}
/** One block per contest system, each left out where the move is not in it. `contests.json` names the games of each. */
export interface MoveContests {
    /**
     * Ruby, Sapphire and Emerald.
     * @source pokeapi
     */
    contest?: ContestBlock;
    /**
     * Diamond, Pearl and Platinum.
     * @source pokeapi
     */
    superContest?: ContestBlock;
    /**
     * Omega Ruby and Alpha Sapphire.
     * @source bulbapedia
     */
    contestSpectacular?: ContestBlock;
    /**
     * Brilliant Diamond and Shining Pearl. `hype` is left out where it comes only from the groove.
     * @source bulbapedia
     */
    superContestShow?: {
        effect: number;
        hype?: number;
    };
}
export type ContestSystemId = keyof MoveContests;
/** `contests.json`. The effect tables are keyed by the number a move's block holds. */
export interface Contests {
    /**
     * The games of each block.
     * @source derived
     */
    systems: Record<ContestSystemId, {
        versionGroups: VersionGroupId[];
    }>;
    /**
     * The five contest types.
     * @source pokeapi
     */
    types: Record<ContestTypeId, {
        name: string;
        flavor: string;
        color: string;
        spectacularName?: string;
    }>;
    /**
     * The effects of `contest` blocks.
     * @source pokeapi
     */
    contestEffects: Record<string, {
        appeal: number;
        jam: number;
        text: string;
        effect: string;
    }>;
    /**
     * The effects of `superContest` blocks.
     * @source pokeapi
     */
    superContestEffects: Record<string, {
        appeal: number;
        text: string;
    }>;
    /**
     * The effects of `contestSpectacular` blocks, `text` being the sentence of the game.
     * @source bulbapedia
     */
    contestSpectacularEffects: Record<string, {
        appeal: number;
        jam: number;
        text: string;
    }>;
    /**
     * The effects of `superContestShow` blocks. `label` is wording by pkdex, not game text.
     * @source bulbapedia
     */
    superContestShowEffects: Record<string, {
        kind: 'none' | 'notes-not-judged' | 'groove-held' | 'dance-points-up' | 'hype-up' | 'hype-from-groove';
        label: string;
        seconds?: number;
        percent?: number;
        hypeBonus?: number;
        groove?: 'positive' | 'negative';
        baseHype?: number;
    }>;
}
export interface BerryGrowth {
    /**
     * The games the row holds in.
     * @source derived
     */
    versionGroups: VersionGroupId[];
    /**
     * Set on the Dream World row.
     * @source bulbapedia
     */
    place?: 'dream-world';
    /**
     * Total hours from planting to ripe.
     * @source bulbapedia
     */
    hours: number | Missing;
    /**
     * The number of Berries picked.
     * @source bulbapedia
     */
    yield?: {
        min: number;
        max: number;
    } | Missing;
    /**
     * Sun to Ultra Moon: the yield of phases 1 to 3 of Isle Aplenny.
     * @source bulbapedia
     */
    yieldByPhase?: number[];
    /**
     * The share of soil moisture lost each period.
     * @source bulbapedia
     */
    soilDrying?: {
        percent: number;
        everyHours: number;
    };
    /**
     * X and Y: the yield a watering adds.
     * @source bulbapedia
     */
    perWatering?: number;
    /**
     * X and Y: the yield weeding adds.
     * @source bulbapedia
     */
    perWeeding?: number;
    /**
     * X and Y: the yield removing a pest adds.
     * @source bulbapedia
     */
    perPest?: number;
    /**
     * X and Y: the species that infests the tree.
     * @source bulbapedia
     */
    pest?: SpeciesId;
    /**
     * The pair of Berries that mutates into this one.
     * @source bulbapedia
     */
    mutatesFrom?: ItemId[];
}
export interface BerryTaste {
    /**
     * The games the row holds in.
     * @source derived
     */
    versionGroups: VersionGroupId[];
    /**
     * Only the strengths above zero.
     * @source bulbapedia
     */
    flavors: Partial<Record<BerryFlavor, number>> | Missing;
    /**
     * Affects Pokéblocks and Poffins.
     * @source bulbapedia
     */
    smoothness?: number | Missing;
}
/** One of Ruby and Sapphire's twelve e-Reader Berries. The game has one item for them, so they are not items. */
export interface EReaderBerry {
    /**
     * The name of the Berry.
     * @source bulbapedia
     */
    name: string;
    /**
     * Ruby and Sapphire growth.
     * @source bulbapedia
     */
    growth: BerryGrowth[];
    /**
     * Ruby and Sapphire taste.
     * @source bulbapedia
     */
    taste: BerryTaste[];
    /**
     * What it does when held. Absent where it has no effect.
     * @source bulbapedia
     */
    heldEffect?: {
        kind: 'cure';
        status: string;
    } | {
        kind: 'restore-lowered-stat';
    };
}
export interface Berry {
    /**
     * Millimetres. Only Generation 3 and 4 values were confirmed.
     * @source pokeapi
     */
    size?: number;
    /**
     * Only Generation 3 and 4 values were confirmed.
     * @source pokeapi
     */
    firmness?: 'very-soft' | 'soft' | 'hard' | 'very-hard' | 'super-hard';
    /**
     * One row per set of games that grow it alike.
     * @source bulbapedia
     */
    growth?: BerryGrowth[];
    /**
     * One row per set of games where it tastes alike.
     * @source bulbapedia
     */
    taste?: BerryTaste[];
    /**
     * Sword and Shield: the curry rarity, 1 to 30.
     * @source bulbapedia
     */
    curry?: {
        versionGroups: VersionGroupId[];
        rarity: number;
    };
    /**
     * Mega Dimension donut values.
     * @source bulbapedia
     */
    donut?: {
        versionGroups: VersionGroupId[];
        flavors: Partial<Record<'sweet' | 'spicy' | 'sour' | 'bitter' | 'fresh', number>>;
        levelBoost: number;
        calories: number;
    };
    /**
     * On `enigma-berry` only.
     * @source bulbapedia
     */
    eReader?: EReaderBerry[];
}
/** One harvest of the Legends: Arceus farm, one entry of `farm-harvests.json`. */
export interface FarmHarvest {
    /**
     * The harvest.
     * @source derived
     */
    id: string;
    /**
     * The harvest's name.
     * @source bulbapedia
     */
    name: string;
    /**
     * The only game with the farm.
     * @source derived
     */
    versionGroup: 'legends-arceus';
    /**
     * Price in Pokédollars.
     * @source bulbapedia
     */
    cost: number;
    /**
     * Pokémon to catch before the crops are ripe.
     * @source bulbapedia
     */
    pokemonToCatch: number;
    /**
     * The number of the request that unlocks the harvest. Absent where it is open from the start.
     * @source bulbapedia
     */
    unlockedByRequest?: number;
    /**
     * What it yields. Any one of the items in `items`.
     * @source bulbapedia
     */
    crops: {
        items: ItemId[];
        min: number;
        max: number;
    }[];
    /**
     * What a bumper crop adds.
     * @source bulbapedia
     */
    bumperCrops?: {
        items: ItemId[];
        min: number;
        max: number;
    }[];
}
export interface StandardMove extends Keyed {
    /**
     * English display name. A group whose games spelled it another way holds that spelling in its history, from Bulbapedia.
     * @source pkmn > pokeapi
     * @history
     * @mechanic none
     */
    name: string;
    /**
     * Generation the move was introduced in.
     * @source pkmn
     */
    introducedIn: Generation;
    /**
     * The move's number.
     * @source pkmn
     */
    num: number;
    /**
     * Availability in the Generation 9 games.
     * @source pkmn
     */
    availability: Availability;
    /**
     * Type of the move.
     * @source pkmn
     * @history
     * @mechanic presence:type values
     */
    type: StandardTypeId;
    /**
     * Damage category.
     * @source pkmn
     * @history
     * @mechanic moveCategory shape
     */
    category: MoveCategory;
    /**
     * Base power. Absent on status moves and where @pkmn holds a placeholder.
     * @source pkmn
     * @history
     * @mechanic none
     */
    power?: number;
    /**
     * Accuracy, or `always` when the move never misses.
     * @source pkmn
     * @history
     * @mechanic accuracy field
     */
    accuracy: number | 'always';
    /**
     * Base PP.
     * @source pkmn
     * @history
     * @mechanic pp field
     */
    pp: number;
    /**
     * Priority bracket.
     * @source pkmn
     * @history
     * @mechanic none
     */
    priority: number;
    /**
     * Who the move hits, with @pkmn's target names.
     * @source pkmn
     * @history
     * @mechanic none
     */
    target: string;
    /**
     * Critical-hit stage. Absent when the move has none.
     * @source pkmn
     * @history
     * @mechanic none
     */
    critRatio?: number;
    /**
     * The cooldown a Legends: Z-A move has in place of PP, as the za-textport dump's shot table gives it (`WazaRecastTime`). It is the base cooldown in seconds, before the Pokémon's Speed and status conditions change the wait.
     * The dump states no unit: seconds rests on community analysis of the game, not on an official source. Only the Legends: Z-A and Mega Dimension history carries it, with a
     * `no-source` marker where the dump has no row. The snapshot and every other group have none. The variants have their own values in `plusMove` and `rogueMega`.
     * @source za-textport
     * @history
     * @mechanic none
     */
    cooldown?: number;
    /**
     * The duration of a Legends: Z-A move as the za-textport dump's shot table gives it (`EffectTime`), with no stated unit; 0 where the move has none. Only the Legends: Z-A and Mega Dimension history carries it, with a `no-source` marker where the dump has no row.
     * @source za-textport
     * @history
     * @mechanic none
     */
    duration?: number;
    /**
     * The frames a Legends: Z-A move takes to wind up (`ChargeFrame` of the za-textport dump's shot table). Only the Legends: Z-A and Mega Dimension history carries it, with a `no-source` marker where the dump has no row.
     * @source za-textport
     * @history
     * @mechanic none
     */
    windUpFrames?: number;
    /**
     * The frames a Legends: Z-A move takes to execute (`AttackLoopFrame` of the za-textport dump's shot table). Only the Legends: Z-A and Mega Dimension history carries it, with a `no-source` marker where the dump has no row.
     * @source za-textport
     * @history
     * @mechanic none
     */
    executionFrames?: number;
    /**
     * The minimum, maximum and effective range of a Legends: Z-A move, from the za-textport dump's shot table. No source states a unit or what 99 stands for. Only the Legends: Z-A and Mega Dimension history carries it, with a `no-source` marker where the dump has no row.
     * @source za-textport
     * @history
     * @mechanic none
     */
    range?: MoveRange;
    /**
     * The values of the Plus Move variant of a Legends: Z-A move, which has the same move with a power and cooldown of its own (the game numbers it 1000 above the base move). A variant ships only where Bulbapedia's power agrees with the
     * za-textport dump's for the variant row. Its cooldown, duration, frames and range come from the dump's shot table. The shipped Plus Move `power` is the dump's variant-row power, before the damage bonus: the page's figure is that power times the 20% bonus
     * Bulbapedia states for a neutral hit (30% when super effective), and the field holds neither multiplier. A move with no power has no `power` key. Only the Legends: Z-A and Mega Dimension history carries it. The snapshot and every other group have none, and a variant is no record of its own.
     * @source bulbapedia
     * @history
     * @mechanic none
     */
    plusMove?: MoveVariant;
    /**
     * The values of the Rogue Mega Evolution variant of a Legends: Z-A move: the version the game's Rogue Mega Evolution boss fights use (the game numbers it 2000 above the base move).
     * Only moves with such a variant have it. It ships where Bulbapedia's power equals the za-textport dump's for the variant row, and holds a `no-source` marker where the dump has the row and the page does not, or they differ.
     * Only the Legends: Z-A and Mega Dimension history carries it.
     * @source bulbapedia
     * @history
     * @mechanic none
     */
    rogueMega?: MoveVariant;
    /**
     * The Agile and Strong style values of a Legends: Arceus move, from Bulbapedia's move list where Serebii's move mastery page and the shipped power and accuracy agree with it (a status move has no Serebii table, so its Strong accuracy is Bulbapedia's alone). `agile.power` and
     * `strong.power` are the styles' powers (left out where the move has none); `strong.accuracy` is the Strong style's accuracy, or `always`. The Agile style's accuracy is the standard
     * style's, so it has no field. Only the `legends-arceus` history carries it, or a no-source marker where the sources disagree. The snapshot and every other group have none. Every move ships `actionTime` (the speed values, ticket 142), and `agile` and `strong` only where the move has a value that differs from the standard style's.
     * @source bulbapedia > serebii
     * @history
     * @mechanic none
     */
    styles?: MoveStyles;
    /**
     * Raw @pkmn flag names, with @pkmn's meanings.
     * @source pkmn
     * @history
     * @mechanic none
     */
    flags: string[];
    /**
     * `z` or `max` on Z, Max and G-Max moves.
     * @source derived
     */
    gimmick?: 'z' | 'max';
    /**
     * Long effect text: an upstream summary, not the game's description (that is `flavorText`). A text redaction may remove it.
     * @source pkmn
     * @history
     * @mechanic none
     */
    effect?: string;
    /**
     * Short effect text: an upstream summary, not the game's description (that is `flavorText`). A text redaction may remove it.
     * @source pkmn
     * @history
     * @mechanic none
     */
    shortEffect?: string;
    /**
     * The games' own description, per version group, from PokeAPI, and from Bulbapedia's copy of the game text where PokeAPI has none. Absent when no source has one. A view keeps the entry of its group, and a DLC view with none reads its base game's. A text redaction may remove it.
     *
     * @source pokeapi
     */
    flavorText?: DescriptionText[];
    /**
     * Contest values, one block per contest system.
     * @source pokeapi > bulbapedia
     */
    contests?: MoveContests;
    /**
     * Stat stage changes from boosts, self boosts and secondary effects. In Legends: Arceus, `forme` names the only forme of the user a change holds for, and `when` says the change
     * holds only while the user's offensive (`higher-offense`, which a tie counts as) or defensive (`higher-defense`) stats are the higher.
     * @source pkmn
     * @history
     * @mechanic none
     */
    statChanges?: {
        stat: Stat | 'accuracy' | 'evasion';
        stages: number;
        target: 'user' | 'target';
        chance?: number | Missing;
        forme?: string;
        when?: 'higher-offense' | 'higher-defense';
    }[];
    /**
     * The pairs of stats the user swaps (Power Shift in Legends: Arceus).
     * @source bulbapedia
     * @history
     * @mechanic none
     */
    swapsStats?: [Stat, Stat][];
    /**
     * Status conditions the move causes.
     * @source pkmn
     * @history
     * @mechanic none
     */
    ailments?: {
        status?: string;
        volatile?: string;
        oneOf?: string[];
        target: 'user' | 'target';
        chance?: number | Missing;
        turns?: number;
    }[];
    /**
     * Fraction of damage dealt that the user recovers.
     * @source pkmn
     * @history
     * @mechanic none
     */
    drain?: Fraction;
    /**
     * Fraction of damage dealt that the user takes.
     * @source pkmn
     * @history
     * @mechanic none
     */
    recoil?: Fraction;
    /**
     * Fraction of maximum HP the move heals.
     * @source pkmn
     * @history
     * @mechanic none
     */
    heal?: Fraction;
    /**
     * Hit count, or the range of hits.
     * @source pkmn
     * @history
     * @mechanic none
     */
    multihit?: number | [number, number];
    /**
     * Whether the move is a one-hit knockout.
     * @source pkmn
     * @history
     * @mechanic none
     */
    ohko?: boolean;
    /**
     * The share of HP that every successful use of the move takes from its user, a move that makes its user faint taking all of its current HP. A failed use, rounding and ability exceptions are in the effect text.
     * Left out where the source gives no cost that every successful use pays, so Curse and crash damage are not here. `legends-arceus` takes it from its own sources, and it is a `no-source` marker in the Z-A groups and for the Arceus moves those sources give no cost.
     * @source pkmn > bulbapedia > serebii
     * @history
     * @mechanic none
     */
    hpCut?: HpCut[];
    /**
     * Set where the move always lands a critical hit where one can happen.
     * @source pkmn
     * @history
     * @mechanic none
     */
    alwaysCrits?: true;
    /**
     * Set where the move breaks through protection such as Protect.
     * @source pkmn
     * @history
     * @mechanic none
     */
    breaksProtect?: true;
    /**
     * Set where success falls when moves of this kind are used in a row.
     * @source pkmn
     * @history
     * @mechanic none
     */
    stalling?: true;
    /**
     * Set where the move uses another move.
     * @source pkmn
     * @history
     * @mechanic none
     */
    callsMove?: true;
    /**
     * Set where the move thaws a frozen target.
     * @source pkmn
     * @history
     * @mechanic none
     */
    thawsTarget?: true;
    /**
     * The statuses the move cures, and on which side: `user` is the user or its team, `target` what the move hits. Only the moves a read page names have it.
     * It does not repeat `thawsTarget`.
     * @source curated:scripts/build/statusMoves.ts
     * @history
     * @mechanic none
     */
    cures?: StatusCure[];
    /**
     * Set where the move forces the target to switch out.
     * @source pkmn
     * @history
     * @mechanic none
     */
    switchesTarget?: true;
    /**
     * How the move switches its user out: `plain`, passing on its stat changes (`baton-pass`) or leaving a substitute (`shed-tail`).
     * @source pkmn
     * @history
     * @mechanic none
     */
    switchesUser?: 'plain' | 'baton-pass' | 'shed-tail';
    /**
     * Set where the user takes damage when the move fails to hit.
     * @source pkmn
     * @history
     * @mechanic none
     */
    crashDamage?: true;
    /**
     * Set where the move ignores the target's defense stages.
     * @source pkmn
     * @history
     * @mechanic none
     */
    ignoresDefenseStages?: true;
    /**
     * Set where the move ignores the target's evasion stages.
     * @source pkmn
     * @history
     * @mechanic none
     */
    ignoresEvasionStages?: true;
    /**
     * Set where the move ignores abilities that would affect it.
     * @source pkmn
     * @history
     * @mechanic none
     */
    ignoresAbility?: true;
    /**
     * How type immunity treats the move, only where it departs from the default: immunity stops damaging moves and not status moves. `applies` stops a status move, `ignored` lets a damaging move through, and a list lets the move through those types' immunities.
     * @source pkmn
     * @history
     * @mechanic none
     */
    typeImmunity?: 'ignored' | 'applies' | {
        ignored: TypeId[];
    };
    /**
     * Set where accuracy is checked for each hit.
     * @source pkmn
     * @history
     * @mechanic none
     */
    accuracyPerHit?: true;
    /**
     * Set where PP cannot be raised. Z-Moves do not carry it: they have 1 PP.
     * @source pkmn
     * @history
     * @mechanic none
     */
    noPpBoosts?: true;
    /**
     * Set where effects that redirect moves cannot redirect this one.
     * @source pkmn
     * @history
     * @mechanic none
     */
    ignoresRedirection?: true;
    /**
     * Set where the move can be used while asleep.
     * @source pkmn
     * @history
     * @mechanic none
     */
    usableAsleep?: true;
    /**
     * Set where Sheer Force boosts the move although the data shows no secondary effect.
     * @source pkmn
     * @history
     * @mechanic none
     */
    boostedBySheerForce?: true;
    /**
     * Set where the move takes the target's stat boosts.
     * @source pkmn
     * @history
     * @mechanic none
     */
    stealsBoosts?: true;
    /**
     * Set where the move hits each foe once where it can, as Dragon Darts does.
     * @source pkmn
     * @history
     * @mechanic none
     */
    smartTarget?: true;
    /**
     * The stat of the target the damage formula reads, where it is not the category's usual one.
     * @source pkmn
     * @history
     * @mechanic none
     */
    defensiveStat?: Stat;
    /**
     * The stat the damage formula attacks with, where it is not the category's usual one.
     * @source pkmn
     * @history
     * @mechanic none
     */
    offensiveStat?: Stat;
    /**
     * Set where the damage formula attacks with the target's stat and not the user's.
     * @source pkmn
     * @history
     * @mechanic none
     */
    offensiveStatOwner?: 'target';
    /**
     * The damage the move always does: a number of HP, or `level` for the user's level.
     * @source pkmn
     * @history
     * @mechanic none
     */
    fixedDamage?: number | 'level';
    /**
     * The weather the move starts and the turns it lasts before items change it.
     * @source pkmn
     * @history
     * @mechanic none
     */
    weather?: {
        id: string;
        turns: number;
    };
    /**
     * The effect the move puts on a side, a slot, the terrain or the whole field. `side` is set on the first two kinds. `turns` is the length of the effect the ID names, left out where it has none or code works it out.
     * @source pkmn
     * @history
     * @mechanic none
     */
    fieldEffect?: {
        kind: 'side' | 'slot' | 'terrain' | 'field';
        id: string;
        side?: 'user' | 'target';
        turns?: number;
    };
    /**
     * The turns the move's own effect lasts, where neither an ailment nor a field effect carries them. This is the simulator's own count.
     * @source pkmn
     * @history
     * @mechanic none
     */
    effectTurns?: number;
    /**
     * Showdown's labels for why the move is `past`.
     * @source pkmn
     */
    simulatorTags?: SimulatorTag[];
    /**
     * The Z-move effect of a base move.
     * @source pkmn
     */
    zMove?: {
        power?: number;
        boost?: Record<string, number>;
        effect?: string;
    };
    /**
     * The Max move a base move turns into.
     * @source pkmn
     */
    maxMove?: {
        power?: number;
        move: MoveId;
    };
    /**
     * The Z-crystal a Z-move needs.
     * @source pkmn
     */
    zCrystal?: ItemId;
    /**
     * The forme that uses a G-Max move.
     * @source pkmn
     */
    gmaxForme?: FormeId;
    /**
     * Each version group's differences from the snapshot, keyed by version group ID. The snapshot is scarlet-violet's final patch.
     * @source derived
     */
    history?: History;
}
/**
 * A Shadow move of Colosseum and XD, with PokeAPI values, and XD's own table values where the table has them. A field no source supplies holds a `no-source` marker.
 * The XD table describes XD. Of these moves Colosseum has only Shadow Rush, and the others read `absent` there, so a value taken from the table is XD's, and Rush's `history.colosseum` holds what differs there. It has no learnset rows.
 */
export interface ShadowMove extends Keyed {
    /** Generation the move was introduced in. @source pokeapi */
    introducedIn: Generation;
    /** The move's row in XD's move table. A `no-source` marker for a move the table has no row of the build can match. @source xdcode */
    num: number | Missing;
    /** Always `past`. @source derived */
    availability: 'past';
    /** The Shadow type. @source pokeapi */
    type: 'shadow';
    /** Damage category, PokeAPI's damage class. XD's table holds a class byte only for damaging moves, so it is not read. @source pokeapi */
    category: MoveCategory;
    /**
     * Base power. Absent where the move has none. XD's table wins over PokeAPI's.
     * @source xdcode > pokeapi
     * @history
     * @mechanic none
     */
    power?: number;
    /** Accuracy, or `always` when the move never misses. XD's table wins over PokeAPI's. @source xdcode > pokeapi */
    accuracy: number | 'always';
    /** Base PP. @source xdcode */
    pp: number | Missing;
    /** Priority bracket. XD's table wins over PokeAPI's. @source xdcode > pokeapi */
    priority: number;
    /** Who the move hits, with @pkmn's target names. XD's own target codes are not read. @source pokeapi */
    target: string;
    /** Critical-hit stage. A `no-source` marker where the table's effect number is one the build cannot read. @source xdcode */
    critRatio: number | Missing;
    /**
     * The flags the table holds, with @pkmn's names: `contact`, `protect`, `reflectable`, `snatch`, `mirror` and `sound`. The table has no field for the other @pkmn flags, so a flag not listed is not known to be absent.
     * @source xdcode
     */
    flags: string[] | Missing;
    /**
     * PokeAPI's effect text.
     * @source pokeapi
     * @history
     * @mechanic none
     */
    effect?: string;
    /**
     * PokeAPI's short effect text.
     * @source pokeapi
     * @history
     * @mechanic none
     */
    shortEffect?: string;
    /**
     * The games' own description, per version group, from PokeAPI, and from Bulbapedia's copy of the game text where PokeAPI has none. Absent when no source has one. A view keeps the entry of its group, and a DLC view with none reads its base game's. A text redaction may remove it.
     *
     * @source pokeapi
     */
    flavorText?: DescriptionText[];
    /** Stat stage changes. A `no-source` marker where the table's effect number is one the build cannot read; left out where the move has none. @source xdcode */
    statChanges?: StandardMove['statChanges'] | Missing;
    /** Status conditions the move causes. A `no-source` marker where the effect number cannot be read. @source xdcode */
    ailments?: StandardMove['ailments'] | Missing;
    /** Fraction of damage dealt that the user recovers. A `no-source` marker where the effect number cannot be read. @source xdcode */
    drain?: Fraction | Missing;
    /** Fraction of damage dealt that the user takes. A `no-source` marker where the effect number cannot be read. @source xdcode */
    recoil?: Fraction | Missing;
    /** Fraction of maximum HP the move heals. A `no-source` marker where the effect number cannot be read. @source xdcode */
    heal?: Fraction | Missing;
    /** Hit count, or the range of hits. A `no-source` marker where the effect number cannot be read. @source xdcode */
    multihit?: number | [number, number] | Missing;
    /** Whether the move is a one-hit knockout. A `no-source` marker where the effect number cannot be read. @source xdcode */
    ohko?: boolean | Missing;
    /**
     * The HP the move cuts, a share of each affected Pokémon's HP, apart from damage dealt. Left out where the move cuts none. A `no-source` marker where the effect number cannot be read and no source gives the cut. Shadow End's cut is its user's, half of its current HP, from PokeAPI's effect text where the Bulbapedia sentence says the damage rebounds on the user; the move has no `recoil`.
     * @source bulbapedia
     * @crosscheck pokeapi
     * @history
     * @mechanic none
     */
    hpCut?: HpCut[] | Missing;
    /**
     * The weather the move sets, with its ID and the number of turns it lasts. Left out where the move sets none. A `no-source` marker where the effect number cannot be read.
     * @source bulbapedia
     * @crosscheck pokeapi
     */
    weather?: {
        id: string;
        turns: number;
    } | Missing;
    /**
     * The moves whose lasting effect on the field this move removes, by move ID. PokeAPI lists Light Screen, Reflect and Safeguard for Shadow Shed. Left out where the move removes none. A `no-source` marker where the effect number cannot be read.
     * @source pokeapi
     * @crosscheck bulbapedia
     */
    removesScreens?: MoveId[] | Missing;
    /** Never set on a Shadow move. @source derived */
    gimmick?: never;
    /** Never set on a Shadow move. @source derived */
    zMove?: never;
    /** Never set on a Shadow move. @source derived */
    maxMove?: never;
    /** Never set on a Shadow move. @source derived */
    zCrystal?: never;
    /** Never set on a Shadow move. @source derived */
    gmaxForme?: never;
    /**
     * Set on Shadow Rush alone, under `colosseum`: the power and HP cut it has there, and markers on its effect texts.
     * @source derived
     */
    history?: History;
}
/** A move record. Narrow on `type === 'shadow'`. */
export type Move = StandardMove | ShadowMove;
export interface Ability extends Keyed {
    /**
     * English display name. A group whose games spelled it another way holds that spelling in its history, from Bulbapedia.
     * @source pkmn > pokeapi
     * @history
     * @mechanic none
     */
    name: string;
    /**
     * Generation the ability was introduced in.
     * @source pkmn
     */
    introducedIn: Generation;
    /**
     * The ability's number: PokeAPI's ID, or `@pkmn`'s number where PokeAPI has no row for the ability.
     * @source pokeapi > pkmn
     */
    num: number;
    /**
     * Availability in the Generation 9 games.
     * @source pkmn
     */
    availability: Availability;
    /**
     * Long effect text: an upstream summary, not the game's description (that is `flavorText`). A text redaction may remove it. Before Emerald and before Platinum the history holds PokeAPI's change row, where it has one.
     * @source pkmn > pokeapi
     * @history
     * @mechanic none
     */
    effect?: string;
    /**
     * Short effect text: an upstream summary, not the game's description (that is `flavorText`). A text redaction may remove it.
     * @source pkmn
     * @history
     * @mechanic none
     */
    shortEffect?: string;
    /**
     * The games' own description, per version group, from PokeAPI, and from Bulbapedia's copy of the game text where PokeAPI has none. Absent when no source has one. A view keeps the entry of its group, and a DLC view with none reads its base game's. A text redaction may remove it.
     *
     * @source pokeapi
     */
    flavorText?: DescriptionText[];
    /**
     * Raw @pkmn flag names.
     * @source pkmn
     * @history
     * @mechanic none
     */
    flags: string[];
    /**
     * Each version group's differences from the snapshot, keyed by version group ID. The snapshot is scarlet-violet's final patch.
     * @source derived
     */
    history?: History;
}
export interface StandardType extends Keyed {
    /** Type ID. @source pkmn */
    id: StandardTypeId;
    /**
     * Generation the type was introduced in.
     * @source pkmn
     */
    introducedIn: Generation;
    /**
     * The last generation the type exists in. Set only on `???` (ID `unknown`, unrelated to the presence state `unknown`), which is present in Generations 2 to 4.
     * @source pkmn
     */
    lastGeneration?: Generation;
    /**
     * Damage taken from each attacking type, as a multiplier. A group lists exactly the attacking types present in it.
     * @source pkmn
     * @history
     * @mechanic presence:type keys
     */
    damageTaken: Record<TypeId, number | Missing>;
    /**
     * The statuses and effects the type is immune to. The codes match `Move.ailments`, `Move.flags` and the ability ID. Left out where there is none. A type without one in Generations 1 and 2 is not proof that it can get the status.
     * @source pkmn
     * @history
     * @mechanic none
     */
    immuneTo?: TypeImmunity[];
    /**
     * One IV spread (Generations 3 to 7) and one DV spread (Generation 2) that give Hidden Power this type, not the only ones. A stat not named is at its maximum.
     * @source pkmn
     */
    hiddenPower?: {
        ivs: Partial<StatTable>;
        dvs: Partial<StatTable>;
    };
    /**
     * Each version group's differences from the snapshot, keyed by version group ID. The snapshot is scarlet-violet's final patch.
     * @source derived
     */
    history?: History;
}
/** The Shadow type of Colosseum and XD. No source supplies its chart. */
export interface ShadowType extends Keyed {
    /** Always `shadow`. @source pokeapi */
    id: 'shadow';
    /** Generation the type was introduced in. @source pokeapi */
    introducedIn: Generation;
    /** Never set on the Shadow type. @source derived */
    lastGeneration?: never;
    /** No source supplies the chart. @source derived */
    damageTaken: Missing;
    /** A Shadow record has no history. @source derived */
    history?: never;
}
/** A type record. Narrow on `id === 'shadow'`. */
export type PokemonType = StandardType | ShadowType;
export type PokeathlonStat = 'speed' | 'power' | 'skill' | 'stamina' | 'jump';
export interface PokeathlonRange {
    /**
     * The lowest value the stat can take.
     * @source pokeapi
     */
    min: number;
    /**
     * The value before a Pokémon's own changes.
     * @source pokeapi
     */
    base: number;
    /**
     * The highest value the stat can take.
     * @source pokeapi
     */
    max: number;
}
export interface PokeathlonStats {
    /**
     * The Speed stat.
     * @source pokeapi
     */
    speed: PokeathlonRange;
    /**
     * The Power stat.
     * @source pokeapi
     */
    power: PokeathlonRange;
    /**
     * The Skill stat.
     * @source pokeapi
     */
    skill: PokeathlonRange;
    /**
     * The Stamina stat.
     * @source pokeapi
     */
    stamina: PokeathlonRange;
    /**
     * The Jump stat.
     * @source pokeapi
     */
    jump: PokeathlonRange;
}
export interface BattleStylePreference {
    /**
     * Percent chance of an attacking move.
     * @source pokeapi
     */
    attack: number;
    /**
     * Percent chance of a defensive move.
     * @source pokeapi
     */
    defense: number;
    /**
     * Percent chance of a support move.
     * @source pokeapi
     */
    support: number;
}
export interface Nature extends Keyed {
    /**
     * Generation the nature was introduced in.
     * @source pkmn
     */
    introducedIn: Generation;
    /**
     * The stat the nature raises. Absent on neutral natures.
     * @source pokeapi
     */
    increased?: Stat;
    /**
     * The stat the nature lowers. Absent on neutral natures.
     * @source pokeapi
     */
    decreased?: Stat;
    /**
     * The berry flavor a Pokémon of the nature likes, as the games with flavors have it. Absent on neutral natures.
     * @source pokeapi
     */
    likedFlavor?: BerryFlavor;
    /**
     * The berry flavor it dislikes. Absent on neutral natures.
     * @source pokeapi
     */
    dislikedFlavor?: BerryFlavor;
    /**
     * The change the nature makes to each Pokéathlon stat in HeartGold and SoulSilver, for the stats it changes.
     * @source pokeapi
     */
    pokeathlon?: Partial<Record<PokeathlonStat, number>>;
    /**
     * How a Pokémon of the nature picks moves in Emerald's Battle Palace, in percent, at high and low HP.
     * @source pokeapi
     */
    battlePalace?: {
        lowHp: BattleStylePreference;
        highHp: BattleStylePreference;
    };
}
export interface Item {
    /**
     * The pkdex ID, built from the source name by the ID rules and the crosswalk, and unique within its type.
     * @source derived
     */
    id: string;
    /**
     * English display name. A `no-source` marker where an exceptions entry says so. A group whose games named it another way holds that name in its history, from Bulbapedia.
     * @source pkmn > pokeapi
     * @history
     * @mechanic none
     */
    name: string | Missing;
    /**
     * The IDs of the same record in each upstream source, written by the crosswalk step.
     * @source derived
     */
    sourceIds: SourceIds;
    /**
     * Generation the item was introduced in. A `no-source` marker where an exceptions entry says so. A marker never reads as `future`.
     * @source pkmn > pokeapi
     */
    introducedIn: Generation | Missing;
    /**
     * PokeAPI item category slug, verbatim.
     * @source pokeapi
     */
    category: string;
    /**
     * PokeAPI pocket, verbatim. History holds the pocket Bulbapedia gives for a generation where it differs, which can be one PokeAPI has none of,
     * such as `picnic` or `z-crystals`. A group with a bag of its own
     * (Colosseum, XD, Let's Go, the Legends games, Champions) reads `no-source`, and an item with no Bulbapedia page keeps this value in every group.
     * @source pokeapi
     * @history
     * @mechanic none
     */
    pocket: string | Missing;
    /**
     * Availability in the Generation 9 games. Present only when @pkmn has the item; absent never means `standard`.
     * @source pkmn
     */
    availability?: Availability;
    /**
     * Long effect text. Absent when no source has English text. A text redaction may remove it.
     * @source pkmn > pokeapi
     * @history
     * @mechanic none
     */
    effect?: string | Missing;
    /**
     * Short effect text. Absent when no source has English text. A text redaction may remove it.
     * @source pkmn > pokeapi
     * @history
     * @mechanic none
     */
    shortEffect?: string | Missing;
    /**
     * The games' own description, per version group, from PokeAPI, and from Bulbapedia's copy of the game text where PokeAPI has none. Absent when no source has one. A view keeps the entry of its group, and a DLC view with none reads its base game's. A text redaction may remove it.
     *
     * @source pokeapi
     */
    flavorText?: DescriptionText[];
    /**
     * What a Berry is like in each game. `growth` and `taste` rows name their games; a game with no row has no growing or no source: Berries do not grow in FireRed, LeafGreen, Let's Go, Sword, Shield, Scarlet, Violet or Legends: Z-A (Legends: Arceus has farm harvests instead), and no flavors or smoothness were found for Generations 5 to 7, Colosseum, XD, Let's Go, Legends: Arceus, Scarlet or Violet.
     * @source pokeapi > bulbapedia
     */
    berry?: Berry;
    /**
     * The level of a Canari Plush, 1 to 3. Each level is an item of its own.
     * @source curated:tables/added-items.json
     */
    level?: number;
    /**
     * What a Canari Plush of this level does: the added share of battle Exp. Points (`expBonus`) or catch chance (`catchBonus`), the multiplier on prize money and medal conversion, the Mega Shards a small and a large Mega Crystal drop, or the player's HP.
     * @source curated:tables/added-items.json
     */
    plushEffect?: {
        expBonus?: number;
        prizeMultiplier?: number;
        smallCrystalShards?: {
            min: number;
            max: number;
        };
        largeCrystalShards?: {
            min: number;
            max: number;
        };
        playerHp?: number;
        catchBonus?: number;
    };
    /**
     * The flat HP the item restores in Legends: Z-A, given for Canari Bread.
     * @source curated:tables/added-items.json
     */
    hpRestored?: number;
    /**
     * Fling data. Where `@pkmn` gives none, `power` is PokeAPI's, which was not checked against a game. A group without the Fling move holds `did-not-exist`.
     * @source pkmn > pokeapi
     * @history
     * @mechanic presence:move field
     */
    fling?: {
        power: number;
        status?: string;
        volatileStatus?: string;
    } | Missing;
    /**
     * Natural Gift data. The snapshot is always `did-not-exist`; groups with the Natural Gift move hold the value.
     * @source pkmn
     * @history
     * @mechanic presence:move field
     */
    naturalGift?: {
        power: number;
        type: TypeId;
    } | Missing;
    /**
     * Price in Pokédollars. `buy` is absent where the item is not sold. `sell` is absent where no source gives it: a raw game table gives a buy price and nothing else, and the sell price is never worked out from it. A group no source prices holds `no-source`. The prices of the Legends: Arceus drop materials come from Bulbapedia, a `community-compiled` source with no higher tier to check them.
     * @source pokeapi > bulbapedia
     * @history
     * @mechanic none
     */
    price?: {
        buy?: number;
        sell?: number;
    } | Missing;
    /**
     * The type a plate, memory, drive or type Z-crystal sets.
     * @source pkmn
     */
    type?: TypeId;
    /**
     * Stat stages the item raises or lowers when it works in battle, by stat, as the simulator's current games have it.
     * @source pkmn
     */
    boosts?: Partial<StatTable>;
    /**
     * Set where the item still works on a holder with the Klutz ability. Never `false`.
     * @source pkmn
     */
    ignoresKlutz?: true;
    /**
     * Formes that use the item.
     * @source pkmn
     */
    users?: FormeId[];
    /**
     * The move a signature Z-Crystal needs.
     * @source pkmn
     */
    zMoveBase?: MoveId;
    /**
     * `true` where the holder is locked into the move it first uses.
     * @source pkmn
     */
    locksMove?: true;
    /**
     * Showdown's labels for why the item is `past`.
     * @source pkmn
     */
    simulatorTags?: SimulatorTag[];
    /**
     * PokeAPI's attribute names. Absent when it lists none.
     * @source pokeapi
     */
    attributes?: string[];
    /**
     * The item's sprite stem. Absent when the item has no sprite.
     * @source pokeapi
     */
    sprites?: {
        default: string;
    };
    /**
     * Each version group's differences from the snapshot, keyed by version group ID. The snapshot is scarlet-violet's final patch.
     * @source derived
     */
    history?: History;
}
export interface Pokedex extends Keyed {
    /**
     * Generation of the first version group that uses the Pokédex. A `no-source` marker where an exceptions entry says so. A marker never reads as `future`.
     * @source pokeapi
     */
    introducedIn: Generation | Missing;
    /**
     * Region the Pokédex belongs to.
     * @source pokeapi
     */
    region?: RegionId;
    /**
     * Version groups that use the Pokédex. The National Pokédex lists Generations 1 to 6 and Brilliant Diamond and Shining Pearl, although its name dates from Generation 3.
     * @source pokeapi
     */
    versionGroups: VersionGroupId[];
    /**
     * Whether the Pokédex is from a main-series game.
     * @source pokeapi
     */
    isMainSeries: boolean;
    /**
     * Species in the Pokédex with their numbers there.
     * @source pokeapi
     */
    entries: {
        species: SpeciesId;
        number: number;
    }[];
}
export interface Location extends Keyed {
    /**
     * Region the location is in.
     * @source pokeapi
     */
    region?: RegionId;
    /**
     * IDs of the location's areas.
     * @source pokeapi
     */
    areas: LocationAreaId[];
}
export interface Encounter {
    /**
     * The game the encounter is in.
     * @source pokeapi
     */
    version: GameId;
    /**
     * The forme that is encountered.
     * @source pokeapi
     */
    forme: FormeId;
    /**
     * The cosmetic look that is encountered.
     * @source pokeapi
     */
    appearance?: AppearanceId;
    /**
     * How the Pokémon is encountered.
     * @source pokeapi
     */
    method: EncounterMethod;
    /**
     * Conditions that must hold for the encounter.
     * @source pokeapi
     */
    conditions: EncounterCondition[];
    /**
     * Lowest level.
     * @source pokeapi
     */
    minLevel: number;
    /**
     * Highest level.
     * @source pokeapi
     */
    maxLevel: number;
    /**
     * Chance of the encounter, in percent: a whole or a half percent, such as 40 or 5.5. The Poké Pelago's areas have two decimals.
     * @source pokeapi
     */
    rate: number;
}
/**
 * A row of `indexes/forme-wild-levels/{formeId}.json`: the lowest and highest level in a game's wild file for one forme. It is not an encounter. It has no method, place, rate
 * or condition, and the file leaves out static, gift, trade and Grand Underground encounters, so a forme with no row is not thereby absent from the game. Only a game whose
 * `encounterCoverage` is `species-and-levels` or `species-and-levels-shared`, or that sets `encounterCoverage.wildLevels` beside its encounter rows, has rows. Under the shared file
 * the file is one list for several games and a row does not say the forme is in this game. Where a game has both, the encounter rows are the place by place list and these rows
 * are the whole file's summary: a forme may have a row here and no encounter, and the two level ranges can differ.
 */
export interface WildLevel {
    /**
     * The game the row is shipped for.
     * @source pkhex
     */
    version: GameId;
    /**
     * The forme the file lists.
     * @source pkhex
     */
    forme: FormeId;
    /**
     * Lowest minimum level over all the forme's slots in the file. Not a range every level of which occurs.
     * @source pkhex
     */
    minLevel: number;
    /**
     * Highest maximum level over all the forme's slots in the file.
     * @source pkhex
     */
    maxLevel: number;
}
/** What a zone list is: `wild-zone` for the zones Legends: Z-A builds for wild Pokémon to live in, `mass-outbreak` for the areas of Legends: Arceus where a mass outbreak happens, `grand-underground` for the biome caves of the Grand Underground in Brilliant Diamond and Shining Pearl, `pokewalker-course` for the Pokéwalker courses of HeartGold and SoulSilver. */
export type WildZoneKind = 'wild-zone' | 'mass-outbreak' | 'grand-underground' | 'pokewalker-course';
/** A time of day a spawn is there. */
export type WildTime = 'morning' | 'day' | 'evening' | 'night';
/** A weather a spawn is there in. */
export type WildWeather = 'clear' | 'sunny' | 'cloudy' | 'rain' | 'thunderstorm' | 'snow' | 'blizzard' | 'fog';
/** Where in a place a spawn is. */
export type WildTerrain = 'land' | 'water-surface' | 'underwater' | 'overland' | 'sky' | 'air' | 'shaking-tree' | 'ore-deposit';
/** What has to happen before a Pokéwalker course or a Grand Underground spawn is there. Only the fields that apply are set. */
export interface Unlock {
    /**
     * The Watts a player has to have earned in all for a Pokéwalker course.
     * @source bulbapedia
     */
    watts?: number;
    /**
     * The National Pokédex is needed.
     * @source bulbapedia
     */
    nationalDex?: true;
    /**
     * The hidden move the player has to be able to use.
     * @source bulbapedia
     */
    move?: MoveId;
    /**
     * The badge needed, by its slug, such as `icicle`.
     * @source bulbapedia
     */
    badge?: string;
    /**
     * A Pokémon from a game in another language has to be received in a trade.
     * @source bulbapedia
     */
    tradedPokemon?: 'foreign';
    /**
     * The Pokémon that has to be moved into the game, by its slug.
     * @source bulbapedia
     */
    transfer?: string;
    /**
     * An event download is needed.
     * @source bulbapedia
     */
    eventDownload?: true;
}
/**
 * A row of `indexes/forme-wild-zones/{formeId}.json`: a forme that lives in one zone of Legends: Z-A, comes in a mass outbreak in one area of Legends: Arceus, appears in one
 * Grand Underground cave of Brilliant Diamond or Shining Pearl, or is found on one Pokéwalker course of HeartGold or SoulSilver. It is not an encounter: no row has a rate. A cave
 * has a row for its visible spawns and another, with `rare`, for its rare ones. Only those six games have rows, and a forme with no row is not thereby absent from a zone: the Z-A
 * and Arceus lists are one site's reading of the game. A row never says the forme is found nowhere else.
 */
export interface WildZone {
    /**
     * The game the row is shipped for.
     * @source serebii > bulbapedia
     */
    version: GameId;
    /**
     * The forme the list names: the species' base forme, or the form a spawn table names.
     * @source serebii > bulbapedia > pkhex
     */
    forme: FormeId;
    /**
     * What the zone is.
     * @source serebii > bulbapedia
     */
    kind: WildZoneKind;
    /**
     * The zone's ID: `wild-zone-<number>` for Legends: Z-A, the area's ID (such as `obsidian-fieldlands`) for Legends: Arceus, the cave's ID (such as `spacious-cave`) for the Grand Underground and the course's slug (such as `refreshing-field`) for the Pokéwalker.
     * @source serebii > bulbapedia
     */
    zone: string;
    /**
     * The lowest level, with `maxLevel`.
     * @source bulbapedia > pkhex
     */
    minLevel?: number;
    /**
     * The highest level.
     * @source bulbapedia > pkhex
     */
    maxLevel?: number;
    /**
     * The lowest level of an alpha Pokémon.
     * @source bulbapedia
     */
    alphaMinLevel?: number;
    /**
     * The highest level of an alpha Pokémon.
     * @source bulbapedia
     */
    alphaMaxLevel?: number;
    /**
     * The spawn is always an alpha Pokémon.
     * @source bulbapedia
     */
    fixedAlpha?: true;
    /**
     * The times of day the spawn is there.
     * @source bulbapedia
     */
    times?: WildTime[];
    /**
     * The weather the spawn is there in.
     * @source bulbapedia
     */
    weather?: WildWeather[];
    /**
     * The one gender of the spawn.
     * @source bulbapedia > pkhex
     */
    gender?: 'M' | 'F';
    /**
     * The moves a Pokéwalker Pokémon comes with.
     * @source pkhex
     */
    moves?: MoveId[];
    /**
     * The row is a Grand Underground cave's rare spawn.
     * @source bulbapedia
     */
    rare?: true;
    /**
     * The percent of the cave's rare spawns this forme is. It is not the chance of meeting the Pokémon.
     * @source bulbapedia
     */
    rareShare?: number;
    /**
     * What has to happen first.
     * @source bulbapedia
     */
    unlock?: Unlock;
}
/** The levels of the Grand Underground's wild Pokémon, the same in every cave: one row of `underground-levels.json`, for a badge count or for after the Elite Four. */
export interface UndergroundLevel {
    /**
     * The badges earned.
     * @source bulbapedia
     */
    badges?: number;
    /**
     * The row is for after the Elite Four.
     * @source bulbapedia
     */
    eliteFourDefeated?: true;
    /**
     * The lowest level.
     * @source bulbapedia
     */
    minLevel: number;
    /**
     * The highest level.
     * @source bulbapedia
     */
    maxLevel: number;
}
/**
 * A row of `indexes/forme-drops/{formeId}.json`: the item a Pokémon of the forme drops after a battle in Legends: Arceus, with the chance in percent. It is not a held item:
 * Legends: Arceus has no held items, so the row is not an `ItemHolder`. The page lists a species, so a row belongs to the species' base forme, to the Hisuian forme where the
 * base forme is not in the game, or to the forme the page's form icon names (17 rows, through a checked-in table). A forme with no row is not thereby a Pokémon that drops nothing: the list is one site's reading of the game and is `community-compiled`.
 */
export interface Drop {
    /**
     * The game the row is shipped for.
     * @source serebii
     */
    version: GameId;
    /**
     * The forme the list names.
     * @source serebii
     */
    forme: FormeId;
    /**
     * The item dropped.
     * @source serebii
     */
    item: ItemId;
    /**
     * The chance of the drop, in percent, as a whole number from 1 to 100.
     * @source serebii
     */
    chance: number;
    /**
     * Whether the row is the drop of an Alpha Pokémon, whose drops the page lists apart from the Pokémon's usual ones.
     * @source serebii
     */
    alpha: boolean;
}
/**
 * A row of `drop-tiers.json`: an item dropped after a battle with a Pokémon of at least `minLevel` in Legends: Arceus, whatever its species (Grit materials). A level belongs to the
 * highest tier it reaches, and each tier lists its own items and chances.
 */
export interface DropTier {
    /**
     * The game the row is shipped for.
     * @source serebii
     */
    version: GameId;
    /**
     * The lowest level of a Pokémon that has this tier.
     * @source serebii
     */
    minLevel: number;
    /**
     * The item dropped.
     * @source serebii
     */
    item: ItemId;
    /**
     * The chance of the drop, in percent, as a whole number from 1 to 100.
     * @source serebii
     */
    chance: number;
}
/** What a place row says: the forme is on the wild list of the place, is a fixed spawn there, is one of its wild Tera Pokémon battles, or comes in a mass outbreak or a space-time distortion there. */
export type WildPlaceKind = 'wild' | 'fixed' | 'tera' | 'mass-outbreak' | 'distortion';
/**
 * A row of `indexes/forme-wild-places/{formeId}.json`: a forme at one location of Scarlet, Violet, The Teal Mask, The Indigo Disk or Legends: Arceus. It is not an encounter: there
 * is no method or rate. A Pokémon the map gives to one version only has a row for that game, and any other has a row for both games of the map, so a row does not say the forme is
 * in this version only. A row from a Serebii page alone has no more than a level. A forme with no row is not thereby absent from a place.
 */
export interface WildPlace {
    /**
     * The game the row is shipped for.
     * @source serebii > bulbapedia
     */
    version: GameId;
    /**
     * The forme the page names.
     * @source serebii > bulbapedia > pkhex
     */
    forme: FormeId;
    /**
     * The place.
     * @source serebii > bulbapedia > pkhex > pokeapi
     */
    location: LocationId;
    /**
     * What the row is.
     * @source serebii > bulbapedia > pkhex
     */
    kind: WildPlaceKind;
    /**
     * The one level of a fixed spawn or a Tera battle.
     * @source serebii > bulbapedia > pkhex
     */
    level?: number;
    /**
     * The one area of the location, where it has one.
     * @source pokeapi
     */
    area?: LocationAreaId;
    /**
     * The appearance the source names, where it is not the default one.
     * @source bulbapedia > pkhex
     */
    appearance?: AppearanceId;
    /**
     * The lowest level, with `maxLevel`.
     * @source bulbapedia
     */
    minLevel?: number;
    /**
     * The highest level.
     * @source bulbapedia
     */
    maxLevel?: number;
    /**
     * The lowest level of an alpha Pokémon.
     * @source bulbapedia
     */
    alphaMinLevel?: number;
    /**
     * The highest level of an alpha Pokémon.
     * @source bulbapedia
     */
    alphaMaxLevel?: number;
    /**
     * The spawn is always an alpha Pokémon.
     * @source bulbapedia
     */
    fixedAlpha?: true;
    /**
     * The times of day the spawn is there.
     * @source bulbapedia
     */
    times?: WildTime[];
    /**
     * The weather the spawn is there in.
     * @source bulbapedia
     */
    weather?: WildWeather[];
    /**
     * The lowest level after the story.
     * @source bulbapedia
     */
    scaledMinLevel?: number;
    /**
     * The highest level after the story.
     * @source bulbapedia
     */
    scaledMaxLevel?: number;
    /**
     * Where in the place the spawn is.
     * @source bulbapedia
     */
    terrain?: WildTerrain[];
    /**
     * The spawn weight by time of day. A weight is not a percentage.
     * @source bulbapedia
     */
    weights?: Partial<Record<WildTime, number>>;
    /**
     * The chance the page gives for the row, in percent, within its spot.
     * @source bulbapedia
     */
    rate?: number;
    /**
     * The room or part of the location the row is in, where it joins to no area.
     * @source bulbapedia
     */
    spot?: string;
}
/** A row of `indexes/forme-encounters/{formeId}.json`. */
export interface FormeEncounter extends Encounter {
    /**
     * ID of the area the row belongs to.
     * @source derived
     */
    area: LocationAreaId;
    /**
     * ID of the location the area belongs to.
     * @source derived
     */
    location: LocationId;
}
export interface LocationArea extends Keyed {
    /**
     * ID of the location the area is in.
     * @source pokeapi
     */
    location: LocationId;
    /**
     * Encounters in the area.
     * @source pokeapi
     */
    encounters: Encounter[];
}
export interface Game extends Keyed {
    /**
     * The version group the game belongs to.
     * @source pokeapi
     */
    versionGroup: VersionGroupId;
    /**
     * How completely the dataset covers the game's encounters, with cited notes for gaps. `present` and `partial` games have encounter rows from PokeAPI. `none` has no rows. `species-and-levels` has no encounter rows, and its wild levels (`WildLevel`, from PKHeX) list each forme of the game's own wild file with its levels. `species-and-levels-shared` is the same for a game whose file is shared with other games and holds no split between them, so a listed forme may be in another game only. A game that has both encounter rows and wild level rows is `present` or `partial` (the status describes its encounter rows) and sets `wildLevels` to `own` or `shared`, the same two cases; then `wildLevels` rows are present for it as well. A game with `wildZones` set (HeartGold and SoulSilver) has zone rows (`WildZone`) beside its encounter rows, for the Pokéwalker courses. A game with `wildPlaces` set (Scarlet, Violet, the Teal Mask and Indigo Disk games and Legends: Arceus) also has place rows (`WildPlace`): the forme at a location, from area pages and spawn tables. They are not encounters, whatever `status` says, and the notes say so.
     * @source curated:tables/encounter-coverage.json
     */
    encounterCoverage: {
        status: EncounterCoverage;
        wildLevels?: WildLevelFile;
        wildPlaces?: true;
        wildZones?: true;
        notes?: {
            note: string;
            cite: string;
        }[];
    };
    /**
     * Whether the dataset holds `heldItems` for the game. `present` means the source lists held items for it. `absent` means the game's version group has no held items. `not-in-sources` means no allowed source lists them, so an empty `heldItems` there is not "holds nothing".
     * @source curated:tables/held-item-coverage.json
     */
    heldItemCoverage: {
        status: HeldItemCoverage;
        notes?: {
            note: string;
            cite: string;
        }[];
    };
    /**
     * How much of the game's trainer battles `dex.trainers` holds. `present` means every row of the game's own trainer table ships. `partial` means battles can be missing or lack values. `none` means the dataset has no battle for the game.
     * @source curated:tables/trainer-coverage.json
     */
    trainerCoverage: {
        status: 'none' | 'partial' | 'present';
    };
}
/** How far the sources reach for one kind of entity in a version group. Entities a source does not reach read `unknown`. */
export type PresenceCoverageState = 'sourced' | 'partial' | 'not-in-sources';
/** The presence coverage of a version group, per kind. Its citations are in `tables/presence-coverage.json`. */
export interface PresenceCoverage {
    /**
     * Coverage of formes (and so species).
     * @source curated:tables/presence-coverage.json
     */
    formes: PresenceCoverageState;
    /**
     * Coverage of moves. `partial` means a cited scope, such as the Shadow moves.
     * @source curated:tables/presence-coverage.json
     */
    moves: PresenceCoverageState;
    /**
     * Coverage of abilities. In `champions` and `brilliant-diamond-shining-pearl` the `partial` scope follows the forme roster: the abilities a present or unobtainable forme carries, plus the abilities the group's mod's own ability row marks (a non-null `isNonstandard`). Only abilities of those two groups do so, and an ability outside the scope reads `unknown`. In `champions`, an ability that no Pokémon can have, per Showdown (the mod marks it `Unobtainable`), reads `absent`, which an update to the game can change.
     * @source curated:tables/presence-coverage.json
     */
    abilities: PresenceCoverageState;
    /**
     * Coverage of items.
     * @source curated:tables/presence-coverage.json
     */
    items: PresenceCoverageState;
}
/** The mechanic states of a version group. `stored` means the game's data holds the value and it has no effect in play. `not-in-sources` means no allowed source shows the state. */
export interface Mechanics {
    /**
     * Whether Pokémon have abilities.
     * @source curated:tables/mechanics.json
     */
    abilities: 'present' | 'stored' | 'absent' | 'not-in-sources';
    /**
     * Whether Pokémon have hidden abilities.
     * @source curated:tables/mechanics.json
     */
    hiddenAbilities: 'present' | 'stored' | 'absent' | 'not-in-sources';
    /**
     * Whether Pokémon have natures.
     * @source curated:tables/mechanics.json
     */
    natures: 'present' | 'absent' | 'not-in-sources';
    /**
     * Whether Pokémon hold items.
     * @source curated:tables/mechanics.json
     */
    heldItems: 'present' | 'absent' | 'not-in-sources';
    /**
     * `combined` means `spa` and `spd` are one Special stat and hold the same number.
     * @source curated:tables/mechanics.json
     */
    specialStat: 'split' | 'combined' | 'not-in-sources';
    /**
     * `by-type` means a damaging move's category follows its type. Shadow moves are the exception: each has its own category, and the `by-type` build check skips the Shadow type.
     * @source curated:tables/mechanics.json
     */
    moveCategory: 'per-move' | 'by-type' | 'not-in-sources';
    /**
     * Whether Pokémon evolve in the games. It says nothing about one evolution.
     * @source curated:tables/mechanics.json
     */
    evolution: 'present' | 'absent' | 'not-in-sources';
    /**
     * Whether Pokémon can breed.
     * @source curated:tables/mechanics.json
     */
    breeding: 'present' | 'stored' | 'absent' | 'not-in-sources';
    /**
     * Whether defeating a Pokémon yields effort values.
     * @source curated:tables/mechanics.json
     */
    effortYield: 'present' | 'stored' | 'not-in-sources';
    /**
     * Whether moves have an accuracy. `absent` makes `Move.accuracy` read `did-not-exist`.
     * @source curated:tables/mechanics.json
     */
    accuracy: 'present' | 'absent' | 'not-in-sources';
    /**
     * Whether moves have power points. `absent` makes `Move.pp` read `did-not-exist`.
     * @source curated:tables/mechanics.json
     */
    pp: 'present' | 'absent' | 'not-in-sources';
}
export interface VersionGroup extends Keyed {
    /**
     * The generation of the games.
     * @source pokeapi
     */
    generation: Generation;
    /**
     * Main region of the games.
     * @source pokeapi
     */
    region?: RegionId;
    /**
     * IDs of the games in the group.
     * @source pokeapi
     */
    versions: GameId[];
    /**
     * On a DLC group only: the version group whose games it expands. `learnsets.get` and `moves.learners` for this group
     * read that group's learnsets, and a view with no `flavorText` of its own reads that group's.
     * @source derived
     */
    expansionOf?: VersionGroupId;
    /**
     * IDs of the group's Pokédexes.
     * @source pokeapi
     */
    pokedexes: PokedexId[];
    /**
     * `present`, `no-dex`, or `not-in-sources` when the games have a Pokédex the sources lack.
     * @source curated:tables/pokedex-coverage.json
     */
    pokedexCoverage: 'present' | 'no-dex' | 'not-in-sources';
    /**
     * Which mechanics the group's games have. The citation of each state is in `tables/mechanics.json`.
     * @source curated:tables/mechanics.json
     */
    mechanics: Mechanics;
    /**
     * How far the sources reach for each kind of entity in the group, which decides what a presence roster lists.
     * @source curated:tables/presence-coverage.json
     */
    presenceCoverage: PresenceCoverage;
    /**
     * The history fields (`move.power`) and presence kinds (`presence.items`) that a source of this group's own has a row or
     * override for. A key not listed comes from the generation. It says how a value was sourced, not that it was checked.
     * @source derived
     */
    granularity: Record<string, 'version-group'>;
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
export type StatusConditionId = 'burn' | 'freeze' | 'frostbite' | 'paralysis' | 'poison' | 'bad-poison' | 'sleep' | 'drowsy' | 'confusion' | 'infatuation' | 'obscured' | 'primed' | 'fixated' | 'splinters';
export interface StatusCure {
    /**
     * The status cured.
     * @source curated:scripts/build/statusMoves.ts
     */
    status: StatusConditionId;
    /**
     * The side that is cured.
     * @source curated:scripts/build/statusMoves.ts
     */
    target: 'user' | 'target';
}
/** What thaws a Pokémon that is hit. */
export interface StatusThaw {
    /**
     * A damaging move of one of these types thaws.
     * @source curated:scripts/build/statusRules.ts
     */
    types?: TypeId[];
    /**
     * Moves that also thaw.
     * @source curated:scripts/build/statusRules.ts
     */
    moves?: MoveId[];
    /**
     * Moves of those types that do not thaw.
     * @source curated:scripts/build/statusRules.ts
     */
    exceptMoves?: MoveId[];
    /**
     * The chance that Tri Attack thaws.
     * @source curated:scripts/build/statusRules.ts
     */
    triAttackChance?: Fraction;
}
export interface StatusOutOfBattle {
    /**
     * The HP lost each time.
     * @source curated:scripts/build/statusRules.ts
     */
    damage: number;
    /**
     * The steps between two losses.
     * @source curated:scripts/build/statusRules.ts
     */
    steps?: number;
    /**
     * The seconds between two losses.
     * @source curated:scripts/build/statusRules.ts
     */
    seconds?: number;
    /**
     * The damage stops when 1 HP is left.
     * @source curated:scripts/build/statusRules.ts
     */
    stopsAtOneHp?: true;
}
/** A move that cannot cause the status on some types. */
export interface StatusMoveImmunity {
    /**
     * The types that are safe. Left out where `moveType` is `own`.
     * @source curated:scripts/build/statusRules.ts
     */
    types?: TypeId[];
    /**
     * The type of move they are safe from. The value `own` is a move of one of the types the Pokémon has.
     * @source curated:scripts/build/statusRules.ts
     */
    moveType: TypeId | 'own';
    /**
     * Moves of that type that can still cause the status.
     * @source curated:scripts/build/statusRules.ts
     */
    exceptMoves?: MoveId[];
}
export type StatusPersistence = 'stays' | 'counter-resets' | 'becomes-poison' | 'ends';
export type StatusCaptureBonus = {
    threshold: number;
    shake: number;
} | {
    add: number;
} | {
    multiply: number;
};
/**
 * What a status does in the version groups it names. A field a rule leaves out means the status does not do that in those groups. A field with a `no-source`
 * marker is one the games have and no source states.
 */
export interface StatusConditionRule {
    /**
     * The version groups this rule holds in. A version group is in one rule only.
     * @source curated:scripts/build/statusRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The share of max HP lost each turn, as `[1, 16]` for 1/16.
     * @source curated:scripts/build/statusRules.ts
     */
    residualDamage?: Fraction | Missing;
    /**
     * The share is lost once on the first turn and one more time each turn after.
     * @source curated:scripts/build/statusRules.ts
     */
    residualGrows?: true | Missing;
    /**
     * The most times the share is counted in one turn.
     * @source curated:scripts/build/statusRules.ts
     */
    residualMaxSteps?: number;
    /**
     * The multiplier on the Attack stat.
     * @source curated:scripts/build/statusRules.ts
     */
    attack?: number;
    /**
     * The multiplier on the damage dealt with physical moves.
     * @source curated:scripts/build/statusRules.ts
     */
    physicalDamageDealt?: number;
    /**
     * The multiplier on the damage dealt with special moves.
     * @source curated:scripts/build/statusRules.ts
     */
    specialDamageDealt?: number;
    /**
     * The multiplier on all damage dealt.
     * @source curated:scripts/build/statusRules.ts
     */
    damageDealt?: number;
    /**
     * The multiplier on the damage taken from attacks.
     * @source curated:scripts/build/statusRules.ts
     */
    damageTaken?: number;
    /**
     * The multiplier on the Speed stat.
     * @source curated:scripts/build/statusRules.ts
     */
    speed?: number | Missing;
    /**
     * The multiplier on the length of attack cooldowns.
     * @source curated:scripts/build/statusRules.ts
     */
    cooldownMultiplier?: number;
    /**
     * The chance that the Pokémon cannot act in a turn.
     * @source curated:scripts/build/statusRules.ts
     */
    failChance?: Fraction | Missing;
    /**
     * The Pokémon may be unable to act.
     * @source curated:scripts/build/statusRules.ts
     */
    mayFailToAct?: true;
    /**
     * The chance that the Pokémon hits itself, and the power of that hit. The hit has no type and no critical hit.
     * @source curated:scripts/build/statusRules.ts
     */
    selfHit?: {
        chance: Fraction;
        power: number;
    } | Missing;
    /**
     * The power of a hit taken at the end of each turn. It uses type effectiveness and has no random factor.
     * @source curated:scripts/build/statusRules.ts
     */
    hitPower?: number;
    /**
     * The chance of thawing each turn. Left out where the Pokémon never thaws on its own.
     * @source curated:scripts/build/statusRules.ts
     */
    thawChance?: Fraction | Missing;
    /**
     * The turn on which the Pokémon thaws for certain.
     * @source curated:scripts/build/statusRules.ts
     */
    thawsOnTurn?: number;
    /**
     * What thaws the Pokémon when it is hit.
     * @source curated:scripts/build/statusRules.ts
     */
    thawedBy?: StatusThaw | Missing;
    /**
     * The fewest turns the status holds. For sleep it is the fewest turns the Pokémon cannot act.
     * @source curated:scripts/build/statusRules.ts
     */
    minTurns?: number | Missing;
    /**
     * The most turns the status holds. For sleep it is the most turns the Pokémon cannot act.
     * @source curated:scripts/build/statusRules.ts
     */
    maxTurns?: number | Missing;
    /**
     * How likely each count from `minTurns` to `maxTurns` is, as relative weights.
     * @source curated:scripts/build/statusRules.ts
     */
    turnWeights?: number[];
    /**
     * The damage outside battle.
     * @source curated:scripts/build/statusRules.ts
     */
    outOfBattle?: StatusOutOfBattle | Missing;
    /**
     * The types that can never get the status.
     * @source curated:scripts/build/statusRules.ts
     */
    immuneTypes?: TypeId[] | Missing;
    /**
     * Types that are safe from some moves only.
     * @source curated:scripts/build/statusRules.ts
     */
    immuneToMoves?: StatusMoveImmunity[];
    /**
     * The weather in which the status cannot be caused.
     * @source curated:scripts/build/statusRules.ts
     */
    blockedByWeather?: string[];
    /**
     * The weather in which the status is more likely. No source gives a number.
     * @source curated:scripts/build/statusRules.ts
     */
    inflictedMoreIn?: string[];
    /**
     * The weather in which the Pokémon fails to act more often. No source gives a number.
     * @source curated:scripts/build/statusRules.ts
     */
    failsMoreIn?: string[];
    /**
     * What happens to the status when the Pokémon is switched out.
     * @source curated:scripts/build/statusRules.ts
     */
    onSwitch?: StatusPersistence | Missing;
    /**
     * What happens to the status when the battle ends.
     * @source curated:scripts/build/statusRules.ts
     */
    afterBattle?: StatusPersistence | Missing;
    /**
     * The effect on catching the Pokémon: `threshold` and `shake` in Generation 1, `add` in Generation 2, `multiply` from Generation 3.
     * @source curated:scripts/build/statusRules.ts
     */
    captureBonus?: StatusCaptureBonus | Missing;
}
export interface StatusCondition {
    /**
     * The status.
     * @source derived
     */
    id: StatusConditionId;
    /**
     * English display name.
     * @source curated:scripts/schema/statusCondition.ts
     */
    name: string;
    /**
     * The mainline status it replaces, for frostbite and drowsy.
     * @source curated:scripts/build/statusRules.ts
     */
    replaces?: 'freeze' | 'sleep';
    /**
     * What the status does, by version group.
     * @source curated:scripts/build/statusRules.ts
     */
    rules: NonEmptyArray<StatusConditionRule>;
}
export type EffortLevelSetId = 'legends-arceus';
/** The starting effort level of a stat for the IVs from `minIv` up to the next band. */
export interface EffortLevelInitial {
    /**
     * The lowest IV of the band. The bands run from the highest down and the last one starts at IV 0.
     * @source bulbapedia
     * @crosscheck pkhex
     */
    minIv: number;
    /**
     * The effort level a stat starts at for an IV in the band.
     * @source bulbapedia
     * @crosscheck pkhex
     */
    level: number;
}
/** The effort levels a Grit item can be used at. */
export interface EffortLevelGrit {
    /**
     * The Grit item.
     * @source bulbapedia
     */
    item: ItemId;
    /**
     * The lowest effort level of a stat the item can be used on.
     * @source bulbapedia
     */
    minLevel: number;
    /**
     * The highest effort level of a stat the item can be used on. Each use adds one level, so the last item's use reaches the highest level.
     * @source bulbapedia
     */
    maxLevel: number;
}
/**
 * The effort level rules of Legends: Arceus. The stat formula is not a field. For each stat the game first computes the Legends: Arceus base stat: HP as
 * `floor((level / 100 + 1) * base + level)`, any other stat as `floor((level / 50 + 1) * base / 1.5)` with the nature applied. It then adds an effort level bonus after the
 * nature: `round((sqrt(base) * multiplier + level) / 2.5)`, rounded half up, where `base` is the species' base stat, `level` is the Pokémon's level and `multiplier` is
 * the entry of `multiplier` at the stat's effort level. HP takes the same bonus as every other stat.
 */
export interface EffortLevelRules {
    /**
     * The rule set.
     * @source derived
     */
    id: EffortLevelSetId;
    /**
     * English display name.
     * @source curated:scripts/schema/effortLevel.ts
     */
    name: string;
    /**
     * The version groups the rules hold in.
     * @source curated:scripts/build/effortLevels.ts
     */
    versionGroups: NonEmptyArray<VersionGroupId>;
    /**
     * The starting effort level of a stat by its IV. A Pokémon whose stat is hyper trained counts as IV 31.
     * @source bulbapedia
     * @crosscheck pkhex
     */
    initial: NonEmptyArray<EffortLevelInitial>;
    /**
     * The Grit items, from the lowest level up. Each use on a stat adds one effort level.
     * @source bulbapedia
     */
    grit: NonEmptyArray<EffortLevelGrit>;
    /**
     * The stat formula multiplier of each effort level, from level 0. The last index is the highest effort level.
     * @source bulbapedia
     * @crosscheck pkhex
     */
    multiplier: number[];
}
/**
 * How far a source can be trusted, as a closed set. A tier says trust and says nothing about licence.
 * - `game-data`: numbers read from the game's own files or from a literal disassembly of them.
 * - `curated-database`: a maintained database derived from game data and community checks.
 * - `community-compiled`: pages compiled by hand or by tool, read only for gaps and cross-checked.
 * - `derived`: values pkdex computes or curates itself.
 */
export type SourceTier = 'game-data' | 'curated-database' | 'community-compiled' | 'derived';
/**
 * How often the upstream changes the data pkdex reads from it.
 * - `continuous`: at any time, with no release rhythm.
 * - `per-game-update`: when a game is released or patched.
 * - `frozen`: the game is finished, so only corrections of the source's own reading change it.
 * - `manual`: only when a pkdex maintainer edits it.
 */
export type SourceUpdates = 'continuous' | 'per-game-update' | 'frozen' | 'manual';
/** The trust a source carries, from `meta.trust`. */
export interface SourceTrust {
    /**
     * Where the source sits in the trust order.
     * @source derived
     */
    tier: SourceTier;
    /**
     * How often the upstream changes the data.
     * @source derived
     */
    updates: SourceUpdates;
    /**
     * One sentence on why the source has this tier.
     * @source derived
     */
    basis: string;
}
export interface Meta {
    /**
     * Version of the data shape.
     * @source derived
     */
    schemaVersion: number;
    /**
     * Version of the data release.
     * @source derived
     */
    dataVersion: string;
    /**
     * ISO time the data was built.
     * @source derived
     */
    generatedAt: string;
    /**
     * Pinned versions of the upstream sources.
     * @source derived
     */
    sources: {
        pkmn: Record<string, string>;
        pokeapi: string;
        sprites?: string;
    };
    /**
     * The trust tier, update cadence and basis of every source, keyed by its name in the source manifest, and `pkdex` for the tables pkdex curates itself.
     * @source derived
     */
    trust: Record<string, SourceTrust>;
    /**
     * Record count per type.
     * @source derived
     */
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
    /**
     * The trigger of the evolution.
     * @source pokeapi
     */
    event: EvolutionEvent;
    /**
     * Conditions that must all hold.
     * @source pokeapi
     */
    conditions: Condition[];
    /**
     * Version groups where PokeAPI recorded the method, not every group where it works. No source speaks for a group left out.
     * @source pokeapi
     */
    recordedIn: VersionGroupId[];
    /**
     * PokeAPI's `is_default` for the method. It names no game.
     * @source pokeapi
     */
    isDefault: boolean;
}
export interface EvolutionEndpoint {
    /**
     * The forme at this end of the step.
     * @source pokeapi
     */
    forme: FormeId;
    /**
     * The cosmetic look at this end of the step.
     * @source pokeapi
     */
    appearance?: AppearanceId;
}
export interface Evolution {
    /**
     * The earlier stage.
     * @source pokeapi
     */
    from: EvolutionEndpoint;
    /**
     * The later stage.
     * @source pokeapi
     */
    to: EvolutionEndpoint;
    /**
     * Ways to evolve, with checked-in tables for conditions PokeAPI leaves out.
     * @source pokeapi
     */
    methods: EvolutionMethod[];
    /**
     * Version groups where a source says this step does not exist, in game order. Empty when none does.
     * @source pkmn
     */
    absentIn: VersionGroupId[];
}
export interface EvolutionChain {
    /**
     * ID of the chain's root species.
     * @source derived
     */
    id: SpeciesId;
    /**
     * Every species in the chain.
     * @source pokeapi
     */
    species: SpeciesId[];
    /**
     * Item a parent holds so the baby species can hatch.
     * @source pokeapi
     */
    babyTriggerItem?: ItemId;
    /**
     * The steps of the chain.
     * @source pokeapi
     */
    evolutions: Evolution[];
}
/** A learn record as `learnsets.get` returns it. */
export interface LearnRecord {
    /**
     * The move that is learned.
     * @source pokeapi
     */
    move: MoveId;
    /**
     * How the move is learned. `dream-world` (from `@pkmn/dex`), `pokewalker` and `alpha` (both from PKHeX) are moves a Pokémon arrives with when it is obtained that way.
     * @source pkmn > pkhex > pokeapi
     */
    method: LearnMethod;
    /**
     * Level for a level-up row.
     * @source pokeapi
     */
    level?: number;
    /**
     * Order within the same level.
     * @source pokeapi
     */
    order?: number;
    /**
     * Level of mastery or of the plus version, in Legends: Arceus and Legends: Z-A only.
     * @source pokeapi
     */
    enhancementLevel?: number;
    /**
     * The machine item, joined from `machines.json` for method `machine`.
     * @source derived
     */
    machine?: ItemId;
    /**
     * Ancestor formes that learn the move by this method in the group, nearest stage first. Added by `includePrevoEggMoves`.
     * @source derived
     */
    fromPrevo?: FormeId[];
}
export interface EventLearnRecord {
    /**
     * The move an event gives.
     * @source pkmn
     */
    move: MoveId;
    /**
     * Always `event`.
     * @source derived
     */
    method: 'event';
    /**
     * The event, by forme and index into its `events`.
     * @source pkmn
     */
    event: {
        forme: FormeId;
        index: number;
    };
    /**
     * Generation of the event.
     * @source pkmn
     */
    generation: Generation;
}
export interface Learnset {
    /**
     * The forme the learnset belongs to.
     * @source derived
     */
    forme: FormeId;
    /**
     * The version group the records come from. A request for a DLC group names the group it expands here. `null` only when
     * no group outside Champions has data.
     * @source derived
     */
    versionGroup: VersionGroupId | null;
    /**
     * Formes whose learnset was copied because this forme has none in `versionGroup`. A DLC group reading the group it expands
     * is not a borrow and does not appear here.
     * @source derived
     */
    borrowedFrom?: FormeId[];
    /**
     * The learn records, with event rows from @pkmn.
     * @source pokeapi
     */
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
    /** Present only for a game with a wild file: `coverage` is `species-and-levels` or `species-and-levels-shared` (then `encounters` is empty), or the game has encounter rows and `Game.encounterCoverage.wildLevels` is set. One row for each forme the game's wild file lists. A row does not say where the forme is found, so it can list a forme that has no encounter row. Read `coverage` before you read a row as "found in this game". */
    wildLevels?: WildLevel[];
    /** Present with `wildLevels` or when `Game.encounterCoverage.wildZones` is set. Holds rows only for Legends: Arceus (mass outbreak areas), Legends: Z-A (wild zones), Brilliant Diamond and Shining Pearl (Grand Underground caves) and HeartGold and SoulSilver (Pokéwalker courses). Empty for every other game with `wildLevels`. */
    wildZones?: WildZone[];
    /** Present when `Game.encounterCoverage.wildPlaces` is set: the forme's rows for the game, which are not encounters. Empty for a forme with none. */
    wildPlaces?: WildPlace[];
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
export type ConquestWarriorId = string;
export type ConquestSkillId = string;
export type ConquestKingdomId = string;
export type ConquestEpisodeId = string;
export type ConquestStat = 'hp' | 'attack' | 'defense' | 'speed' | 'range';
/** A stat a Pokémon must reach. */
export interface ConquestEvolutionStat {
    /**
     * The stat.
     * @source pokeapi
     */
    name: ConquestStat;
    /**
     * The value it must reach.
     * @source pokeapi
     */
    minimum: number;
}
/** What must hold to evolve into a species in Pokémon Conquest. Every field present must hold. */
export interface ConquestEvolution {
    /**
     * A stat to reach.
     * @source pokeapi
     */
    stat?: ConquestEvolutionStat;
    /**
     * The link with its warrior to reach, in percent.
     * @source pokeapi
     */
    minimumLink?: number;
    /**
     * The kingdom to be in.
     * @source pokeapi
     */
    kingdom?: ConquestKingdomId;
    /**
     * The gender the warrior must be.
     * @source pokeapi
     */
    warriorGender?: 'male' | 'female';
    /**
     * The item to hold.
     * @source pokeapi
     */
    item?: ItemId;
    /**
     * It must knock out a Pokémon.
     * @source pokeapi
     */
    koRequired?: true;
}
/** The stats of a species in Pokémon Conquest. */
export interface ConquestStats {
    /**
     * HP.
     * @source pokeapi
     */
    hp: number;
    /**
     * Attack.
     * @source pokeapi
     */
    attack: number;
    /**
     * Defense.
     * @source pokeapi
     */
    defense: number;
    /**
     * Speed.
     * @source pokeapi
     */
    speed: number;
    /**
     * How many tiles it can move.
     * @source pokeapi
     */
    range: number;
}
/** A species as Pokémon Conquest holds it. */
export interface ConquestSpecies {
    /**
     * The species ID.
     * @source derived
     */
    id: SpeciesId;
    /**
     * The number in the game's gallery.
     * @source pokeapi
     */
    galleryNumber: number;
    /**
     * Base stats.
     * @source pokeapi
     */
    stats: ConquestStats;
    /**
     * The one move it uses.
     * @source pokeapi
     */
    move: MoveId;
    /**
     * One to three abilities, in slot order. A Conquest-only one is in `conquest/abilities.json` alone.
     * @source pokeapi
     */
    abilities: AbilityId[];
    /**
     * What must hold to evolve into this species. Left out where it evolves from nothing in this game.
     * @source pokeapi
     */
    evolution?: ConquestEvolution;
}
/** One entry of `conquest/species/index.json`. */
export interface ConquestSpeciesRow {
    /**
     * The species ID.
     * @source derived
     */
    id: SpeciesId;
    /**
     * The number in the game's gallery.
     * @source pokeapi
     */
    galleryNumber: number;
}
/** A move as Pokémon Conquest holds it. */
export interface ConquestMove {
    /**
     * The move ID.
     * @source derived
     */
    id: MoveId;
    /**
     * Power. Left out on a move that deals no damage.
     * @source pokeapi
     */
    power?: number;
    /**
     * Accuracy in percent. Left out where the source gives none.
     * @source pokeapi
     */
    accuracy?: number;
    /**
     * The chance of the added effect, in percent.
     * @source pokeapi
     */
    effectChance?: number;
    /**
     * The number of its entry in `effects`.
     * @source pokeapi
     */
    effect: number;
    /**
     * The number of its entry in `ranges`.
     * @source pokeapi
     */
    range: number;
    /**
     * The number of its entry in `displacements`. Left out where the move displaces nothing.
     * @source pokeapi
     */
    displacement?: number;
}
/** A move effect. In its text, `$effect_chance` stands for the move's `effectChance` and `$target` (or `$Target` at the start of a sentence) for what the move hits. */
export interface ConquestMoveEffect {
    /**
     * The effect number.
     * @source pokeapi
     */
    id: number;
    /**
     * One-line description.
     * @source pokeapi
     */
    shortEffect: string;
    /**
     * Full description.
     * @source pokeapi
     */
    effect: string;
}
/** The tiles a move hits. */
export interface ConquestMoveRange {
    /**
     * The range number.
     * @source pokeapi
     */
    id: number;
    /**
     * English name.
     * @source pokeapi
     */
    name: string;
    /**
     * What it covers.
     * @source pokeapi
     */
    description: string;
    /**
     * How many tiles it hits.
     * @source pokeapi
     */
    targets: number;
}
/** How a move moves the user or its target. In its text, `$target` (or `$Target` at the start of a sentence) stands for what the move hits. */
export interface ConquestMoveDisplacement {
    /**
     * The displacement number.
     * @source pokeapi
     */
    id: number;
    /**
     * English name.
     * @source pokeapi
     */
    name: string;
    /**
     * One-line description.
     * @source pokeapi
     */
    shortEffect: string;
    /**
     * Full description.
     * @source pokeapi
     */
    effect: string;
    /**
     * It moves the target.
     * @source pokeapi
     */
    affectsTarget?: true;
}
/** `conquest/moves.json`. The text a move points at is held once, by number. */
export interface ConquestMoves {
    /**
     * By move ID.
     * @source pokeapi
     */
    moves: Record<MoveId, ConquestMove>;
    /**
     * By effect number.
     * @source pokeapi
     */
    effects: Record<string, ConquestMoveEffect>;
    /**
     * By range number.
     * @source pokeapi
     */
    ranges: Record<string, ConquestMoveRange>;
    /**
     * By displacement number.
     * @source pokeapi
     */
    displacements: Record<string, ConquestMoveDisplacement>;
}
/** An ability in Pokémon Conquest, one entry of `conquest/abilities.json`. */
export interface ConquestAbility {
    /**
     * The ability ID. A Conquest-only ability has no ordinary record under it.
     * @source derived
     */
    id: AbilityId;
    /**
     * English name, on a Conquest-only ability. The source gives it no description.
     * @source pokeapi
     */
    name?: string;
}
/** What must hold for a warrior to reach a rank. Every field present must hold. */
export interface ConquestTransformation {
    /**
     * It happens as the story goes.
     * @source pokeapi
     */
    automatic?: true;
    /**
     * The link to reach, in percent.
     * @source pokeapi
     */
    requiredLink?: number;
    /**
     * The episode to have completed.
     * @source pokeapi
     */
    completedEpisode?: ConquestEpisodeId;
    /**
     * The episode that must be in play.
     * @source pokeapi
     */
    currentEpisode?: ConquestEpisodeId;
    /**
     * A warrior who must be in a distant kingdom.
     * @source pokeapi
     */
    distantWarrior?: ConquestWarriorId;
    /**
     * How many female warlords are needed.
     * @source pokeapi
     */
    femaleWarlords?: number;
    /**
     * How many Pokémon are needed.
     * @source pokeapi
     */
    pokemonCount?: number;
    /**
     * The type those Pokémon must have.
     * @source pokeapi
     */
    collectionType?: TypeId;
    /**
     * How many warriors are needed.
     * @source pokeapi
     */
    warriorCount?: number;
    /**
     * The listed species.
     * @source pokeapi
     */
    species?: SpeciesId[];
    /**
     * The listed warriors.
     * @source pokeapi
     */
    warriors?: ConquestWarriorId[];
}
/** A warrior's stats. */
export interface ConquestWarriorStats {
    /**
     * Power.
     * @source pokeapi
     */
    power: number;
    /**
     * Wisdom.
     * @source pokeapi
     */
    wisdom: number;
    /**
     * Charisma.
     * @source pokeapi
     */
    charisma: number;
    /**
     * Capacity.
     * @source pokeapi
     */
    capacity: number;
}
/** One rank of a warrior. */
export interface ConquestWarriorRank {
    /**
     * The rank, from 1.
     * @source pokeapi
     */
    rank: number;
    /**
     * The warrior skill at this rank.
     * @source pokeapi
     */
    skill: ConquestSkillId;
    /**
     * Stats at this rank.
     * @source pokeapi
     */
    stats: ConquestWarriorStats;
    /**
     * What leads to this rank. Left out where the source gives nothing.
     * @source pokeapi
     */
    transformation?: ConquestTransformation;
    /**
     * The highest link with each species, in percent. Zeros are kept.
     * @source pokeapi
     */
    linkLimits: Record<SpeciesId, number>;
}
/** A warrior of Pokémon Conquest. */
export interface ConquestWarrior {
    /**
     * The warrior ID.
     * @source pokeapi
     */
    id: ConquestWarriorId;
    /**
     * English name.
     * @source pokeapi
     */
    name: string;
    /**
     * The look a generic warrior shares with others.
     * @source pokeapi
     */
    archetype?: string;
    /**
     * Gender.
     * @source pokeapi
     */
    gender: 'male' | 'female';
    /**
     * The types the warrior does best with.
     * @source pokeapi
     */
    specialties: TypeId[];
    /**
     * By rank.
     * @source pokeapi
     */
    ranks: ConquestWarriorRank[];
}
/** One entry of `conquest/warriors/index.json`. */
export interface ConquestWarriorRow {
    /**
     * The warrior ID.
     * @source pokeapi
     */
    id: ConquestWarriorId;
    /**
     * English name.
     * @source pokeapi
     */
    name: string;
    /**
     * The look a generic warrior shares with others.
     * @source pokeapi
     */
    archetype?: string;
}
/** A warrior skill. */
export interface ConquestSkill {
    /**
     * The skill ID.
     * @source pokeapi
     */
    id: ConquestSkillId;
    /**
     * English name.
     * @source pokeapi
     */
    name: string;
}
/** A kingdom of Ransei. */
export interface ConquestKingdom {
    /**
     * The kingdom ID.
     * @source pokeapi
     */
    id: ConquestKingdomId;
    /**
     * English name.
     * @source pokeapi
     */
    name: string;
    /**
     * Its type.
     * @source pokeapi
     */
    type: TypeId;
}
/** An episode of the story. */
export interface ConquestEpisode {
    /**
     * The episode ID.
     * @source pokeapi
     */
    id: ConquestEpisodeId;
    /**
     * English name.
     * @source pokeapi
     */
    name: string;
    /**
     * The warriors it lists. Left out where the source lists none.
     * @source pokeapi
     */
    warriors?: ConquestWarriorId[];
}
/** A Create-A-Pokémon (CAP) species: fan-made by Smogon, and never part of ordinary data. Fields only PokeAPI fills are not in the type. */
export type CapSpecies = Pick<Species, 'id' | 'name' | 'sourceIds' | 'introducedIn' | 'eggGroups' | 'genderRatio' | 'color' | 'formes'> & {
    /** Showdown's negative number. */
    num: number;
};
export type CapForme = Pick<Forme, 'id' | 'name' | 'sourceIds' | 'introducedIn' | 'species' | 'formeName' | 'kind' | 'types' | 'baseStats' | 'abilities' | 'changesFrom' | 'revertsTo' | 'trigger' | 'fixedGender' | 'events' | 'eventOnly'> & {
    /** In kilograms. */
    weight: number;
    /** In metres. */
    height: number;
};
/** A CAP move. No game introduced it, so it has no `introducedIn`. */
export type CapMove = Omit<StandardMove, 'introducedIn' | 'availability'>;
export type CapAbility = Omit<Ability, 'introducedIn' | 'availability'>;
export type CapItem = Pick<Item, 'id' | 'sourceIds' | 'effect' | 'shortEffect' | 'fling' | 'users'> & {
    name: string;
    introducedIn: Generation;
};
/** Showdown states no friendship threshold, so CAP's friendship condition has no `min`. */
export type CapCondition = Condition | {
    kind: 'friendship';
};
/** `recordedIn` is empty: no game records a CAP evolution. */
export type CapEvolutionMethod = Omit<EvolutionMethod, 'conditions'> & {
    conditions: CapCondition[];
};
export type CapEvolution = Omit<Evolution, 'methods'> & {
    methods: CapEvolutionMethod[];
};
export type CapEvolutionChain = Omit<EvolutionChain, 'evolutions'> & {
    evolutions: CapEvolution[];
};
/** A Pokéstar Studios prop or MissingNo. These come from the games, and are not ordinary Pokémon. */
export interface SpecialEntry {
    /**
     * The pkdex ID, made from the name. A crosswalk entry renames one that would take an ordinary ID.
     * @source derived
     */
    id: string;
    /**
     * English name.
     * @source pkmn
     */
    name: string;
    /**
     * `pokestar` for a name that starts with `Pokestar `, else `glitch`.
     * @source derived
     */
    kind: 'pokestar' | 'glitch';
    /**
     * Showdown's number: negative for Pokéstar, `0` for MissingNo.
     * @source pkmn
     */
    num: number;
    /**
     * One or two types. `bird`, which only MissingNo. has, has no type record.
     * @source pkmn
     */
    types: TypeId[];
    /**
     * The six base stats.
     * @source pkmn
     */
    baseStats: StatTable;
    /**
     * Abilities by slot. Empty for MissingNo.
     * @source pkmn
     */
    abilities: {
        '0'?: AbilityId;
        '1'?: AbilityId;
        H?: AbilityId;
        S?: AbilityId;
    };
    /**
     * In metres.
     * @source pkmn
     */
    height?: number;
    /**
     * In kilograms.
     * @source pkmn
     */
    weight?: number;
    /**
     * Pokédex color.
     * @source pkmn
     */
    color?: string;
    /**
     * One or two egg groups.
     * @source pkmn
     */
    eggGroups: string[];
    /**
     * Eighths that are female, or `genderless`.
     * @source pkmn
     */
    genderRatio: 'genderless' | {
        female: number;
    };
    /**
     * The games the entry is from.
     * @source curated:tables/special-version-groups.json
     */
    versionGroups: VersionGroupId[];
    /**
     * The special entry this is a forme of.
     * @source pkmn
     */
    formeOf?: string;
    /**
     * The moves Showdown lists for it, with no methods.
     * @source pkmn
     */
    learnset?: MoveId[];
    /**
     * Its event distributions.
     * @source pkmn
     */
    events?: FormeEvent[];
    /**
     * Showdown's label for why it is in no current game.
     * @source pkmn
     */
    simulatorTags?: SimulatorTag[];
    /**
     * The entry's ID in each source.
     * @source derived
     */
    sourceIds: SourceIds;
}
/** A Showdown tier string, kept as written: `(OU)` is not `OU`. `Illegal` is never stored. */
export type CompetitiveTier = 'AG' | 'Uber' | '(Uber)' | '(AG)' | 'OU' | '(OU)' | 'UUBL' | 'UU' | 'RUBL' | 'RU' | 'NUBL' | 'NU' | 'PUBL' | 'PU' | 'ZUBL' | 'ZU' | 'NFE' | 'LC' | 'DUber' | '(DUber)' | 'DOU' | '(DOU)' | 'DBL' | 'DUU' | '(DUU)' | 'Unreleased' | 'CAP' | 'CAP NFE' | 'CAP LC';
/** A generation, `'1'` to `'9'`, or a real game that Showdown gives its own tiers, by the ID that formats name in `mod`. */
export type CompetitiveRuleset = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'gen1stadium' | 'gen3rs' | 'gen3frlg' | 'gen4pt' | 'gen5bw1' | 'gen6xy' | 'gen7sm' | 'gen7letsgo' | 'gen8bdsp' | 'gen8dlc1' | 'gen9predlc' | 'gen9dlc1' | 'champions' | 'championsregmb';
/** The tiers of one forme in one ruleset. A slot Showdown calls `Illegal` or does not state is left out. */
export interface TierSlots {
    /**
     * The singles tier.
     * @source showdown
     */
    singles?: CompetitiveTier;
    /**
     * The doubles tier, only where the row that applies states one.
     * @source showdown
     */
    doubles?: CompetitiveTier;
    /**
     * The National Dex tier, only where the row that applies states one.
     * @source showdown
     */
    nationalDex?: CompetitiveTier;
}
/** The tiers of one ruleset, `competitive/tiers/{ruleset}.json`. */
export interface TierFile {
    /**
     * The date of the last Showdown change to a file the competitive data is read from, `YYYY-MM-DD`.
     * @source showdown
     */
    asOf: string;
    /**
     * The ruleset of the file.
     * @source derived
     */
    ruleset: CompetitiveRuleset;
    /**
     * Showdown names with a tier that the pinned `@pkmn` packages do not know yet, so they are left out.
     * @source showdown
     */
    unmatched?: string[];
    /**
     * Tiers by forme ID. A forme with no usable tier is left out.
     * @source showdown
     */
    formes: Record<FormeId, TierSlots>;
}
/** A way to play on Showdown. Its lists alone never tell whether a team is legal. */
export interface Format {
    /**
     * Showdown's name, such as `[Gen 9] OU`.
     * @source showdown
     */
    name: string;
    /**
     * The mod the format runs on, which names a tier file where it is not a whole generation.
     * @source showdown
     */
    mod: string;
    /**
     * The battle type, such as `doubles`. Left out for singles.
     * @source showdown
     */
    gameType?: string;
    /**
     * Showdown's description, which may hold HTML.
     * @source showdown
     */
    description?: string;
    /**
     * The team generator, such as `random`, where players do not bring a team.
     * @source showdown
     */
    team?: string;
    /**
     * The rules in force, as Showdown's strings. A string that starts with `!` removes a rule.
     * @source showdown
     */
    rules: string[];
    /**
     * What the format bans: names, tiers and tags, as Showdown writes them.
     * @source showdown
     */
    bans: string[];
    /**
     * What the format allows again.
     * @source showdown
     */
    unbans: string[];
    /**
     * What a team may bring only a limited number of.
     * @source showdown
     */
    restricted: string[];
    /**
     * Set where the format also has rules written as code, so its lists are incomplete.
     * @source derived
     */
    hasCodeRules?: true;
}
/** A named rule that formats use. */
export interface FormatRule {
    /**
     * Showdown's name, as format rule lists write it.
     * @source showdown
     */
    name: string;
    /**
     * What the rule does.
     * @source showdown
     */
    description: string;
    /**
     * The rules it includes.
     * @source showdown
     */
    rules?: string[];
    /**
     * What it bans.
     * @source showdown
     */
    bans?: string[];
}
/** `competitive/formats.json`. */
export interface FormatsFile {
    /**
     * As `TierFile.asOf`.
     * @source showdown
     */
    asOf: string;
    /**
     * Formats by Showdown's format ID, such as `gen9ou`.
     * @source showdown
     */
    formats: Record<string, Format>;
    /**
     * Rules by Showdown's rule ID.
     * @source showdown
     */
    rules: Record<string, FormatRule>;
}
/** `competitive/ability-ratings.json`. */
export interface AbilityRatingsFile {
    /**
     * As `TierFile.asOf`.
     * @source showdown
     */
    asOf: string;
    /**
     * For each of Generations 3 to 9, a score from -1 to 5 by ability ID.
     * @source showdown
     */
    byGeneration: Record<string, Record<AbilityId, number>>;
}
/** `cap/tiers.json`: the tiers and ability ratings of the CAP entries. */
export interface CapTiersFile {
    /**
     * As `TierFile.asOf`.
     * @source showdown
     */
    asOf: string;
    /**
     * CAP forme tiers by ruleset and forme ID.
     * @source showdown
     */
    rulesets: Record<string, Record<FormeId, TierSlots>>;
    /**
     * CAP ability ratings by generation and ability ID.
     * @source showdown
     */
    abilityRatings: Record<string, Record<AbilityId, number>>;
}
/** The rulesets that have random-battle sets, named as the tier files name them. */
export type RandomBattleRuleset = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'gen7letsgo' | 'gen8bdsp' | 'champions';
/** Kinds whose file is a pool per forme, from which Showdown's generator builds a set. */
export type RandomBattlePoolKind = 'singles' | 'doubles' | 'little-cup' | 'free-for-all' | 'roster-ranch-rumble';
/** Kinds whose file holds ready-made sets. */
export type RandomBattleFactoryKind = 'battle-factory' | 'bss-factory' | '1v1-factory';
export type RandomBattleKind = RandomBattlePoolKind | RandomBattleFactoryKind | 'draft-factory';
/** A move in a random-battle set: a move ID, or Hidden Power with the type the set names, as pkdex has one Hidden Power record. */
export type RandomBattleMove = MoveId | {
    /**
     * Always `hidden-power`.
     * @source derived
     */
    move: MoveId;
    /**
     * The type of the Hidden Power.
     * @source showdown
     */
    type: TypeId;
};
/** A name Showdown uses that the pinned `@pkmn` packages do not know yet. The set that holds it is left out. */
export interface RandomBattleUnmatched {
    /**
     * The name, in Showdown's ID form.
     * @source showdown
     */
    name: string;
    /**
     * What the name is of.
     * @source derived
     */
    kind: 'forme' | 'move' | 'ability' | 'item' | 'nature' | 'type';
    /**
     * The forme whose set was left out. Absent for a matchup, and where the forme is the unknown name.
     * @source derived
     */
    forme?: FormeId;
}
/** What every random-battle file starts with. */
export interface RandomBattleHeader {
    /**
     * The date of the last Showdown change to the file the sets are read from, `YYYY-MM-DD`.
     * @source showdown
     */
    asOf: string;
    /**
     * The ruleset of the file.
     * @source derived
     */
    ruleset: RandomBattleRuleset;
    /**
     * The names whose sets were left out.
     * @source derived
     */
    unmatched?: RandomBattleUnmatched[];
}
/** One role of a forme in a pool: what Showdown's generator picks from. Items, EVs and team rules are decided in its code, and do not ship. */
export interface RandomBattleSet {
    /**
     * Showdown's label, such as `Bulky Attacker`. A forme can have two sets with the same role.
     * @source showdown
     */
    role?: string;
    /**
     * The moves the generator picks from. Generation 1 repeats a move to make it likelier.
     * @source showdown
     */
    movePool?: RandomBattleMove[];
    /**
     * The abilities it picks from.
     * @source showdown
     */
    abilities?: AbilityId[];
    /**
     * The Tera types it picks from.
     * @source showdown
     */
    teraTypes?: TypeId[];
    /**
     * The types it prefers attacks of.
     * @source showdown
     */
    preferredTypes?: TypeId[];
    /**
     * Generation 1 only: a set holds at most one of these.
     * @source showdown
     */
    exclusiveMoves?: RandomBattleMove[];
    /**
     * Generation 1 only: taken before the pool.
     * @source showdown
     */
    essentialMoves?: RandomBattleMove[];
    /**
     * Generation 1 only: taken all together or not at all.
     * @source showdown
     */
    comboMoves?: RandomBattleMove[];
    /**
     * Roster Ranch Rumble only: a move the forme always has.
     * @source showdown
     */
    flagshipMove?: RandomBattleMove;
    /**
     * Roster Ranch Rumble only: a second move the forme always has.
     * @source showdown
     */
    secondaryMove?: RandomBattleMove;
}
export interface RandomBattlePoolForme {
    /**
     * The level, where the source writes one.
     * @source showdown
     */
    level?: number;
    /**
     * The sets of the forme.
     * @source showdown
     */
    sets: RandomBattleSet[];
}
export interface RandomBattlePoolFile extends RandomBattleHeader {
    /**
     * The kind of battle.
     * @source derived
     */
    kind: RandomBattlePoolKind;
    /**
     * Pools by forme ID.
     * @source showdown
     */
    formes: Record<FormeId, RandomBattlePoolForme>;
}
/** A ready-made set. Each list of alternatives is one the generator picks one from. */
export interface FactorySet {
    /**
     * The forme of the set. It can differ from the key it is listed under.
     * @source showdown
     */
    forme: FormeId;
    /**
     * The appearance of the forme.
     * @source showdown
     */
    appearance?: AppearanceId;
    /**
     * Alternative held items. `null` means it holds nothing.
     * @source showdown
     */
    heldItems: (ItemId | null)[];
    /**
     * Alternative abilities.
     * @source showdown
     */
    abilities: AbilityId[];
    /**
     * Alternative natures.
     * @source showdown
     */
    natures: NatureId[];
    /**
     * Move slots, each a list of alternatives.
     * @source showdown
     */
    moveSlots: RandomBattleMove[][];
    /**
     * EVs. A stat left out is 0.
     * @source showdown
     */
    evs: Partial<StatTable>;
    /**
     * IVs. A stat left out is 31.
     * @source showdown
     */
    ivs?: Partial<StatTable>;
    /**
     * Alternative Tera types.
     * @source showdown
     */
    teraTypes?: TypeId[];
    /**
     * The set is built around Terastallizing.
     * @source showdown
     */
    wantsTera?: boolean;
    /**
     * How likely the set is, relative to the forme's others.
     * @source showdown
     */
    weight?: number;
    /**
     * The gender, where the set fixes one.
     * @source showdown
     */
    gender?: Gender;
    /**
     * The set is Shiny.
     * @source showdown
     */
    shiny?: boolean;
    /**
     * Friendship, where the set fixes it.
     * @source showdown
     */
    friendship?: number;
    /**
     * The Pokémon can Gigantamax.
     * @source showdown
     */
    gigantamax?: boolean;
    /**
     * The level, where the source writes one.
     * @source showdown
     */
    level?: number;
}
export interface FactoryForme {
    /**
     * How likely the forme is, relative to the others.
     * @source showdown
     */
    weight?: number;
    /**
     * Meant to be a team's Mega Evolution. The generator skips it once the team has its limit of Megas. It does not describe each set.
     * @source showdown
     */
    megaOnly?: true;
    /**
     * Meant to be a team's Z-Move user. The generator never reads it.
     * @source showdown
     */
    zMoveOnly?: true;
    /**
     * The intended limit of one such Pokémon per team. Showdown's current generator always skips these formes.
     * @source showdown
     */
    sharedLimit?: true;
    /**
     * The sets of the forme.
     * @source showdown
     */
    sets: FactorySet[];
}
export interface FactoryPool {
    /**
     * Showdown's tier string, such as `Uber`. Only Battle Factory has tiers.
     * @source showdown
     */
    tier?: string;
    /**
     * The pool of the single-type teams.
     * @source derived
     */
    monotype?: true;
    /**
     * Sets by forme ID.
     * @source showdown
     */
    formes: Record<FormeId, FactoryForme>;
}
export interface RandomBattleFactoryFile extends RandomBattleHeader {
    /**
     * The kind of battle.
     * @source derived
     */
    kind: RandomBattleFactoryKind;
    /**
     * One pool per tier for Battle Factory, and one pool otherwise.
     * @source showdown
     */
    pools: FactoryPool[];
}
/** A Pokémon of a Draft Factory matchup. */
export interface DraftMember {
    /**
     * The forme. A forme that exists only in battle is given as the one brought to it.
     * @source showdown
     */
    forme: FormeId;
    /**
     * The appearance of the forme.
     * @source showdown
     */
    appearance?: AppearanceId;
    /**
     * `null` means it holds nothing.
     * @source showdown
     */
    heldItem: ItemId | null;
    /**
     * The ability.
     * @source showdown
     */
    ability: AbilityId;
    /**
     * The moves.
     * @source showdown
     */
    moves: MoveId[];
    /**
     * Absent where none is given, which plays as neutral.
     * @source showdown
     */
    nature?: NatureId;
    /**
     * EVs. A stat left out is 0.
     * @source showdown
     */
    evs?: Partial<StatTable>;
    /**
     * IVs. A stat left out is 31.
     * @source showdown
     */
    ivs?: Partial<StatTable>;
    /**
     * The member is Shiny.
     * @source showdown
     */
    shiny?: boolean;
    /**
     * The Tera type.
     * @source showdown
     */
    teraType: TypeId;
    /**
     * The team may Terastallize this member.
     * @source showdown
     */
    teraCaptain?: true;
}
export interface DraftMatchup {
    /**
     * The two teams that play each other.
     * @source showdown
     */
    teams: [DraftMember[], DraftMember[]];
}
/** The Draft Factory matchups, as `randomBattles` returns them. On disk they are an index and numbered parts. */
export interface RandomBattleDraftFile extends RandomBattleHeader {
    /**
     * The kind of battle.
     * @source derived
     */
    kind: 'draft-factory';
    /**
     * In Showdown's order. A matchup has no ID, and positions can change between releases.
     * @source showdown
     */
    matchups: DraftMatchup[];
}
/** `competitive/random-battles/9/draft-factory/index.json`. */
export interface RandomBattleDraftIndex extends RandomBattleHeader {
    /**
     * @source derived
     */
    kind: 'draft-factory';
    /**
     * The numbered parts `1.json`, `2.json` and so on, in order: the position of each one's first matchup and how many it holds.
     * @source derived
     */
    parts: {
        first: number;
        count: number;
    }[];
}
export type RandomBattleFile = RandomBattlePoolFile | RandomBattleFactoryFile | RandomBattleDraftFile;
export type StatFormulaId = 'generation-1' | 'standard' | 'lets-go' | 'legends-arceus' | 'champions';
export type TrainingKind = 'stat-experience' | 'effort-values' | 'awakening-values' | 'effort-levels' | 'stat-points';
/** A stat that training raises. */
export type TrainedStat = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
/** How a Pokémon is trained in a group. */
export interface StatTraining {
    /**
     * The kind of training value. Effort levels are in `effort-levels.json`.
     * @source curated:scripts/build/statRules.ts
     */
    kind: TrainingKind;
    /**
     * The most one stat holds.
     * @source curated:scripts/build/statRules.ts
     */
    perStatMax?: number | Missing;
    /**
     * The most all six stats hold together. Left out where the game states no total.
     * @source curated:scripts/build/statRules.ts
     */
    totalMax?: number | Missing;
    /**
     * How many training points make one stat point at level 100.
     * @source curated:scripts/build/statRules.ts
     */
    pointsPerStat?: number;
    /**
     * What a defeated Pokémon gives: its base stats as stat experience, or its effort yield.
     * @source curated:scripts/build/statRules.ts
     */
    yieldFrom?: 'base-stats' | 'effort-yield';
    /**
     * The effort values that convert to the first stat point of a stat and to each further one.
     * @source curated:scripts/build/statRules.ts
     */
    effortValueConversion?: {
        firstPoint: number;
        nextPoint: number;
    };
}
/** The stat formula of a set of version groups and its constants. The schema docs write out each formula. */
export interface StatRule {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/statRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The formula that uses the constants.
     * @source curated:scripts/build/statRules.ts
     */
    formula: StatFormulaId;
    /**
     * The formula's constants by name.
     * @source curated:scripts/build/statRules.ts
     */
    constants: Record<string, number>;
    /**
     * The highest level, and the level every Pokémon battles at where there is one.
     * @source curated:scripts/build/statRules.ts
     */
    level: {
        max: number;
        fixed?: number;
    };
    /**
     * The range of the individual values. Left out where the game has none.
     * @source curated:scripts/build/statRules.ts
     */
    individualValues?: {
        kind: 'iv' | 'dv';
        min: number;
        max: number;
    };
    /**
     * How stats are trained.
     * @source curated:scripts/build/statRules.ts
     */
    training: StatTraining;
    /**
     * The nature multipliers. Left out where natures change no stat.
     * @source curated:scripts/build/statRules.ts
     */
    natureMultipliers?: {
        raised: number;
        neutral: number;
        lowered: number;
    };
    /**
     * Let\'s Go: the stat bonus from friendship, in equal steps.
     * @source curated:scripts/build/statRules.ts
     */
    friendshipBonus?: {
        maxFriendship: number;
        steps: number;
        percentPerStep: number;
    };
    /**
     * The lowest level for hyper training, and what it gives: the individual value the stat counts as, or in Legends: Arceus the lowest effort level.
     * @source curated:scripts/build/statRules.ts
     */
    hyperTraining?: {
        minLevel: number;
        countsAsIv?: number;
        minEffortLevel?: number;
    } | Missing;
    /**
     * Let\'s Go: the constants of CP.
     * @source curated:scripts/build/statRules.ts
     */
    combatPower?: {
        max: number;
        levelMultiplier: number;
        levelDivisor: number;
        awakeningLevelMultiplier: number;
        awakeningLevelDivisor: number;
        awakeningBonus: number;
    };
    /**
     * A species with this base HP has 1 HP.
     * @source curated:scripts/build/statRules.ts
     */
    oneHpBaseStat?: number;
}
/** What an item does to a training value. */
export interface TrainingItem {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/statRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The item.
     * @source curated:scripts/build/statRules.ts
     */
    item: ItemId;
    /**
     * The stats it changes.
     * @source curated:scripts/build/statRules.ts
     */
    stats?: TrainedStat[];
    /**
     * The training points added. Negative where the item takes them away.
     * @source curated:scripts/build/statRules.ts
     */
    amount: number;
    /**
     * The item raises a stat only to this value.
     * @source curated:scripts/build/statRules.ts
     */
    upTo?: number;
    /**
     * What happens at the cap: the item cannot be used, or it gives what is left.
     * @source curated:scripts/build/statRules.ts
     */
    atCap: 'refuses' | 'clamps' | Missing;
    /**
     * The lowest level that takes the item.
     * @source curated:scripts/build/statRules.ts
     */
    minLevel?: number;
    /**
     * A stat above `above` drops to `to` instead of losing `amount`.
     * @source curated:scripts/build/statRules.ts
     */
    dropsTo?: {
        above: number;
        to: number;
    };
}
/** An effect that changes what battles give while a Pokémon holds an item or has Pokérus. */
export interface TrainingModifier {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/statRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * An item ID, or `pokerus`.
     * @source curated:scripts/build/statRules.ts
     */
    source: string;
    /**
     * Multiplies the training values gained.
     * @source curated:scripts/build/statRules.ts
     */
    multiply?: number;
    /**
     * Adds training values of one stat.
     * @source curated:scripts/build/statRules.ts
     */
    add?: {
        stat: TrainedStat;
        amount: number;
    };
    /**
     * Multiplies Speed while held.
     * @source curated:scripts/build/statRules.ts
     */
    speed?: number;
}
/** Let's Go: how many candies one more awakening value costs. */
export interface CandyCost {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/statRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The candy size.
     * @source curated:scripts/build/statRules.ts
     */
    size: 'regular' | 'l' | 'xl' | 'species';
    /**
     * The first awakening value the cost holds for.
     * @source curated:scripts/build/statRules.ts
     */
    from: number;
    /**
     * The last one.
     * @source curated:scripts/build/statRules.ts
     */
    to: number;
    /**
     * Candies for each point.
     * @source curated:scripts/build/statRules.ts
     */
    cost: number;
}
/** `stat-rules.json`. */
export interface StatRules {
    /**
     * The stat formulas.
     * @source curated:scripts/build/statRules.ts
     */
    rules: StatRule[];
    /**
     * The training items.
     * @source curated:scripts/build/statRules.ts
     */
    items: TrainingItem[];
    /**
     * Pokérus, the Macho Brace and the Power items.
     * @source curated:scripts/build/statRules.ts
     */
    modifiers: TrainingModifier[];
    /**
     * Let's Go's candy cost table.
     * @source curated:scripts/build/statRules.ts
     */
    candyCosts: CandyCost[];
}
/** A number, or a fraction as `[numerator, denominator]`. */
export type RuleValue = number | Fraction;
/** One constant of a battle formula. */
export interface BattleFactor {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/battleRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * What the constant is.
     * @source curated:scripts/build/battleRules.ts
     */
    id: string;
    /**
     * The constant.
     * @source curated:scripts/build/battleRules.ts
     */
    value?: RuleValue | Missing;
    /**
     * The constants, where the rule has several in order.
     * @source curated:scripts/build/battleRules.ts
     */
    values?: RuleValue[];
    /**
     * Condition codes that all apply.
     * @source curated:scripts/build/battleRules.ts
     */
    when?: string[];
    /**
     * The inclusive span of the input the row covers; `null` has no upper end.
     * @source curated:scripts/build/battleRules.ts
     */
    range?: [number, number | null];
}
/** A Poké Ball's catch multiplier. */
export interface BallRule {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/battleRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * What the constant is.
     * @source curated:scripts/build/battleRules.ts
     */
    id: string;
    /**
     * The constant.
     * @source curated:scripts/build/battleRules.ts
     */
    value?: RuleValue | Missing;
    /**
     * The constants, where the rule has several in order.
     * @source curated:scripts/build/battleRules.ts
     */
    values?: RuleValue[];
    /**
     * Condition codes that all apply.
     * @source curated:scripts/build/battleRules.ts
     */
    when?: string[];
    /**
     * The inclusive span of the input the row covers; `null` has no upper end.
     * @source curated:scripts/build/battleRules.ts
     */
    range?: [number, number | null];
    /**
     * The ball.
     * @source curated:scripts/build/battleRules.ts
     */
    ball: ItemId;
}
/** Legends: Z-A: a constant of move cooldown. */
export interface CooldownRule {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/battleRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * What the constant is.
     * @source curated:scripts/build/battleRules.ts
     */
    id: string;
    /**
     * The constant.
     * @source curated:scripts/build/battleRules.ts
     */
    value?: RuleValue | Missing;
    /**
     * The constants, where the rule has several in order.
     * @source curated:scripts/build/battleRules.ts
     */
    values?: RuleValue[];
    /**
     * Condition codes that all apply.
     * @source curated:scripts/build/battleRules.ts
     */
    when?: string[];
    /**
     * The inclusive span of the input the row covers; `null` has no upper end.
     * @source curated:scripts/build/battleRules.ts
     */
    range?: [number, number | null];
    /**
     * Set where the number rests on community testing.
     * @source curated:scripts/build/battleRules.ts
     */
    evidence?: 'community';
}
/** What an action does to friendship. */
export interface FriendshipRule {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/battleRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The action.
     * @source curated:scripts/build/battleRules.ts
     */
    action: string;
    /**
     * The friendship each change applies from.
     * @source curated:scripts/build/battleRules.ts
     */
    bands?: number[];
    /**
     * The change in each band.
     * @source curated:scripts/build/battleRules.ts
     */
    changes: (number | Missing)[] | Missing;
}
/** An ability known to act in a game that stores abilities and otherwise gives them no effect. */
export interface ActiveAbility {
    /**
     * The version groups the row holds for.
     * @source curated:scripts/build/battleRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The ability.
     * @source curated:scripts/build/battleRules.ts
     */
    ability: AbilityId;
}
/** An inclusive range. */
export interface SideFeatureRange {
    /**
     * Lowest.
     * @source curated:scripts/build/sideFeatures.ts
     */
    min: number;
    /**
     * Highest.
     * @source curated:scripts/build/sideFeatures.ts
     */
    max: number;
}
/** What an island needs and gives in one development phase. */
export interface PelagoPhase {
    /**
     * 1 to 3.
     * @source curated:scripts/build/sideFeatures.ts
     */
    phase: number;
    /**
     * Pokémon the player must have in the PC Boxes. Absent where the phase needs nothing.
     * @source curated:scripts/build/sideFeatures.ts
     */
    pokemonNeeded?: number;
    /**
     * Plain Beans that the step uses up.
     * @source curated:scripts/build/sideFeatures.ts
     */
    plainBeansNeeded?: number;
    /**
     * Berry plots of Isle Aplenny.
     * @source curated:scripts/build/sideFeatures.ts
     */
    plots?: number;
    /**
     * Items an Isle Aphun expedition brings back.
     * @source curated:scripts/build/sideFeatures.ts
     */
    itemsPerExpedition?: number;
    /**
     * Groups that can play on Isle Evelup.
     * @source curated:scripts/build/sideFeatures.ts
     */
    groups?: number;
    /**
     * Experience of one Isle Evelup session with the Level Boost Drink.
     * @source curated:scripts/build/sideFeatures.ts
     */
    experiencePerSession?: number;
    /**
     * Effort values of one Isle Evelup session.
     * @source curated:scripts/build/sideFeatures.ts
     */
    effortValuesPerSession?: number;
    /**
     * Pokémon the Isle Avue baths hold.
     * @source curated:scripts/build/sideFeatures.ts
     */
    capacity?: number;
    /**
     * Hours between two friendship gains in the Isle Avue baths.
     * @source curated:scripts/build/sideFeatures.ts
     */
    relaxHours?: number;
}
/** An item an Isle Aphun path can give. */
export interface AphunPathItem {
    /**
     * The item.
     * @source curated:scripts/build/sideFeatures.ts
     */
    item: ItemId;
    /**
     * An order. No source gives percentages.
     * @source curated:scripts/build/sideFeatures.ts
     */
    rarity: 'very-common' | 'common' | 'rare' | 'very-rare';
    /**
     * On the Interesting-Item path, the phase from which the item is found, when later than the path.
     * @source curated:scripts/build/sideFeatures.ts
     */
    phase?: number;
    /**
     * The games that give it. Absent means both pairs.
     * @source curated:scripts/build/sideFeatures.ts
     */
    versionGroups?: VersionGroupId[];
}
/** An exploration path of Isle Aphun. */
export interface AphunPath {
    /**
     * pkdex's own ID.
     * @source curated:scripts/build/sideFeatures.ts
     */
    id: string;
    /**
     * The official name.
     * @source curated:scripts/build/sideFeatures.ts
     */
    name: string;
    /**
     * The game's description, where a second source has the same words.
     * @source curated:scripts/build/sideFeatures.ts
     */
    text?: string;
    /**
     * The island phase that opens the path.
     * @source curated:scripts/build/sideFeatures.ts
     */
    phase: number;
    /**
     * The items.
     * @source curated:scripts/build/sideFeatures.ts
     */
    items: AphunPathItem[];
}
/** What Mohn says about a Pokémon relaxing on Isle Avue. */
export interface PelagoMessage {
    /**
     * The game's line. `{pokemon}` stands for the name.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    text: string;
    /**
     * Lowest friendship it is said at.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    minFriendship?: number;
    /**
     * Highest friendship it is said at.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    maxFriendship?: number;
    /**
     * Said instead to an overheated Pokémon.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    state?: 'overheated';
}
/** One island of the Poké Pelago. */
export interface PelagoIsland {
    /**
     * pkdex's own ID.
     * @source curated:scripts/build/sideFeatures.ts
     */
    id: string;
    /**
     * The official name.
     * @source curated:scripts/build/sideFeatures.ts
     */
    name: string;
    /**
     * The three development phases.
     * @source curated:scripts/build/sideFeatures.ts
     */
    phases: PelagoPhase[];
    /**
     * Hours between two selections of visitors.
     * @source curated:scripts/build/sideFeatures.ts
     */
    visitorHours?: number;
    /**
     * Most Poké Beans that lie on the ground.
     * @source curated:scripts/build/sideFeatures.ts
     */
    beansOnGround?: number;
    /**
     * Pokémon from the PC Boxes shown on the island. It depends on the phase; no source says how.
     * @source curated:scripts/build/sideFeatures.ts
     */
    boxPokemon?: SideFeatureRange;
    /**
     * Hours an expedition takes.
     * @source curated:scripts/build/sideFeatures.ts
     */
    expeditionHours?: number;
    /**
     * Minutes of one play session.
     * @source curated:scripts/build/sideFeatures.ts
     */
    sessionMinutes?: number;
    /**
     * Sessions that can be ordered.
     * @source curated:scripts/build/sideFeatures.ts
     */
    sessions?: SideFeatureRange;
    /**
     * Pokémon in one group or bath.
     * @source curated:scripts/build/sideFeatures.ts
     */
    groupSize?: SideFeatureRange;
    /**
     * Friendship gained each relaxation timer.
     * @source curated:scripts/build/sideFeatures.ts
     */
    friendshipPerTick?: number;
    /**
     * Egg cycles an Egg loses each timer.
     * @source curated:scripts/build/sideFeatures.ts
     */
    eggCyclesPerTick?: number;
    /**
     * Hours until a Pokémon overheats.
     * @source curated:scripts/build/sideFeatures.ts
     */
    overheatAfterHours?: number;
    /**
     * Friendship change while overheated.
     * @source curated:scripts/build/sideFeatures.ts
     */
    overheatedFriendshipPerTick?: number;
    /**
     * Hours until it overheats again after being cooled.
     * @source curated:scripts/build/sideFeatures.ts
     */
    overheatAgainAfterHours?: number;
    /**
     * Isle Avue's lines.
     * @source curated:scripts/build/sideFeatures.ts
     */
    messages?: PelagoMessage[];
    /**
     * Isle Aphun's paths.
     * @source curated:scripts/build/sideFeatures.ts
     */
    paths?: AphunPath[];
}
/** A visitor of the stage before Akala Island. The games hold it, but the Pelago cannot be visited until later, so nobody can meet it. */
export interface UnusedVisitor {
    /**
     * The game.
     * @source curated:scripts/build/sideFeatures.ts
     */
    version: GameId;
    /**
     * The Pokémon.
     * @source curated:scripts/build/sideFeatures.ts
     */
    forme: FormeId;
    /**
     * Lowest level. The Ultra games' levels are Serebii's.
     * @source curated:scripts/build/sideFeatures.ts
     */
    minLevel: number;
    /**
     * Highest level.
     * @source curated:scripts/build/sideFeatures.ts
     */
    maxLevel: number;
    /**
     * Percent.
     * @source curated:scripts/build/sideFeatures.ts
     */
    rate: number;
}
/** `side-features/poke-pelago.json`. Isle Abeens' visitors are in the location areas of `poke-pelago`. */
export interface PokePelago {
    /**
     * The games with the Poké Pelago.
     * @source curated:scripts/build/sideFeatures.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * How many times as fast a filled bean crate makes an island's timer run.
     * @source curated:scripts/build/sideFeatures.ts
     */
    crateSpeed: number;
    /**
     * The reward for finishing every island.
     * @source curated:scripts/build/sideFeatures.ts
     */
    completionReward: {
        rainbowBeans: number;
    };
    /**
     * The five islands.
     * @source curated:scripts/build/sideFeatures.ts
     */
    islands: PelagoIsland[];
    /**
     * Visitors nobody can meet.
     * @source curated:scripts/build/sideFeatures.ts
     */
    unusedVisitors: UnusedVisitor[];
}
/** When an action gives its points. */
export interface RefreshCondition {
    /**
     * Where the Pokémon is petted.
     * @source curated:scripts/build/sideFeatures.ts
     */
    spot?: 'normal' | 'favored' | 'disfavored';
    /**
     * Enjoyment under this.
     * @source curated:scripts/build/sideFeatures.ts
     */
    enjoymentBelow?: number;
    /**
     * Enjoyment of this or more.
     * @source curated:scripts/build/sideFeatures.ts
     */
    enjoymentFrom?: number;
    /**
     * Fewer than this many favored pets in a row.
     * @source curated:scripts/build/sideFeatures.ts
     */
    inARowBelow?: number;
    /**
     * This many favored pets in a row or more.
     * @source curated:scripts/build/sideFeatures.ts
     */
    inARowFrom?: number;
    /**
     * How the Pokémon likes the flavor.
     * @source curated:scripts/build/sideFeatures.ts
     */
    flavor?: 'disliked' | 'neutral' | 'liked';
    /**
     * Whether it has a care condition.
     * @source curated:scripts/build/sideFeatures.ts
     */
    needsCare?: boolean;
    /**
     * About this many steps.
     * @source curated:scripts/build/sideFeatures.ts
     */
    steps?: number;
}
/** Points an action of Pokémon Refresh gives. All three stats run from 0 to 255, and 0 means no change is stated. */
export interface RefreshAction {
    /**
     * pkdex's own ID.
     * @source curated:scripts/build/sideFeatures.ts
     */
    action: string;
    /**
     * When it applies.
     * @source curated:scripts/build/sideFeatures.ts
     */
    when?: RefreshCondition;
    /**
     * Change in affection.
     * @source curated:scripts/build/sideFeatures.ts
     */
    affection: number;
    /**
     * Change in fullness.
     * @source curated:scripts/build/sideFeatures.ts
     */
    fullness: number;
    /**
     * Change in enjoyment.
     * @source curated:scripts/build/sideFeatures.ts
     */
    enjoyment: number;
    /**
     * The games with the action. Absent means both pairs.
     * @source curated:scripts/build/sideFeatures.ts
     */
    versionGroups?: VersionGroupId[];
}
/** A Décor item. It is not a bag item, so it has no `Item` record. */
export interface AmieDecorItem {
    /**
     * pkdex's own ID.
     * @source curated:scripts/build/amie.ts
     */
    id: string;
    /**
     * The item's name. Names the second source spells another way are listed in the build report.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    name: string;
    /**
     * The game's group.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    kind: 'wallpaper' | 'cushions-1' | 'cushions-2' | 'objects-1' | 'objects-2';
    /**
     * A type ID, `color`, `cloud`, `pattern` or `classy`. It decides the item's set.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    category: string;
    /**
     * The player starts with it.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    starter?: true;
}
/** How the Décor items of some categories are earned. */
export interface AmieDecorSet {
    /**
     * pkdex's letter for the set.
     * @source curated:scripts/build/amie.ts
     */
    set: 'a' | 'b' | 'c' | 'd' | 'e' | 'f';
    /**
     * The item categories in the set.
     * @source curated:scripts/build/amie.ts
     */
    categories: string[];
    /**
     * The minigame difficulty that gives an item when it is unlocked.
     * @source curated:scripts/build/amie.ts
     */
    unlock?: 'easy' | 'normal' | 'hard' | 'unlimited';
    /**
     * The difficulty and minigames whose 5 stars give an item.
     * @source curated:scripts/build/amie.ts
     */
    fiveStars?: {
        difficulty: 'easy' | 'normal' | 'hard' | 'unlimited';
        games: ('berry-picker' | 'head-it' | 'tile-puzzle')[];
    };
    /**
     * The affection points at which a Pokémon gives one.
     * @source curated:scripts/build/amie.ts
     */
    affection?: number[];
}
/** What one action does to the three stats, each from 0 to 255. 0 means the source states no change. */
export interface AmieAction {
    /**
     * The action.
     * @source curated:scripts/build/amie.ts
     */
    action: string;
    /**
     * Conditions that all hold together. `From` includes the number and `Below` does not.
     * @source curated:scripts/build/amie.ts
     */
    when?: {
        spot?: 'normal' | 'favored' | 'disfavored';
        enjoymentBelow?: number;
        enjoymentFrom?: number;
        steps?: number;
        games?: ('berry-picker' | 'head-it' | 'tile-puzzle')[];
        difficulties?: ('easy' | 'normal' | 'hard' | 'unlimited')[];
        oncePerLoad?: true;
        originalTrainer?: true;
    };
    /**
     * Who changes. Without it, the active Pokémon.
     * @source curated:scripts/build/amie.ts
     */
    appliesTo?: 'participants' | 'party';
    /**
     * Affection points.
     * @source curated:scripts/build/amie.ts
     */
    affection: number;
    /**
     * Fullness points.
     * @source curated:scripts/build/amie.ts
     */
    fullness: number;
    /**
     * Enjoyment points.
     * @source curated:scripts/build/amie.ts
     */
    enjoyment: number;
    /**
     * The games, where the row does not hold for both pairs.
     * @source curated:scripts/build/amie.ts
     */
    versionGroups?: VersionGroupId[];
}
/** What one star rating needs and gives. A timed puzzle's 0 stars needs nothing. */
export interface AmieRating {
    /**
     * From 0 to 5.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    stars: number;
    /**
     * Berries needed, in Berry Picker.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    minBerries?: number;
    /**
     * Points needed, in Head It.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    minPoints?: number;
    /**
     * The slowest time that earns it, in Tile Puzzle.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    maxSeconds?: number;
    /**
     * Puzzles needed, in unlimited Tile Puzzle.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    minPuzzles?: number;
    /**
     * Poké Puff IDs of `cooking/poke-puffs.json`. An ID listed twice means two puffs.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    rewards: string[];
}
/** One difficulty of a minigame. A field is there for the minigames it applies to. */
export interface AmieDifficulty {
    /**
     * The difficulty.
     * @source curated:scripts/build/amie.ts
     */
    difficulty: 'easy' | 'normal' | 'hard' | 'unlimited';
    /**
     * The game's title below 5 stars. No second source has the titles.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    title: string;
    /**
     * The game's title for 5 stars.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    fiveStarTitle: string;
    /**
     * The seven ratings.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    ratings: AmieRating[];
    /**
     * The time limit.
     * @source curated:scripts/build/amie.ts
     */
    seconds?: number;
    /**
     * Misses that end an unlimited game.
     * @source curated:scripts/build/amie.ts
     */
    misses?: number;
    /**
     * The Berries of Berry Picker.
     * @source curated:scripts/build/amie.ts
     */
    berries?: ItemId[];
    /**
     * How many kinds of Berry, where the source does not name them.
     * @source curated:scripts/build/amie.ts
     */
    berryCount?: number;
    /**
     * Berry Picker's steps: how many Pokémon want Berries and for how many Berries. A step without `berries` lasts until time runs out.
     * @source curated:scripts/build/amie.ts
     */
    rotation?: {
        pokemon: number;
        berries?: number;
        waitSeconds: number;
        minWaitSeconds?: number;
    }[];
    /**
     * Head It: hits in a row that start fever.
     * @source curated:scripts/build/amie.ts
     */
    feverHits?: number;
    /**
     * Head It: the points of the big ball.
     * @source curated:scripts/build/amie.ts
     */
    bigBall?: {
        perfect: number;
        late: number;
    };
    /**
     * Head It's phases, in order. Unlimited repeats them for times that vary.
     * @source curated:scripts/build/amie.ts
     */
    phases?: {
        color: string;
        pokemon: number;
        seconds?: number;
    }[];
    /**
     * Tile Puzzle's rows.
     * @source curated:scripts/build/amie.ts
     */
    rows?: number;
    /**
     * Tile Puzzle's columns.
     * @source curated:scripts/build/amie.ts
     */
    columns?: number;
    /**
     * Unlimited Tile Puzzle: the puzzle sizes, repeating.
     * @source curated:scripts/build/amie.ts
     */
    puzzleOrder?: ('easy' | 'normal' | 'hard' | 'unlimited')[];
    /**
     * The timer at the start.
     * @source curated:scripts/build/amie.ts
     */
    startSeconds?: number;
    /**
     * Time added for every second tile placed.
     * @source curated:scripts/build/amie.ts
     */
    secondsPerTwoTiles?: number;
    /**
     * Time added for a finished puzzle: it starts at `start` and falls to `min`.
     * @source curated:scripts/build/amie.ts
     */
    puzzleBonusSeconds?: {
        start: number;
        stepDown: number;
        min: number;
    };
    /**
     * Points for a tile placed.
     * @source curated:scripts/build/amie.ts
     */
    pointsPerTile?: number;
    /**
     * Points for a finished puzzle of each size, times how often that size was finished.
     * @source curated:scripts/build/amie.ts
     */
    puzzleBonusPoints?: {
        easy: number;
        normal: number;
        hard: number;
    };
    /**
     * The highest score shown.
     * @source curated:scripts/build/amie.ts
     */
    maxScore?: number;
}
/** A minigame. */
export interface AmieMinigame {
    /**
     * The minigame.
     * @source curated:scripts/build/amie.ts
     */
    id: 'berry-picker' | 'head-it' | 'tile-puzzle';
    /**
     * Easy, normal, hard and unlimited.
     * @source curated:scripts/build/amie.ts
     */
    difficulties: AmieDifficulty[];
    /**
     * Head It: the points of a hit.
     * @source curated:scripts/build/amie.ts
     */
    hitPoints?: {
        sweetSpot: number;
        imperfect: number;
    };
    /**
     * Head It: the multiplier in fever, from the hit after the one that starts it, not on combo bonuses.
     * @source curated:scripts/build/amie.ts
     */
    feverMultiplier?: number;
    /**
     * Head It: combo bonuses. Only the highest that applies counts.
     * @source curated:scripts/build/amie.ts
     */
    comboBonuses?: {
        everyHits: number;
        points: number;
    }[];
    /**
     * Head It: the bonus for the longest combo.
     * @source curated:scripts/build/amie.ts
     */
    longestComboPointsPerHit?: number;
    /**
     * Head It: the highest main score.
     * @source curated:scripts/build/amie.ts
     */
    maxMainScore?: number;
    /**
     * Head It: the highest longest-combo bonus.
     * @source curated:scripts/build/amie.ts
     */
    maxLongestComboBonus?: number;
}
/** Visiting groups of Pokémon. */
export interface AmieVisitors {
    /**
     * Pokémon in a group.
     * @source curated:scripts/build/amie.ts
     */
    groupSize: number;
    /**
     * How long a talk takes.
     * @source curated:scripts/build/amie.ts
     */
    talkSeconds: number;
    /**
     * Gifts that can wait.
     * @source curated:scripts/build/amie.ts
     */
    maxUnclaimedGifts: number;
    /**
     * What the placed Poké Puff does: how many groups it lasts for and the lowest Décor set and puff given.
     * @source curated:scripts/build/amie.ts
     */
    placedPuffs: {
        puffLevel: 'none' | 'basic' | 'frosted' | 'fancy' | 'deluxe' | 'supreme-seasonal' | 'supreme-special';
        groups?: number;
        minSet: 'a' | 'b' | 'c' | 'd' | 'e' | 'f';
        minPuffLevel: 'none' | 'basic' | 'frosted' | 'fancy' | 'deluxe' | 'supreme-seasonal' | 'supreme-special';
    }[];
    /**
     * A group of one evolution line.
     * @source curated:scripts/build/amie.ts
     */
    sameEvolutionLine: {
        gift: 'any';
        ignoresPlacedPuff: boolean;
    };
    /**
     * A group that shares a type and is not all of one line.
     * @source curated:scripts/build/amie.ts
     */
    sharedType: {
        gift: 'decor-of-type';
        tieBreak: 'first-type-of-first-listed';
    };
    /**
     * The talk icons, pkdex's own words, by the gift. `minHeartShare` is a percent.
     * @source curated:scripts/build/amie.ts
     */
    conversations: {
        icons: string[];
        sets?: ('a' | 'b' | 'c' | 'd' | 'e' | 'f')[];
        puffLevels?: ('none' | 'basic' | 'frosted' | 'fancy' | 'deluxe' | 'supreme-seasonal' | 'supreme-special')[];
        minHeartShare?: number;
    }[];
    /**
     * The set whose conversation both special rules show.
     * @source curated:scripts/build/amie.ts
     */
    specialRuleConversation: 'a' | 'b' | 'c' | 'd' | 'e' | 'f';
    /**
     * Puffs visitors leave after a special event.
     * @source curated:scripts/build/amie.ts
     */
    specialGifts: {
        puff: string;
        when: 'player-birthday' | 'hall-of-fame';
    }[];
}
/** What the Pokémon shows at certain points. */
export interface AmieCues {
    /**
     * An icon for the lower of fullness and enjoyment appears below this; fullness on a tie.
     * @source curated:scripts/build/amie.ts
     */
    needIconBelow: number;
    /**
     * Both stats from this show a music note.
     * @source curated:scripts/build/amie.ts
     */
    happyNoteFrom: number;
    /**
     * Affection points at which the Pokémon dances.
     * @source curated:scripts/build/amie.ts
     */
    danceAtAffection: number[];
    /**
     * Sparkles at this enjoyment.
     * @source curated:scripts/build/amie.ts
     */
    sparklesAtEnjoyment: number;
    /**
     * The Pokémon stops moving at this fullness.
     * @source curated:scripts/build/amie.ts
     */
    stopsAtFullness: number;
    /**
     * It refuses a puff at this fullness.
     * @source curated:scripts/build/amie.ts
     */
    refusesPuffAtFullness: number;
    /**
     * How fast it eats by fullness. Species that eat a puff in two bites do not slow down partway.
     * @source curated:scripts/build/amie.ts
     */
    biteSpeed: {
        fullnessFrom?: number;
        fullnessBelow?: number;
        speed: 'quick' | 'slows-partway' | 'slow';
    }[];
}
/** `side-features/pokemon-amie.json`. Petting and messages are in the shared files; puffs are in `cooking/poke-puffs.json`. */
export interface PokemonAmie {
    /**
     * The games with Pokémon-Amie.
     * @source curated:scripts/build/amie.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The 206 Décor items, in the source's order.
     * @source curated:scripts/history/bulbapediaAmie.ts
     */
    decor: AmieDecorItem[];
    /**
     * How each set is earned.
     * @source curated:scripts/build/amie.ts
     */
    decorSets: AmieDecorSet[];
    /**
     * Wallpaper does not count towards `maxPlaced`. Only the latest minigame item is received.
     * @source curated:scripts/build/amie.ts
     */
    decorRules: {
        maxPlaced: number;
        maxFromMinigamesPerVisit: number;
    };
    /**
     * The points by action. Whole Poké Puffs are in `cooking/poke-puffs.json`.
     * @source curated:scripts/build/amie.ts
     */
    actions: AmieAction[];
    /**
     * What a trade does to affection. Fullness and enjoyment do not change.
     * @source curated:scripts/build/amie.ts
     */
    trade: {
        affectionResetTo: number;
        restoredForOriginalTrainer: boolean;
    };
    /**
     * The three minigames.
     * @source curated:scripts/build/amie.ts
     */
    minigames: AmieMinigame[];
    /**
     * Partners must not be fainted or have a status condition.
     * @source curated:scripts/build/amie.ts
     */
    minigameRules: {
        participants: number;
        starsToUnlockNext: number;
        partners: {
            pick: 'lowest-enjoyment';
            tie: 'party-order';
            tieExcept: ('berry-picker' | 'head-it' | 'tile-puzzle')[];
        };
    };
    /**
     * Making Faces.
     * @source curated:scripts/build/amie.ts
     */
    makingFaces: {
        requestsToWin: number;
        gesturesToStart: number;
    };
    /**
     * Visitors and their gifts.
     * @source curated:scripts/build/amie.ts
     */
    visitors: AmieVisitors;
    /**
     * What the Pokémon shows.
     * @source curated:scripts/build/amie.ts
     */
    cues: AmieCues;
}
/** `side-features/pokemon-refresh.json`. Bean values are in `cooking/poke-beans.json`. */
export interface PokemonRefresh {
    /**
     * The games with Pokémon Refresh.
     * @source curated:scripts/build/sideFeatures.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The points by action.
     * @source curated:scripts/build/sideFeatures.ts
     */
    actions: RefreshAction[];
    /**
     * The five care tools.
     * @source curated:scripts/build/sideFeatures.ts
     */
    careTools: string[];
}
/** A special effect on a Pokémon's body. */
export interface PettingEffect {
    /**
     * The effect.
     * @source curated:scripts/build/sideFeatures.ts
     */
    id: string;
    /**
     * Whether it stops the player petting.
     * @source curated:scripts/build/sideFeatures.ts
     */
    stopsPetting: boolean;
}
/** The effect one forme has. A forme with two effects has two rows. */
export interface PettingForme {
    /**
     * The forme.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    forme: FormeId;
    /**
     * An `id` of `effects`. Sexes that share a forme can give two equal rows, as Pyroar's do.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    effect: string;
    /**
     * On the whole body. Otherwise on a part, and which part is not recorded.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    wholeBody?: true;
}
/** A forme the player can high five. */
export interface HighFive {
    /**
     * The forme.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    forme: FormeId;
    /**
     * The games. Absent means no source states them.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    versionGroups?: VersionGroupId[];
}
/** `side-features/petting.json`, shared by Pokémon-Amie and Pokémon Refresh. A row without `versionGroups` states no games: check that the forme is in the game. */
export interface Petting {
    /**
     * The games with petting.
     * @source curated:scripts/build/sideFeatures.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The effects.
     * @source curated:scripts/build/sideFeatures.ts
     */
    effects: PettingEffect[];
    /**
     * Which formes have them.
     * @source curated:scripts/build/sideFeatures.ts
     */
    formes: PettingForme[];
    /**
     * Formes that can high five.
     * @source curated:scripts/build/sideFeatures.ts
     */
    highFives: HighFive[];
    /**
     * The affection level needed and the seconds, which are approximate, to hold.
     * @source curated:scripts/build/sideFeatures.ts
     */
    highFiveRules: {
        minAffection: number;
        holdSeconds: number;
    };
    /**
     * At 0 affection every spot counts as a normal one.
     * @source curated:scripts/build/sideFeatures.ts
     */
    spotAtZeroAffection: 'normal';
}
/** A battle line that high affection brings. */
export interface AffectionMessage {
    /**
     * When it is said.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    event: string;
    /**
     * Lowest affection level. Absent in games without affection.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    minLevel?: number;
    /**
     * Highest affection level.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    maxLevel?: number;
    /**
     * Friendship needed in games without affection.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    minFriendship?: number;
    /**
     * Opponents against whom the line always appears.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    against?: string[];
    /**
     * The game's line. `{pokemon}` and `{trainer}` are placeholders.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    text: string;
    /**
     * The games. Absent means no source ties the line to one.
     * @source curated:scripts/history/bulbapediaPelago.ts
     */
    versionGroups?: VersionGroupId[];
}
/** `side-features/affection-messages.json`. A line ships only where a second source has the same words. */
export interface AffectionMessages {
    /**
     * The games.
     * @source curated:scripts/build/sideFeatures.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The lines.
     * @source curated:scripts/build/sideFeatures.ts
     */
    messages: AffectionMessage[];
    /**
     * The animation at the start of a battle, by affection level.
     * @source curated:scripts/build/sideFeatures.ts
     */
    animations: {
        minLevel: number;
        maxLevel: number;
        animation: string;
    }[];
    /**
     * Percent of battles in which another starting line replaces the waiting line.
     * @source curated:scripts/build/sideFeatures.ts
     */
    battleStartChance: number;
}
/** The files of `side-features/`. */
export interface SideFeatures {
    /**
     * `side-features/pokemon-amie.json`.
     * @source curated:scripts/build/amie.ts
     */
    'pokemon-amie'?: PokemonAmie;
    /**
     * `side-features/poke-pelago.json`.
     * @source curated:scripts/build/sideFeatures.ts
     */
    'poke-pelago'?: PokePelago;
    /**
     * `side-features/pokemon-refresh.json`.
     * @source curated:scripts/build/sideFeatures.ts
     */
    'pokemon-refresh'?: PokemonRefresh;
    /**
     * `side-features/petting.json`.
     * @source curated:scripts/build/sideFeatures.ts
     */
    petting?: Petting;
    /**
     * `side-features/affection-messages.json`.
     * @source curated:scripts/build/sideFeatures.ts
     */
    'affection-messages'?: AffectionMessages;
}
/** A battle benefit of affection. The row with the highest `minPoints` of an effect applies. */
export interface AffectionBenefit {
    /**
     * `experience`, `endure` (rolled for each hit), `cure-status` (at the end of the turn), `evade` (not against moves that cannot miss) or `critical-hit`.
     * @source curated:scripts/build/battleRules.ts
     */
    effect: string;
    /**
     * Affection needed.
     * @source curated:scripts/build/battleRules.ts
     */
    minPoints: number;
    /**
     * Experience multiplier, or a fraction.
     * @source curated:scripts/build/battleRules.ts
     */
    multiplier?: number | [number, number];
    /**
     * Percent chance.
     * @source curated:scripts/build/battleRules.ts
     */
    chance?: number;
    /**
     * Points taken from the opposing move's accuracy.
     * @source curated:scripts/build/battleRules.ts
     */
    accuracyReduction?: number;
    /**
     * Multiplier of the critical hit chance.
     * @source curated:scripts/build/battleRules.ts
     */
    chanceMultiplier?: number;
}
/** Affection levels and benefits in some games. */
export interface AffectionRule {
    /**
     * The games.
     * @source curated:scripts/build/battleRules.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The affection points of each level.
     * @source curated:scripts/build/battleRules.ts
     */
    levels: {
        level: number;
        minPoints: number;
    }[];
    /**
     * The benefits.
     * @source curated:scripts/build/battleRules.ts
     */
    benefits: AffectionBenefit[];
    /**
     * Cases with no affection benefit at all.
     * @source curated:scripts/build/battleRules.ts
     */
    disabledIn: string[];
}
/** `battle-rules.json`. */
export interface BattleRules {
    /**
     * Affection levels and battle benefits.
     * @source curated:scripts/build/battleRules.ts
     */
    affection: AffectionRule[];
    /**
     * Damage formula constants.
     * @source curated:scripts/build/battleRules.ts
     */
    damage: BattleFactor[];
    /**
     * Damage multipliers: same-type bonus, critical damage, weather, terrain, screens, items and abilities.
     * @source curated:scripts/build/battleRules.ts
     */
    multipliers: BattleFactor[];
    /**
     * Stat, accuracy and evasion stage multipliers, stages -6 to 6.
     * @source curated:scripts/build/battleRules.ts
     */
    stages: BattleFactor[];
    /**
     * Critical hit chances.
     * @source curated:scripts/build/battleRules.ts
     */
    criticalHits: BattleFactor[];
    /**
     * Catch formula constants.
     * @source curated:scripts/build/battleRules.ts
     */
    catch: BattleFactor[];
    /**
     * Poké Ball multipliers.
     * @source curated:scripts/build/battleRules.ts
     */
    balls: BallRule[];
    /**
     * Experience constants.
     * @source curated:scripts/build/battleRules.ts
     */
    experience: BattleFactor[];
    /**
     * Friendship changes.
     * @source curated:scripts/build/battleRules.ts
     */
    friendship: FriendshipRule[];
    /**
     * Cooldown constants.
     * @source curated:scripts/build/battleRules.ts
     */
    cooldown: CooldownRule[];
    /**
     * Plus Move bonuses.
     * @source curated:scripts/build/battleRules.ts
     */
    plusMove: BattleFactor[];
    /**
     * Abilities known to act although stored.
     * @source curated:scripts/build/battleRules.ts
     */
    activeAbilities: ActiveAbility[];
    /**
     * Frames a second.
     * @source curated:scripts/build/battleRules.ts
     */
    frameRate: BattleFactor[];
    /**
     * Hyper Mode constants.
     * @source curated:scripts/build/battleRules.ts
     */
    hyperMode: BattleFactor[];
}
/** A Meal Power a dish gives. */
export interface EateryMealPower {
    /**
     * The `id` of the power in `cooking/sandwiches.json`.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    power: string;
    /**
     * The type the power holds for, or `all`.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    type?: TypeId;
    /**
     * Level 1 to 3, or a marker when no source gives it.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    level: number | Missing;
}
/** A dish of a Paldea, Kitakami or Blueberry Academy eatery. */
export interface EateryDish {
    /**
     * pkdex's ID.
     * @source curated:scripts/build/eateries.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    name: string;
    /**
     * The price in the eatery's currency.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    price: number;
    /**
     * The powers it gives.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    mealPowers: EateryMealPower[];
    /**
     * The game's description. Left out when a second source does not have the same words.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    text?: string;
    /**
     * The branches that sell it. Without it, every branch does.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    locations?: LocationId[];
}
/** A chain or stall. */
export interface Eatery {
    /**
     * pkdex's ID.
     * @source curated:scripts/build/eateries.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    name: string;
    /**
     * The version groups that have it.
     * @source curated:scripts/build/eateries.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * What the prices are in.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    currency: 'pokedollar' | 'blueberry-point';
    /**
     * Where it is, and how many branches each place has.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    branches: {
        location: LocationId;
        count: number;
    }[];
    /**
     * Its menu.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    dishes: EateryDish[];
}
/** `eateries/paldea-meals.json`. */
export interface PaldeaMeals {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateries.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The eateries.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    eateries: Eatery[];
}
/** A row of a café menu. */
export interface CafeDrink {
    /**
     * The game's name.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    name: string;
    /**
     * The price in Pokédollars at this café.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    price: number;
    /**
     * What has to be done before it is sold.
     * @source curated:scripts/build/eateries.ts
     */
    condition?: {
        sideMission: number;
    };
}
/** A café of Legends: Z-A. */
export interface LumioseCafe {
    /**
     * pkdex's ID.
     * @source curated:scripts/build/eateries.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    name: string;
    /**
     * The city.
     * @source curated:scripts/build/eateries.ts
     */
    location: LocationId;
    /**
     * Its menus.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    menus: {
        coffee?: CafeDrink[];
        tea?: CafeDrink[];
        other?: CafeDrink[];
    };
}
/** `eateries/lumiose-cafes.json`. */
export interface LumioseCafes {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateries.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * What any drink does.
     * @source curated:scripts/build/eateries.ts
     */
    effect: {
        healsParty: boolean;
        raisesFriendshipOf: 'lead';
        friendship: number | Missing;
    };
    /**
     * The cafés.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    cafes: LumioseCafe[];
}
/** A restaurant of X and Y. */
export interface XyMealRules {
    /**
     * The price in Pokédollars.
     * @source curated:scripts/build/eateries.ts
     */
    price: number;
    /**
     * The battle formats on offer, with the turns each course should take, in course order.
     * @source curated:scripts/build/eateries.ts
     */
    meals: {
        format: 'double' | 'triple' | 'rotation';
        turns: number[];
    }[];
    /**
     * What a perfect meal gives.
     * @source curated:scripts/build/eateries.ts
     */
    perfectReward: {
        item: ItemId;
        count: number;
    };
    /**
     * The style from which the discount is offered.
     * @source curated:scripts/build/eateries.ts
     */
    discountStyle: number;
    /**
     * What opens the restaurant. Left out when it is open from the start.
     * @source curated:scripts/build/eateries.ts
     */
    access?: {
        champion: boolean;
        style?: number;
    };
}
/** A restaurant of Legends: Z-A. */
export interface ZaMealRules {
    /**
     * The price in Pokédollars.
     * @source curated:scripts/build/eateries.ts
     */
    price: number;
    /**
     * How many courses, each a battle.
     * @source curated:scripts/build/eateries.ts
     */
    courses: number;
    /**
     * What winning gives.
     * @source curated:scripts/build/eateries.ts
     */
    rewards: {
        item: ItemId;
        count: number;
    }[];
    /**
     * The side mission that opens it.
     * @source curated:scripts/build/eateries.ts
     */
    condition: {
        sideMission: number;
    };
    /**
     * How many opponents battle at once.
     * @source curated:scripts/build/eateries.ts
     */
    opponentsAtOnce?: number;
    /**
     * Whether it counts for Mable's Research.
     * @source curated:scripts/build/eateries.ts
     */
    countsForMablesResearch?: boolean;
}
/** A restaurant of Lumiose City. */
export interface LumioseRestaurant {
    /**
     * pkdex's ID.
     * @source curated:scripts/build/eateries.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/build/eateries.ts
     */
    name: string;
    /**
     * The city.
     * @source curated:scripts/build/eateries.ts
     */
    location: LocationId;
    /**
     * Its rules in X and Y.
     * @source curated:scripts/build/eateries.ts
     */
    xy: XyMealRules;
    /**
     * Its rules in Legends: Z-A.
     * @source curated:scripts/build/eateries.ts
     */
    legendsZa: ZaMealRules;
}
/** `eateries/lumiose-restaurants.json`. */
export interface LumioseRestaurants {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateries.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The restaurants.
     * @source curated:scripts/build/eateries.ts
     */
    restaurants: LumioseRestaurant[];
    /**
     * The rules every restaurant of X and Y shares.
     * @source curated:scripts/build/eateries.ts
     */
    xyRules: {
        rewardLostPerFaint: number;
        rewardLostPerTurnOff: number;
        discountPercent: number;
        tip: number;
        healsBetweenCourses: boolean;
    };
    /**
     * The rules every restaurant of Legends: Z-A shares.
     * @source curated:scripts/build/eateries.ts
     */
    legendsZaRules: {
        healsBetweenCourses: boolean;
    };
}
/** A drink of the Juice Shoppe. */
export interface Juice {
    /**
     * pkdex's ID.
     * @source curated:scripts/build/eateries.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/build/eateries.ts
     */
    name: string;
    /**
     * What it does.
     * @source curated:scripts/build/eateries.ts
     */
    effect: 'friendship' | 'effort-values' | 'level' | 'reset-effort-values';
    /**
     * The stat of an effort value juice.
     * @source curated:scripts/build/eateries.ts
     */
    stat?: 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
    /**
     * Pokédollars for each point of friendship, effort value or level. Left out when it cannot be bought.
     * @source curated:scripts/build/eateries.ts
     */
    unitPrice?: number;
    /**
     * The strength of a ready-made one, and the style it needs.
     * @source curated:scripts/build/eateries.ts
     */
    premade?: {
        min: number;
        max: number;
        style: number;
    };
    /**
     * The Berries that make it. A `pair` goes before the color rules.
     * @source curated:scripts/build/eateries.ts
     */
    mix: {
        kind: 'two-colors';
    } | {
        kind: 'one-color';
        color: string;
    } | {
        kind: 'pair';
        items: ItemId[];
        levels?: number;
    };
}
/** `eateries/juice-shoppe.json`. */
export interface JuiceShoppe {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateries.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The drinks.
     * @source curated:scripts/build/eateries.ts
     */
    juices: Juice[];
    /**
     * The Berries that can be mixed, with their color and group.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    berries: {
        item: ItemId;
        color: string;
        group: number;
    }[];
    /**
     * Friendship of a Colorful Shake, or effort values of a juice, by the groups of the two Berries.
     * @source curated:scripts/build/eateries.ts
     */
    strengths: {
        twoColors: {
            groups: number[];
            amount: number;
        }[];
        sameBerry: {
            group: number;
            amount: number;
        }[];
        differentBerries: {
            groups: number[];
            amount: number;
        }[];
    };
    /**
     * The limits of the shop. `choices` gives how many ready-made drinks are on sale from each style.
     * @source curated:scripts/build/eateries.ts
     */
    rules: {
        friendshipFromEffortJuice: number;
        premadePerDay: number;
        mixesPerDay: number;
        choices: {
            style: number;
            count: number;
        }[];
        sodaEvolves: boolean;
        sodaTeachesMoves: boolean;
    };
}
/** A flavored malasada of Alola. */
export interface Malasada {
    /**
     * pkdex's ID.
     * @source curated:scripts/build/eateries.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/build/eateries.ts
     */
    name: string;
    /**
     * Its flavor. Mythic Malasada has none.
     * @source curated:scripts/build/eateries.ts
     */
    flavor?: 'spicy' | 'dry' | 'sweet' | 'bitter' | 'sour';
    /**
     * The price in Pokédollars.
     * @source curated:scripts/build/eateries.ts
     */
    price: number;
    /**
     * The towns whose shop sells it.
     * @source curated:scripts/build/eateries.ts
     */
    locations: LocationId[];
    /**
     * When it is on sale. The days off sale run from the end of the sale week.
     * @source curated:scripts/build/eateries.ts
     */
    schedule?: {
        daysOnSale: number;
        daysOffSale: number;
        startsAt: 'off-sale';
    };
}
/** `eateries/alola-food.json`. */
export interface AlolaFood {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateries.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The flavored malasadas.
     * @source curated:scripts/build/eateries.ts
     */
    malasadas: Malasada[];
    /**
     * The highest fullness level at which a Pokémon can still eat one.
     * @source curated:scripts/build/eateries.ts
     */
    maxFullnessLevel: number;
    /**
     * The drinks of the Pokémon Center Café. They have no effect.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    drinks: {
        id: string;
        name: string;
    }[];
    /**
     * The price of a drink in Pokédollars.
     * @source curated:scripts/build/eateries.ts
     */
    drinkPrice: number;
    /**
     * The drinks each café sells.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    cafes: {
        location: LocationId;
        drinks: string[];
    }[];
    /**
     * What the first drink of each day of the week gives.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    dailyBonus: {
        versionGroups: VersionGroupId[] | Missing;
        days: {
            day: string;
            item: ItemId;
        }[];
    };
    /**
     * What feeding that many Poké Beans in total gives.
     * @source curated:scripts/history/bulbapediaEateries.ts
     */
    beanRewards: {
        versionGroups: VersionGroupId[] | Missing;
        rewards: {
            beansFed: number;
            item: ItemId;
        }[];
    };
}
/** One item a Battle Café may give for a win. */
export interface BattleCafeReward {
    /**
     * The item.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    item: ItemId;
    /**
     * The towns whose café gives it. Without this, all three do.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    locations?: LocationId[];
}
/** `eateries/battle-cafe.json`. */
export interface BattleCafe {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateryRewards.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The towns with a café.
     * @source curated:scripts/build/eateryRewards.ts
     */
    locations: LocationId[];
    /**
     * Wins a day that give an item, at each café on its own.
     * @source curated:scripts/build/eateryRewards.ts
     */
    winsPerDay: number;
    /**
     * Whether a lost battle can be fought again the same day.
     * @source curated:scripts/build/eateryRewards.ts
     */
    retryAfterLoss: boolean;
    /**
     * A win gives one of these.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    rewards: BattleCafeReward[];
    /**
     * The odds of each item, which no source gives.
     * @source curated:scripts/build/eateryRewards.ts
     */
    odds: Missing;
}
/** A cover color of a Battle Buffet dish. */
export interface BuffetCover {
    /**
     * The color.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    id: string;
    /**
     * What one serving adds to the score.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    multiplier: number;
    /**
     * An untaken dish loses `servings` servings every `everyTurns` battle turns.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    depletion: {
        servings: number;
        everyTurns: number;
    };
}
/** A Battle Buffet dish. */
export interface BuffetDish {
    /**
     * pkdex’s ID.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    id: string;
    /**
     * The game’s name, or a marker with Bulbapedia’s spelling where no second source has it.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    name: string | Missing;
    /**
     * The `id` of its cover.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    cover: string;
}
/** How much of a dish is left. */
export interface BuffetServings {
    /**
     * Servings left.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    count: number;
    /**
     * The line the game shows, where a second source has it.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    text?: string;
}
/** How the buffet line works. */
export interface BuffetLine {
    /**
     * Dishes set out at the start.
     * @source curated:scripts/build/eateryRewards.ts
     */
    startingDishes: number;
    /**
     * Servings of a starting dish.
     * @source curated:scripts/build/eateryRewards.ts
     */
    startingServings: {
        min: number;
        max: number;
        odds: Missing;
    };
    /**
     * Servings of a later dish.
     * @source curated:scripts/build/eateryRewards.ts
     */
    newDishServings: number;
    /**
     * A taken dish’s place is filled after the player takes their next dish.
     * @source curated:scripts/build/eateryRewards.ts
     */
    takenPlaceRefills: 'after-next-dish-taken';
    /**
     * A dish that runs out is replaced at once.
     * @source curated:scripts/build/eateryRewards.ts
     */
    emptyDishRefills: 'at-once';
    /**
     * A dish is worked out in full, its replacements included, before the next one to its right.
     * @source curated:scripts/build/eateryRewards.ts
     */
    depletionOrder: 'left-to-right';
    /**
     * When the order of new dishes is set.
     * @source curated:scripts/build/eateryRewards.ts
     */
    queueFixedAt: 'payment';
    /**
     * A man says when the next dish has this cover.
     * @source curated:scripts/build/eateryRewards.ts
     */
    hintWhenNextCoverIs: string;
    /**
     * The odds of each dish appearing.
     * @source curated:scripts/build/eateryRewards.ts
     */
    dishOdds: Missing;
    /**
     * A Trainer of `dex.trainers` watches each dish.
     * @source curated:scripts/build/eateryRewards.ts
     */
    trainerPerDish: {
        pick: 'random';
        when: 'dish-appears';
        odds: Missing;
    };
}
/** The item the waitress gives for a score. */
export interface BuffetReward {
    /**
     * The score is the sum of servings times the cover’s `multiplier`. This tier starts here.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    minScore: number;
    /**
     * The item.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    item: ItemId;
    /**
     * The waitress’s line, where a second source has it.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    text?: string;
    /**
     * The line while the buffet queen is present, where a second source has it.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    queenText?: string;
}
/** The buffet queen’s challenge. */
export interface BuffetQueen {
    /**
     * When she appears.
     * @source curated:scripts/build/eateryRewards.ts
     */
    condition: {
        champion: boolean;
        mealsEaten: number;
    };
    /**
     * The meal’s price while she is there.
     * @source curated:scripts/build/eateryRewards.ts
     */
    fee: number;
    /**
     * Whether the meal gives an item.
     * @source curated:scripts/build/eateryRewards.ts
     */
    givesItem: boolean;
    /**
     * The score that beats her.
     * @source curated:scripts/build/eateryRewards.ts
     */
    winScore: number;
    /**
     * Whether she stops coming once beaten.
     * @source curated:scripts/build/eateryRewards.ts
     */
    leavesWhenBeaten: boolean;
}
/** `eateries/battle-buffet.json`. */
export interface BattleBuffet {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateryRewards.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * Where the buffet is.
     * @source curated:scripts/build/eateryRewards.ts
     */
    location: LocationId;
    /**
     * The price of a meal in Pokédollars.
     * @source curated:scripts/build/eateryRewards.ts
     */
    fee: number;
    /**
     * Battle turns a meal allows in total.
     * @source curated:scripts/build/eateryRewards.ts
     */
    turns: number;
    /**
     * Meals a day by version group. `null` means no limit.
     * @source curated:scripts/build/eateryRewards.ts
     */
    mealsPerDay: {
        versionGroups: VersionGroupId[];
        count: number | null;
    }[];
    /**
     * Items a day.
     * @source curated:scripts/build/eateryRewards.ts
     */
    itemsPerDay: number;
    /**
     * The covers.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    covers: BuffetCover[];
    /**
     * The dishes.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    dishes: BuffetDish[];
    /**
     * The servings lines.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    servings: BuffetServings[];
    /**
     * The buffet line.
     * @source curated:scripts/build/eateryRewards.ts
     */
    line: BuffetLine;
    /**
     * The score tiers, highest first.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    rewards: BuffetReward[];
    /**
     * The buffet queen.
     * @source curated:scripts/build/eateryRewards.ts
     */
    queen: BuffetQueen;
}
/** A prize of a food court meal that is always the same item. */
export interface FoodCourtItemPrize {
    /**
     * The item.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    item: ItemId;
    /**
     * How many.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    count: number;
    /**
     * The games that give it, where not both.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    games?: GameId[];
}
/** A prize of a food court meal picked at random. */
export interface FoodCourtRandomPrize {
    /**
     * The items it is picked from.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    oneOf: ItemId[];
    /**
     * How many.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    count: number;
    /**
     * The odds of each of `oneOf`.
     * @source curated:scripts/build/eateryRewards.ts
     */
    odds: Missing;
}
/** A meal of the Mauville Food Court. */
export interface FoodCourtMeal {
    /**
     * pkdex’s ID.
     * @source curated:scripts/build/eateryRewards.ts
     */
    id: string;
    /**
     * The game’s name.
     * @source curated:scripts/build/eateryRewards.ts
     */
    name: string | Missing;
    /**
     * The price in Pokédollars.
     * @source curated:scripts/build/eateryRewards.ts
     */
    price: number;
    /**
     * The turns to aim for.
     * @source curated:scripts/build/eateryRewards.ts
     */
    turns: number;
    /**
     * The Trainers to beat.
     * @source curated:scripts/build/eateryRewards.ts
     */
    trainers: number;
    /**
     * The battle type.
     * @source curated:scripts/build/eateryRewards.ts
     */
    battleType: 'single' | 'double' | 'triple';
    /**
     * What unlocks the meal: a badge, or a completed story episode.
     * @source curated:scripts/build/eateryRewards.ts
     */
    condition?: {
        badge?: string;
        story?: string;
    };
    /**
     * `exactTurns` for finishing in exactly `turns` turns. `allTrainersBeaten` as well when every Trainer is also beaten, one turn each.
     * @source curated:scripts/history/bulbapediaEateryRewards.ts
     */
    rewards: {
        exactTurns: (FoodCourtItemPrize | FoodCourtRandomPrize)[];
        allTrainersBeaten: (FoodCourtItemPrize | FoodCourtRandomPrize)[];
    };
}
/** `eateries/mauville-food-court.json`. */
export interface MauvilleFoodCourt {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/eateryRewards.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The city, as the court has no location ID.
     * @source curated:scripts/build/eateryRewards.ts
     */
    location: LocationId;
    /**
     * Times a day each meal can be ordered.
     * @source curated:scripts/build/eateryRewards.ts
     */
    timesPerDay: number;
    /**
     * Whether the party is healed after each battle.
     * @source curated:scripts/build/eateryRewards.ts
     */
    healsAfterBattle: boolean;
    /**
     * The meals.
     * @source curated:scripts/build/eateryRewards.ts
     */
    meals: FoodCourtMeal[];
}
/** The files of `eateries/`. */
export interface Eateries {
    /**
     * `eateries/paldea-meals.json`.
     * @source curated:scripts/build/eateries.ts
     */
    'paldea-meals'?: PaldeaMeals;
    /**
     * `eateries/lumiose-cafes.json`.
     * @source curated:scripts/build/eateries.ts
     */
    'lumiose-cafes'?: LumioseCafes;
    /**
     * `eateries/lumiose-restaurants.json`.
     * @source curated:scripts/build/eateries.ts
     */
    'lumiose-restaurants'?: LumioseRestaurants;
    /**
     * `eateries/juice-shoppe.json`.
     * @source curated:scripts/build/eateries.ts
     */
    'juice-shoppe'?: JuiceShoppe;
    /**
     * `eateries/alola-food.json`.
     * @source curated:scripts/build/eateries.ts
     */
    'alola-food'?: AlolaFood;
    /**
     * `eateries/battle-cafe.json`.
     * @source curated:scripts/build/eateryRewards.ts
     */
    'battle-cafe'?: BattleCafe;
    /**
     * `eateries/battle-buffet.json`.
     * @source curated:scripts/build/eateryRewards.ts
     */
    'battle-buffet'?: BattleBuffet;
    /**
     * `eateries/mauville-food-court.json`.
     * @source curated:scripts/build/eateryRewards.ts
     */
    'mauville-food-court'?: MauvilleFoodCourt;
}
/** A flavor of food. `salty` is a flavor of Scarlet and Violet's sandwiches only, and `spicy` is what their pages call Hot. */
export type CookingFlavor = 'spicy' | 'dry' | 'sweet' | 'bitter' | 'sour' | 'fresh' | 'salty';
/** A Meal Power a sandwich gives. */
export interface MealPower {
    /**
     * The `id` of the power in `powers`.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    power: string;
    /**
     * The type the power holds for.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    type?: TypeId;
    /**
     * Level 1 to 3.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    level: number;
}
/** A sandwich of the recipe list. */
export interface SandwichRecipe {
    /**
     * Its number in the list.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    number: number;
    /**
     * The game's name.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    name: string;
    /**
     * The ingredients, one entry for each.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    ingredients: ItemId[];
    /**
     * The powers it gives.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    mealPowers: MealPower[];
    /**
     * The game's description. Left out when a second source does not have the same words.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    text?: string;
}
/** What one ingredient adds to a sandwich. */
export interface SandwichIngredient {
    /**
     * The ingredient.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    item: ItemId;
    /**
     * Flavor values. Negative values are kept.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    flavors: Partial<Record<CookingFlavor, number>>;
    /**
     * Meal Power values by power ID.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    powers: Record<string, number>;
    /**
     * Type values.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    types: Partial<Record<TypeId, number>>;
}
/** The rules that turn ingredient values into Meal Powers. */
export interface SandwichRules {
    /**
     * The points the flavor pair adds to its power.
     * @source curated:scripts/build/cooking.ts
     */
    flavorBonus: number;
    /**
     * Which power each pair of highest flavors raises.
     * @source curated:scripts/build/cooking.ts
     */
    flavorBonuses: {
        highest: CookingFlavor;
        second: CookingFlavor;
        power: string;
    }[];
    /**
     * Which of two equal flavors counts as higher, highest first.
     * @source curated:scripts/build/cooking.ts
     */
    flavorTieOrder: CookingFlavor[];
    /**
     * Which of two equal types counts as higher, highest first.
     * @source curated:scripts/build/cooking.ts
     */
    typeTieOrder: TypeId[];
    /**
     * For the first, second and third power, the rank of the type it takes (1 is the highest).
     * @source curated:scripts/build/cooking.ts
     */
    typeSlots: number[];
    /**
     * What each level needs.
     * @source curated:scripts/build/cooking.ts
     */
    levels: {
        level: number;
        minPowerValue: number;
        minTypeValue: number;
        minHerbaMystica: number;
    }[];
    /**
     * How many Herba Mystica unlock Sparkling Power and make all three powers use the highest type.
     * @source curated:scripts/build/cooking.ts
     */
    herbaMystica: {
        sparklingPower: number;
        singleType: number;
    };
    /**
     * How long Meal Powers last.
     * @source curated:scripts/build/cooking.ts
     */
    durationMinutes: number;
    /**
     * Ingredients and seasonings together, at most.
     * @source curated:scripts/build/cooking.ts
     */
    maxIngredients: number;
}
/** What a power does at one level, as named numbers. */
export interface FoodEffect {
    /**
     * The level.
     * @source curated:scripts/build/cooking.ts
     */
    level: number;
    /**
     * Named numbers, such as `multiplier`.
     * @source curated:scripts/build/cooking.ts
     */
    values: Record<string, number>;
}
/** A Meal Power and its levels. */
export interface MealPowerEffects {
    /**
     * pkdex ID of the power.
     * @source curated:scripts/build/cooking.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/build/cooking.ts
     */
    name: string;
    /**
     * Its effect by level.
     * @source curated:scripts/build/cooking.ts
     */
    effects: FoodEffect[];
}
/** `cooking/sandwiches.json`. */
export interface SandwichCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/cooking.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The 151 recipes.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    recipes: SandwichRecipe[];
    /**
     * The ingredients.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    ingredients: SandwichIngredient[];
    /**
     * Meal Power rules.
     * @source curated:scripts/build/cooking.ts
     */
    rules: SandwichRules;
    /**
     * Effect numbers of each power.
     * @source curated:scripts/build/cooking.ts
     */
    powers: MealPowerEffects[];
}
/** A kind of curry of the Curry Dex. */
export interface CurryDish {
    /**
     * Its Curry Dex number.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    number: number;
    /**
     * The game's name.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    name: string;
    /**
     * The key ingredient that makes it.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    keyIngredient?: ItemId;
    /**
     * The taste its name gives.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    taste?: CookingFlavor;
    /**
     * The game's description. Left out when a second source does not have the same words.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    text?: string;
}
/** A taste rating and what its curry does. */
export interface CurryRating {
    /**
     * pkdex ID, the class name.
     * @source curated:scripts/build/cooking.ts
     */
    id: string;
    /**
     * The game's name.
     * @source curated:scripts/build/cooking.ts
     */
    name: string;
    /**
     * Share of HP restored.
     * @source curated:scripts/build/cooking.ts
     */
    hpShare: number;
    /**
     * Restores all PP.
     * @source curated:scripts/build/cooking.ts
     */
    restoresPp?: boolean;
    /**
     * Heals status conditions.
     * @source curated:scripts/build/cooking.ts
     */
    curesStatus?: boolean;
    /**
     * Sociability points added.
     * @source curated:scripts/build/cooking.ts
     */
    sociability: number;
    /**
     * Chance that a wild Pokémon appears to join.
     * @source curated:scripts/build/cooking.ts
     */
    spawnPercent: number;
    /**
     * Order of the experience given, 1 the least.
     * @source curated:scripts/build/cooking.ts
     */
    experienceRank: number;
    /**
     * Serebii's base experience. Its change with level is not known, and no number is given for the lowest and highest rating.
     * @source curated:scripts/build/cooking.ts
     */
    baseExperience?: number;
}
/** `cooking/curries.json`. */
export interface CurryCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/cooking.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The 151 curries.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    curries: CurryDish[];
    /**
     * Rarity of each key ingredient and Berry.
     * @source curated:scripts/build/cooking.ts
     */
    ingredients: {
        item: ItemId;
        rarity: number;
    }[];
    /**
     * Experience is the multiplier times the key ingredient rarity plus the total Berry rarity, up to `max`, before level and taste rating.
     * @source curated:scripts/build/cooking.ts
     */
    experience: {
        ingredientRarityMultiplier: number;
        max: number;
    };
    /**
     * Friendship is the total Berry rarity divided by this, rounded up.
     * @source curated:scripts/build/cooking.ts
     */
    friendship: {
        berryRarityDivisor: number;
    };
    /**
     * The five taste ratings.
     * @source curated:scripts/build/cooking.ts
     */
    ratings: CurryRating[];
    /**
     * The formes that get a small or large portion.
     * @source curated:scripts/build/cooking.ts
     */
    portions: {
        small: FormeId[];
        large: FormeId[];
    };
    /**
     * Items the player's own Pokémon may give after cooking, and the chance by friendship. A row without `locations` holds in most places.
     * @source curated:scripts/build/cooking.ts
     */
    gifts: {
        items: {
            item: ItemId;
            weight: number;
            locations?: string[];
        }[];
        friendshipChances: {
            minFriendship: number;
            percent: number;
        }[];
    };
}
/** A Flavor Power at one level. */
export interface DonutPower {
    /**
     * The name of the power.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    power: string;
    /**
     * The level. A special donut's power has level 1.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    level: number;
    /**
     * The type or item group it holds for.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    type?: string;
    /**
     * The flavor that gives it.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    flavor?: CookingFlavor;
    /**
     * The game's description. Left out when a second source does not have the same words.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    text?: string;
    /**
     * The word it adds to the donut's name.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    adjective?: string;
}
/** How much a donut can spend on powers. */
export interface DonutPowerRules {
    /**
     * Budget from the total of the flavors.
     * @source curated:scripts/history/cookingChecksSource.ts
     */
    budgetByTotalFlavor: {
        min: number;
        budget: number;
    }[];
    /**
     * Budget from a single flavor.
     * @source curated:scripts/history/cookingChecksSource.ts
     */
    budgetBySingleFlavor: {
        min: number;
        budget: number;
    }[];
    /**
     * Percent chances that a power costs 1, 2 or 3 points, by budget.
     * @source curated:scripts/history/cookingChecksSource.ts
     */
    levelChances: {
        budget: number;
        cost1?: number;
        cost2?: number;
        cost3?: number;
    }[];
    /**
     * Extra budget of a rainbow donut.
     * @source curated:scripts/history/cookingChecksSource.ts
     */
    rainbowBonus: {
        perFlavor: number;
        maxBudget: number;
    };
}
/** `cooking/donuts.json`. */
export interface DonutCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/cooking.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The 281 Flavor Powers.
     * @source curated:scripts/history/bulbapediaCooking.ts
     */
    powers: DonutPower[];
    /**
     * Effect numbers by power and level.
     * @source curated:scripts/build/cooking.ts
     */
    effects: {
        power: string;
        level: number;
        values: Record<string, number>;
    }[];
    /**
     * The donut kinds.
     * @source curated:scripts/build/cooking.ts
     */
    kinds: {
        name: string;
        primaryFlavor?: CookingFlavor;
        text?: string;
    }[];
    /**
     * The special donuts and the flavors each needs.
     * @source curated:scripts/build/cooking.ts
     */
    special: {
        name: string;
        flavors: Partial<Record<CookingFlavor, number>>;
        ingredient: ItemId;
        opens: string;
    }[];
    /**
     * The total flavor that each star needs.
     * @source curated:scripts/build/cooking.ts
     */
    stars: {
        stars: number;
        flavorScore: number;
        multiplier: number;
    }[];
    /**
     * How many Berries each butter allows.
     * @source curated:scripts/build/cooking.ts
     */
    butters: {
        item: ItemId;
        maxBerries: number;
    }[];
    /**
     * Budgets and chances.
     * @source curated:scripts/history/cookingChecksSource.ts
     */
    powerRules: DonutPowerRules;
}
/** Poffins. */
export interface PoffinCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/contestFoods.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The flavor that takes from each flavor.
     * @source curated:scripts/build/contestFoods.ts
     */
    flavorWeakening: {
        flavor: BerryFlavor;
        weakenedBy: BerryFlavor;
    }[];
    /**
     * Which of two equal flavors counts as stronger, strongest first.
     * @source curated:scripts/build/contestFoods.ts
     */
    tieOrder: BerryFlavor[];
    /**
     * Flavors are multiplied by this over the seconds cooked.
     * @source curated:scripts/build/contestFoods.ts
     */
    cookTimeBase: number;
    /**
     * The highest level.
     * @source curated:scripts/build/contestFoods.ts
     */
    levelCaps: {
        versionGroups: VersionGroupId[];
        max: number;
    }[];
    /**
     * The kinds. A Poffin is the first kind it fits.
     * @source curated:scripts/build/contestFoods.ts
     */
    kinds: PoffinKind[];
    /**
     * A Foul Poffin: made with a Berry twice or with every flavor at 0, or, in the games `negativeFlavors` names, with that many negative flavors. It gets `randomFlavors` flavors of `strength`.
     * @source curated:scripts/build/contestFoods.ts
     */
    foul: {
        randomFlavors: number;
        strength: number;
        negativeFlavors: {
            count: number;
            versionGroups: VersionGroupId[];
        };
    };
    /**
     * Smoothness is the average Berry smoothness, rounded down, minus the number of Berries and any bonus.
     * @source curated:scripts/build/contestFoods.ts
     */
    smoothness: PoffinSmoothness;
    /**
     * On every condition when the strongest flavor is the liked one, rounded down.
     * @source curated:scripts/build/contestFoods.ts
     */
    likedMultiplier: number;
    /**
     * On every condition when the strongest flavor is the disliked one, rounded down.
     * @source curated:scripts/build/contestFoods.ts
     */
    dislikedMultiplier: number;
    /**
     * The contest condition each flavor raises.
     * @source curated:scripts/build/contestFoods.ts
     */
    conditions: {
        flavor: BerryFlavor;
        condition: ContestTypeId;
    }[];
    /**
     * The one gift Poffin.
     * @source curated:scripts/build/contestFoods.ts
     */
    gift: {
        name: string;
        versionGroups: VersionGroupId[];
        level: number;
        smoothness: number;
        flavors: Partial<Record<BerryFlavor, number>>;
    };
    /**
     * The Poffins for sale.
     * @source curated:scripts/build/contestFoods.ts
     */
    shop: {
        versionGroups: VersionGroupId[];
        poffins: {
            level: number;
            flavors: Partial<Record<BerryFlavor, number>>;
            smoothness: number;
            price: number;
        }[];
    };
}
/** One kind of Poffin and what makes it. */
export interface PoffinKind {
    /**
     * The game's name.
     * @source curated:scripts/build/contestFoods.ts
     */
    name: string;
    /**
     * Made under the `foul` rules.
     * @source curated:scripts/build/contestFoods.ts
     */
    foul?: boolean;
    /**
     * The lowest level that makes it.
     * @source curated:scripts/build/contestFoods.ts
     */
    minLevel?: number;
    /**
     * Only without spills and burns.
     * @source curated:scripts/build/contestFoods.ts
     */
    noMistakes?: boolean;
    /**
     * The number of flavors that makes it.
     * @source curated:scripts/build/contestFoods.ts
     */
    flavorCount?: number;
    /**
     * Exactly these flavors, the stronger first.
     * @source curated:scripts/build/contestFoods.ts
     */
    flavors?: BerryFlavor[];
    /**
     * Only these games have it. Absent: every game of the file.
     * @source curated:scripts/build/contestFoods.ts
     */
    versionGroups?: VersionGroupId[];
}
/** Poffin smoothness numbers. */
export interface PoffinSmoothness {
    /**
     * The sheen at which a Pokémon eats no more.
     * @source curated:scripts/build/contestFoods.ts
     */
    sheenCap: number;
    /**
     * The lowest smoothness, in the games named.
     * @source curated:scripts/build/contestFoods.ts
     */
    floor: {
        min: number;
        versionGroups: VersionGroupId[];
    };
    /**
     * Taken off when players stir together. It grows with the sparkles and the number of players, up to `max`.
     * @source curated:scripts/build/contestFoods.ts
     */
    stirringBonus: {
        min: number;
        max: number;
        versionGroups: VersionGroupId[];
    };
    /**
     * Taken off for cooking in Amity Square.
     * @source curated:scripts/build/contestFoods.ts
     */
    amitySquareBonus: {
        max: number;
        versionGroups: VersionGroupId[];
    };
}
/** Pokéblocks. */
export interface PokeblockCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/contestFoods.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The Berry Blender of Ruby, Sapphire and Emerald.
     * @source curated:scripts/build/contestFoods.ts
     */
    blending: PokeblockBlending;
    /**
     * Omega Ruby and Alpha Sapphire.
     * @source curated:scripts/build/contestFoods.ts
     */
    remake: PokeblockRemake;
    /**
     * Blocks made with NPCs at 100 RPM that the constants do not give. Absent when they give every row of Bulbapedia's table.
     * @source curated:scripts/build/contestFoods.ts
     */
    npcResults?: {
        berry: string;
        blender: 'one-npc' | 'two-npcs' | 'three-npcs' | 'blend-master';
        color: string;
        level: number;
    }[];
}
/** Flavors are the summed Berry flavors, weakened, less the number of negative flavors, then times `RPM / speedBase + 1`. */
export interface PokeblockBlending {
    /**
     * The version groups the block holds for.
     * @source curated:scripts/build/contestFoods.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The flavor that takes from each flavor.
     * @source curated:scripts/build/contestFoods.ts
     */
    flavorWeakening: {
        flavor: BerryFlavor;
        weakenedBy: BerryFlavor;
    }[];
    /**
     * Which of two equal flavors counts as stronger, strongest first.
     * @source curated:scripts/build/contestFoods.ts
     */
    tieOrder: BerryFlavor[];
    /**
     * The highest RPM is divided by this.
     * @source curated:scripts/build/contestFoods.ts
     */
    speedBase: number;
    /**
     * The color from the number of flavors and the strongest one. A block of one or two flavors with a flavor above `goldAbove` is gold.
     * @source curated:scripts/build/contestFoods.ts
     */
    colors: {
        one: Record<BerryFlavor, string>;
        two: Record<BerryFlavor, string>;
        goldAbove: number;
        grayFlavors: number;
        whiteFlavors: number;
    };
    /**
     * What makes a black block, and the random flavors it gets.
     * @source curated:scripts/build/contestFoods.ts
     */
    black: {
        sameBerry: boolean;
        negativeFlavors: number;
        randomFlavors: number;
        strength: number;
    };
    /**
     * Feel is the average Berry smoothness, rounded down, less this per Berry. It adds to sheen.
     * @source curated:scripts/build/contestFoods.ts
     */
    feel: {
        subtractPerBerry: number;
        sheenCap: number;
    };
    /**
     * On the liked flavor, rounded to the nearest number.
     * @source curated:scripts/build/contestFoods.ts
     */
    likedMultiplier: number;
    /**
     * On the disliked flavor, rounded to the nearest number.
     * @source curated:scripts/build/contestFoods.ts
     */
    dislikedMultiplier: number;
    /**
     * The contest condition each flavor raises.
     * @source curated:scripts/build/contestFoods.ts
     */
    conditions: {
        flavor: BerryFlavor;
        condition: ContestTypeId;
    }[];
    /**
     * What the NPCs add.
     * @source curated:scripts/build/contestFoods.ts
     */
    npcs: PokeblockNpcs;
}
/** The Berries the NPCs and the Blend Master add, and how well they press. */
export interface PokeblockNpcs {
    /**
     * The NPCs' five Berries.
     * @source curated:scripts/build/contestFoods.ts
     */
    ownBerries: ItemId[];
    /**
     * When the player adds one of `ownBerries`: the NPC Berries, in the order of `ownBerries`.
     * @source curated:scripts/build/contestFoods.ts
     */
    ownSets: ItemId[][];
    /**
     * For any other Berry: the set at (Berry number - 1) % 5. The Enigma and e-Reader Berries take the set at the place of their weakest flavor.
     * @source curated:scripts/build/contestFoods.ts
     */
    otherSets: ItemId[][];
    /**
     * The Blend Master's Berry, at the same place as `otherSets`.
     * @source curated:scripts/build/contestFoods.ts
     */
    blendMaster: ItemId[];
    /**
     * The Blend Master's Berry when the player adds the one at that place in `blendMaster`.
     * @source curated:scripts/build/contestFoods.ts
     */
    blendMasterWhenOwn: ItemId[];
    /**
     * Percent chances of each press from `minRpm` up, and the RPM a press adds.
     * @source curated:scripts/build/contestFoods.ts
     */
    accuracy: {
        npc: string;
        minRpm: number;
        perfect: number;
        good: number;
        miss: number;
        ignore: number;
        rpm: number;
    }[];
}
/** Omega Ruby and Alpha Sapphire Pokéblocks. */
export interface PokeblockRemake {
    /**
     * The version groups the block holds for.
     * @source curated:scripts/build/contestFoods.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * Condition points of a Pokéblock and a Pokéblock +.
     * @source curated:scripts/build/contestFoods.ts
     */
    points: {
        regular: number;
        plus: number;
    };
    /**
     * What a regular block gives from a condition total up.
     * @source curated:scripts/build/contestFoods.ts
     */
    regularPointsByConditionTotal: {
        minTotal: number;
        points: number;
    }[];
    /**
     * Extra points by affection hearts.
     * @source curated:scripts/build/contestFoods.ts
     */
    affectionBonus: {
        minHearts: number;
        points: number;
    }[];
    /**
     * The most one condition reaches.
     * @source curated:scripts/build/contestFoods.ts
     */
    conditionCap: number;
    /**
     * Berries of this many colors make Rainbow blocks.
     * @source curated:scripts/build/contestFoods.ts
     */
    rainbowBerryColors: number;
    /**
     * The block color of each Berry and its chance of Pokéblocks +. The exact odds are not known.
     * @source curated:scripts/build/contestFoods.ts
     */
    berries: {
        item: ItemId;
        color: string;
        plusChance: 'very-low' | 'low' | 'medium' | 'medium-high' | 'high' | 'guaranteed';
    }[];
}
/** Poké Puffs. */
export interface PokePuffCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/petFoods.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The flavors of a level. They change nothing.
     * @source curated:scripts/build/petFoods.ts
     */
    flavors: string[];
    /**
     * The four levels and the affection each gives.
     * @source curated:scripts/build/petFoods.ts
     */
    levels: {
        id: string;
        name: string;
        affection: number;
    }[];
    /**
     * The Supreme puffs.
     * @source curated:scripts/build/petFoods.ts
     */
    supreme: {
        id: string;
        name: string;
        affection: number;
    }[];
    /**
     * Every puff's ID: each level in each flavor, such as `deluxe-mint`, then the Supreme puffs.
     * @source curated:scripts/build/petFoods.ts
     */
    puffs: string[];
    /**
     * Fullness from a whole puff, and from one bite by the number of bites the species takes.
     * @source curated:scripts/build/petFoods.ts
     */
    fullness: {
        perPuff: number;
        perBite: {
            bites: number;
            fullness: number;
        }[];
        max: number;
    };
    /**
     * The most a player holds.
     * @source curated:scripts/build/petFoods.ts
     */
    limit: number;
    /**
     * Species that cannot eat them.
     * @source curated:scripts/build/petFoods.ts
     */
    cannotEat: SpeciesId[];
}
/** Aprijuice. */
export interface AprijuiceCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/petFoods.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * What each Apricorn adds to each flavor.
     * @source curated:scripts/build/petFoods.ts
     */
    apricorns: {
        item: ItemId;
        flavors: Partial<Record<BerryFlavor, number>>;
    }[];
    /**
     * The Pokéathlon stat of each flavor.
     * @source curated:scripts/build/petFoods.ts
     */
    stats: {
        flavor: BerryFlavor;
        stat: PokeathlonStat;
    }[];
    /**
     * Which of two equal flavors counts as stronger, strongest first.
     * @source curated:scripts/build/petFoods.ts
     */
    tieOrder: BerryFlavor[];
    /**
     * Mixing numbers.
     * @source curated:scripts/build/petFoods.ts
     */
    blending: {
        maxApricorns: number;
        drinksPerBatch: number;
        stepsToMix: number;
        flavorMax: number;
        totalFlavorMax: number;
        mildnessMax: number;
        stepsPerMildness: number;
        offFlavorMildnessLoss: number;
    };
    /**
     * The strongest flavor raises its stat by the flavor times `flavorMultiplier` plus `strongestBonus`, the second without the bonus. The weakest lowers its stat by `percent` of the two strongest flavors.
     * @source curated:scripts/build/petFoods.ts
     */
    boosts: {
        flavorMultiplier: number;
        strongestBonus: number;
        penalty: {
            minMildness: number;
            percent: number;
        }[];
    };
    /**
     * The strength ranges with their own taste message, for the strongest (rank 1), second and third flavor.
     * @source curated:scripts/build/petFoods.ts
     */
    tastes: {
        rank: number;
        min: number;
        max: number;
    }[];
    /**
     * The stand. A price is `priceBase / priceBaseDivisor + perFlavor × total flavor`, kept between `min` and `max`. A place with no stored drink sells default drink `(weekday + placeStep × place) % 5`.
     * @source curated:scripts/build/petFoods.ts
     */
    stand: {
        drinks: {
            flavors: Partial<Record<BerryFlavor, number>>;
            mildness: number;
            priceBase: number;
        }[];
        price: {
            priceBaseDivisor: number;
            perFlavor: number;
            min: number;
            max: number;
        };
        places: number;
        placeStep: number;
    };
}
/** Poké Beans. Beans are not items. */
export interface PokeBeanCooking {
    /**
     * The version groups the file holds for.
     * @source curated:scripts/build/petFoods.ts
     */
    versionGroups: VersionGroupId[];
    /**
     * The three varieties. `colors` counts the colors, which change nothing.
     * @source curated:scripts/build/petFoods.ts
     */
    varieties: {
        id: string;
        name: string;
        colors: number;
        affection: number;
        plainBeansExchange: number;
        crateMinutes: number;
    }[];
    /**
     * Fullness from a whole bean.
     * @source curated:scripts/build/petFoods.ts
     */
    fullness: {
        upToThreeBites: number;
        fiveBites: number;
        max: number;
    };
    /**
     * Holding, crate, café and Bean Bottle numbers.
     * @source curated:scripts/build/petFoods.ts
     */
    limits: {
        perKind: number;
        crate: number[];
        cafeDaily: number;
        bottle: number;
        exchangeStopsAtPlainBeans: number;
    };
    /**
     * Species that cannot eat them.
     * @source curated:scripts/build/petFoods.ts
     */
    cannotEat: SpeciesId[];
}
/** The cooking files by food, as `dex.cooking.get(food)` returns each. */
export interface Cooking {
    /**
     * `cooking/sandwiches.json`.
     * @source curated:scripts/build/cooking.ts
     */
    sandwiches?: SandwichCooking;
    /**
     * `cooking/curries.json`.
     * @source curated:scripts/build/cooking.ts
     */
    curries?: CurryCooking;
    /**
     * `cooking/donuts.json`.
     * @source curated:scripts/build/cooking.ts
     */
    donuts?: DonutCooking;
    /**
     * `cooking/poffins.json`.
     * @source curated:scripts/build/cooking.ts
     */
    poffins?: PoffinCooking;
    /**
     * `cooking/pokeblocks.json`.
     * @source curated:scripts/build/cooking.ts
     */
    pokeblocks?: PokeblockCooking;
    /**
     * `cooking/poke-puffs.json`.
     * @source curated:scripts/build/cooking.ts
     */
    'poke-puffs'?: PokePuffCooking;
    /**
     * `cooking/aprijuice.json`.
     * @source curated:scripts/build/cooking.ts
     */
    aprijuice?: AprijuiceCooking;
    /**
     * `cooking/poke-beans.json`.
     * @source curated:scripts/build/cooking.ts
     */
    'poke-beans'?: PokeBeanCooking;
}
export type TrainerBattleType = 'single' | 'double' | 'triple' | 'rotation' | 'sky' | 'inverse';
export type TrainerCurrency = 'pokedollar' | 'coin' | 'battle-point' | 'watt' | 'league-point' | 'blueberry-point' | 'colorful-screw' | 'victory-point' | 'poke-coupon';
/** When a whole trainer battle exists. Every key that is set holds at the same time. */
export interface TrainerCondition {
    /**
     * The day of the week, in lower case.
     * @source curated:tables/trainer-conditions.json
     */
    weekday?: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
    /**
     * The time of day.
     * @source curated:tables/trainer-conditions.json
     */
    time?: 'morning' | 'day' | 'evening' | 'night';
    /**
     * A story point the battle exists before, as a slug.
     * @source curated:tables/trainer-conditions.json
     */
    before?: string;
    /**
     * A story point the battle exists after, as a slug.
     * @source curated:tables/trainer-conditions.json
     */
    after?: string;
    /**
     * Set where the battle exists only after its own e-Reader card is scanned. Never `false`. A trainer of the game itself that scanned cards bring in has `eReaderCards`.
     * @source bulbapedia
     */
    eReader?: true;
    /**
     * The exact number of card trainers scanned into a Japanese Trainer Hill: 1, 3, 5 or 7. The battle does not exist at any other number.
     * @source bulbapedia
     */
    eReaderCards?: number;
}
/** A mode of Trainer Hill (`normal`, `variety`, `unique`, `expert`) or Trainer Tower (`single`, `double`, `knockout`, `mixed`). */
export type TrainerCourse = 'normal' | 'variety' | 'unique' | 'expert' | 'single' | 'double' | 'knockout' | 'mixed';
/** When one team of a trainer battle is used. Every key that is set holds at the same time. */
export interface TrainerTeamCondition {
    /**
     * The species the player chose as the first partner.
     * @source curated:tables/trainer-conditions.json
     */
    starter?: SpeciesId;
    /**
     * The rival's Eevee evolution in Yellow.
     * @source curated:tables/trainer-conditions.json
     */
    rivalEevee?: SpeciesId;
    /**
     * The Isle of Armor tower the player chose.
     * @source curated:tables/trainer-conditions.json
     */
    tower?: 'darkness' | 'waters';
    /**
     * The difficulty setting.
     * @source curated:tables/trainer-conditions.json
     */
    difficulty?: 'easy' | 'normal' | 'challenge';
    /**
     * The rematch number, from 1.
     * @source curated:tables/trainer-conditions.json
     */
    rematch?: number;
    /**
     * With `rematch`: the team is also used for every later rematch. Never `false`.
     * @source curated:tables/trainer-conditions.json
     */
    onwards?: true;
    /**
     * A story point the team is used before, as a slug.
     * @source curated:tables/trainer-conditions.json
     */
    before?: string;
    /**
     * A story point the team is used after, as a slug.
     * @source curated:tables/trainer-conditions.json
     */
    after?: string;
    /**
     * The round of a repeating tournament or gauntlet.
     * @source curated:tables/trainer-conditions.json
     */
    round?: number;
    /**
     * The player's rank, as a slug.
     * @source curated:tables/trainer-conditions.json
     */
    rank?: string;
    /**
     * The stronger team the game offers. Never `false`.
     * @source curated:tables/trainer-conditions.json
     */
    strong?: true;
    /**
     * A facility's mode: one, or several where the team is the same in each.
     * @source curated:tables/trainer-conditions.json
     */
    course?: TrainerCourse | TrainerCourse[];
    /**
     * The World Tournament tournament, as a slug such as `driftveil`: one, or several where the team is the same in each.
     * @source curated:tables/trainer-conditions.json
     */
    tournament?: string | string[];
    /**
     * The floors the trainer stands on, both ends included.
     * @source bulbapedia
     */
    floors?: {
        min: number;
        max: number;
    };
}
export interface TrainerPrize {
    /**
     * The money or points paid. 0 where the source states that there is none.
     * @source bulbapedia
     */
    amount: number;
    /**
     * The currency. Absent only where `amount` is 0.
     * @source bulbapedia
     */
    currency?: TrainerCurrency;
}
/** One Pokémon of a trainer's team. A field that is absent is one no source states. */
export interface TrainerPokemon {
    /**
     * The forme.
     * @source bulbapedia
     */
    forme: FormeId;
    /**
     * The appearance, where it is not the default one.
     * @source bulbapedia
     */
    appearance?: AppearanceId;
    /**
     * The level. Absent where no source states it, such as a facility team that scales.
     * @source bulbapedia
     */
    level?: number;
    /**
     * The gender.
     * @source bulbapedia
     */
    gender?: 'M' | 'F';
    /**
     * The ability.
     * @source bulbapedia
     */
    ability?: AbilityId;
    /**
     * The item it holds.
     * @source bulbapedia
     */
    heldItem?: ItemId;
    /**
     * The moves it knows.
     * @source bulbapedia
     */
    moves?: MoveId[];
    /**
     * The Tera Type, in Scarlet and Violet.
     * @source bulbapedia
     */
    teraType?: TypeId;
    /**
     * Set where it can Dynamax. Never `false`.
     * @source bulbapedia
     */
    dynamax?: true;
    /**
     * Set where it is Gigantamax. Never `false`.
     * @source bulbapedia
     */
    gigantamax?: true;
    /**
     * Its individual values, 0 to 31. Absent where no table with a confirmed conversion states them.
     * @source pret
     */
    ivs?: Partial<StatTable>;
    /**
     * Its determinant values in Generations 1 and 2, 0 to 15. The Special value stands for both special stats, and the HP value follows from the others.
     * @source pret
     */
    dvs?: Partial<StatTable>;
    /**
     * Its effort values, in Legends: Z-A.
     * @source za-textport
     */
    evs?: Partial<StatTable>;
    /**
     * The moves it uses as Plus Moves.
     * @source za-textport
     */
    plusMoves?: MoveId[];
    /**
     * Set where the game picks the moves from the level, and no source lists them. Never `false`.
     * @source pret
     */
    defaultMoves?: true;
    /**
     * Set on a Shadow Pokémon. Never `false`.
     * @source bulbapedia
     */
    shadow?: true;
    /**
     * Set where it is shiny. Never `false`.
     * @source bulbapedia
     */
    shiny?: true;
    /**
     * Set where it is an Alpha. Never `false`.
     * @source bulbapedia
     */
    alpha?: true;
    /**
     * The nature.
     * @source pret
     */
    nature?: NatureId;
    /**
     * The friendship, which sets the power of Return and Frustration.
     * @source pret
     */
    friendship?: number;
}
/** One team a trainer can bring. A team without `when` applies only when no other team's `when` holds. */
export interface TrainerTeam {
    /**
     * When the team is used.
     * @source curated:tables/trainer-conditions.json
     */
    when?: TrainerTeamCondition;
    /**
     * The games that use this team, where not every game of the battle does.
     * @source bulbapedia
     */
    games?: GameId[];
    /**
     * The edition the team was made for, where not every team of the battle has the same one. Then the battle has no `edition`.
     * @source curated:tables/trainer-editions.json
     */
    edition?: 'japan' | 'international';
    /**
     * The format. Absent where no source states it, which does not mean `single`.
     * @source bulbapedia
     */
    battleType?: TrainerBattleType;
    /**
     * How many of the members the trainer brings: a number, or a number by battle type on a team without `battleType`.
     * @source bulbapedia
     */
    picks?: number | Partial<Record<'single' | 'double' | 'rotation' | 'triple', number>>;
    /**
     * The Pokémon the trainer always sends out first.
     * @source bulbapedia
     */
    leads?: FormeId;
    /**
     * What the player wins. Absent where the source gives none, and for a partner.
     * @source bulbapedia
     */
    prize?: TrainerPrize;
    /**
     * The items the trainer uses in battle, repeated where they have more than one.
     * @source pret
     */
    items?: ItemId[];
    /**
     * How the game's AI chooses, as short names of the flags the game sets.
     * @source pret
     */
    aiFlags?: string[];
    /**
     * Set where the trainer Mega Evolves a Pokémon. Never `false`.
     * @source za-textport
     */
    megaEvolves?: true;
    /**
     * The game's own IDs for this team, in Legends: Z-A.
     * @source za-textport
     */
    sourceIds?: string[];
    /**
     * The Royale rank number, in Legends: Z-A.
     * @source za-textport
     */
    royaleRank?: number;
    /**
     * The game's raw money rate, in Legends: Z-A.
     * @source za-textport
     */
    prizeRate?: number;
    /**
     * The Hyperspace pools that draw this team.
     * @source za-textport
     */
    pools?: string[];
    /**
     * The team in the source's order, which is not promised to be the order sent out.
     * @source bulbapedia
     */
    members: TrainerPokemon[];
}
/** One person of a trainer battle. */
export interface Trainer {
    /**
     * The trainer class, a key of `trainers/classes.json`.
     * @source bulbapedia
     */
    class?: string;
    /**
     * The person's name, where the game gives one.
     * @source bulbapedia
     */
    name?: string;
    /**
     * Set for someone who fights beside the player.
     * @source bulbapedia
     */
    role?: 'partner';
    /**
     * Every team the person can bring.
     * @source bulbapedia
     */
    teams: TrainerTeam[];
}
/** A record of `trainers/{versionGroupId}/`: one fight against a trainer, with every team they can bring. */
export interface TrainerBattle {
    /**
     * `{place}-{class}-{name}`, with a number for identical ones of a version group. A checked-in table fixes the numbers, so a rebuild never renumbers.
     * @source derived
     */
    id: string;
    /**
     * The games that have the battle.
     * @source bulbapedia
     */
    games: GameId[];
    /**
     * The edition the battle was made for: the one whose cartridge holds it, or that its e-Reader card or download was released for. Left out means every edition, except for the gaps in docs/limitations.md. Where only some teams differ, it stands on those teams. A Japanese game can load an `international` team of Trainer Hill or Trainer Tower from e-Reader cards.
     * @source bulbapedia
     */
    edition?: 'japan' | 'international';
    /**
     * Where it is fought.
     * @source bulbapedia
     */
    location?: LocationId;
    /**
     * The floor or part of the location, as a slug, where the page states one.
     * @source bulbapedia
     */
    area?: string;
    /**
     * A fixed facility or tournament, as a slug, such as `battle-cafe`.
     * @source bulbapedia
     */
    facility?: string;
    /**
     * Set where each side has two people. Never `false`.
     * @source bulbapedia
     */
    multi?: true;
    /**
     * Set for a trainer the game holds but nobody can fight. Never `false`.
     * @source bulbapedia
     */
    unused?: true;
    /**
     * When the battle exists at all.
     * @source curated:tables/trainer-conditions.json
     */
    condition?: TrainerCondition;
    /**
     * The people fought, and any partner.
     * @source bulbapedia
     */
    trainers: Trainer[];
}
/** A row of `trainers/{versionGroupId}/index.json`. */
export interface TrainerBattleIndexRow {
    /**
     * The battle's ID.
     * @source derived
     */
    id: string;
    /**
     * The games that have the battle.
     * @source bulbapedia
     */
    games: GameId[];
    /**
     * The class and name of each person.
     * @source bulbapedia
     */
    trainers: {
        class?: string;
        name?: string;
    }[];
    /**
     * Where it is fought.
     * @source bulbapedia
     */
    location?: LocationId;
    /**
     * The facility, where there is one.
     * @source bulbapedia
     */
    facility?: string;
    /**
     * The number of the part file that holds the record.
     * @source derived
     */
    part: number;
}
/** A range of numbers, both ends included. Without `max` it has no upper end. */
export interface FacilityRange {
    /**
     * The first number.
     * @source bulbapedia
     */
    min: number;
    /**
     * The last number.
     * @source bulbapedia
     */
    max?: number;
}
/** A battle facility or course that draws from a pool file. */
export interface FacilityUse {
    /**
     * The facility.
     * @source derived
     */
    facility: string;
    /**
     * The games that have it.
     * @source bulbapedia
     */
    games: GameId[];
    /**
     * The course, where only one draws from the file.
     * @source bulbapedia
     */
    course?: string;
}
/** The values of Generation 2, which has one Special value for Special Attack and Special Defense. */
export type FacilitySpecialStats = Partial<Record<'hp' | 'atk' | 'def' | 'spe' | 'special', number>>;
/** One Pokémon a battle facility can field. A field that is absent is one no source states. */
export interface FacilitySet {
    /**
     * The forme.
     * @source bulbapedia
     */
    forme: FormeId;
    /**
     * The appearance, where it is not the default one.
     * @source bulbapedia
     */
    appearance?: AppearanceId;
    /**
     * The level, or the range it is picked from.
     * @source pret
     */
    level?: number | {
        min: number;
        max: number;
    };
    /**
     * The gender.
     * @source bulbapedia
     */
    gender?: 'M' | 'F';
    /**
     * The ability.
     * @source bulbapedia
     */
    ability?: AbilityId;
    /**
     * The held item. `null` means the source says it holds nothing.
     * @source bulbapedia
     */
    heldItem?: ItemId | null;
    /**
     * The moves, in the source's order.
     * @source bulbapedia
     */
    moves: MoveId[];
    /**
     * The nature.
     * @source bulbapedia
     */
    nature?: NatureId;
    /**
     * The nature the game stores and then does not use, in Diamond and Pearl.
     * @source bulbapedia
     */
    unusedNature?: NatureId;
    /**
     * The DVs of Generation 2.
     * @source pret
     */
    dvs?: FacilitySpecialStats;
    /**
     * EVs. A stat left out is 0.
     * @source bulbapedia
     */
    evs?: Partial<StatTable>;
    /**
     * The stat experience of Generation 2.
     * @source pret
     */
    statExperience?: FacilitySpecialStats;
    /**
     * The finished stats, where the source gives these in place of EVs.
     * @source bulbapedia
     */
    stats?: StatTable;
    /**
     * The effort levels of Legends: Arceus. A stat left out is 0.
     * @source bulbapedia
     */
    effortLevels?: Partial<StatTable>;
    /**
     * For an Open Level wild Pokémon: how far below the player's highest level it is, and the level it never goes under.
     * @source pret
     */
    levelBelow?: {
        min: number;
        max: number;
        floor: number;
    };
    /** The Dynamax Level of a rental Pokémon. @source bulbapedia */
    dynamaxLevel?: number;
}
/** What must hold for a pool to be used. Every key present must hold together. */
export interface FacilityCondition {
    /** The facility. @source derived */
    facility?: string;
    /** The games. @source bulbapedia */
    games?: GameId[];
    /** The course or named rank. @source bulbapedia */
    course?: string;
    /** The kind of battle. @source bulbapedia */
    battleType?: 'single' | 'double' | 'triple' | 'rotation' | 'multi';
    /** The level rule. @source bulbapedia */
    level?: number | 'open';
    /** The level group, or the Battle Pike's list by win streak in rooms: 1 up to 280, 2 up to 560, 3 up to 840, 4 above. @source bulbapedia */
    group?: number;
    /** The battle numbers of a win streak. @source bulbapedia */
    battles?: FacilityRange;
    /** The ranks. @source bulbapedia */
    ranks?: FacilityRange;
    /** The round. @source bulbapedia */
    round?: number;
    /** The floors of a round. @source bulbapedia */
    floors?: FacilityRange;
    /** Only before this story point. @source bulbapedia */
    before?: string;
    /** Only after this story point. @source bulbapedia */
    after?: string;
}
/** A trainer who draws from a pool. */
export interface FacilityTrainer {
    /** The source's number for the trainer. @source bulbapedia */
    number?: number;
    /** The class, an ID of `trainers/classes.json`. @source bulbapedia */
    class?: string;
    /** The name. @source bulbapedia */
    name?: string;
    /**
     * The battle numbers of a win streak at which the trainer can appear. `last: 'only'` means only as the last battle of a round, `'never'` means never then.
     * With `every`, the trainer appears each time that many battles are won, and `min` may be absent.
     * @source bulbapedia
     */
    battles?: {
        min?: number;
        max?: number;
        last?: 'only' | 'never';
        every?: number;
    }[];
    /** The ranks at which the trainer can appear. 11 is the rank the source writes as `MAX`. @source bulbapedia */
    ranks?: FacilityRange;
    /** The formes a trainer with a Dynamax Band Dynamaxes. A Gigantamax forme means the Pokémon Gigantamaxes. @source bulbapedia */
    dynamaxes?: FormeId[];
}
/** One fixed team, or the two of a pair of trainers, as keys of the file's sets. */
export interface FacilityTeam {
    /** The team's name. @source bulbapedia */
    name?: string;
    /** The team's sets. @source bulbapedia */
    sets: string[];
    /** The second trainer's sets. @source bulbapedia */
    secondSets?: string[];
}
/** The sets, or whole teams, that trainers or a stage draw from, or that a player may rent. */
export interface FacilityPool {
    /** When the pool is used. @source bulbapedia */
    when?: FacilityCondition;
    /** The trainers who draw from it. @source bulbapedia */
    trainers?: FacilityTrainer[];
    /** The sets are offered to the player. @source bulbapedia */
    rental?: true;
    /** The sets are wild Pokémon, which cannot be caught. @source bulbapedia */
    wild?: true;
    /** The percent chance of each entry of `sets`, in the same order. @source bulbapedia */
    rates?: number[];
    /** How many Pokémon the opponent brings, for every battle type or for each. @source bulbapedia */
    picks?: number | Partial<Record<'single' | 'double' | 'rotation' | 'triple', number>>;
    /** Keys of the sets that are always brought. It does not say that they are sent out first. @source bulbapedia */
    always?: string[];
    /** Keys of the file's sets. A repeated key is a repeated slot. Absent where the pool has `teams`. @source bulbapedia */
    sets?: string[];
    /** Whole teams, one of which is brought at random. @source bulbapedia */
    teams?: FacilityTeam[];
}
/** The IVs every opponent's Pokémon has, by trainer number, rank or battle number. */
export interface FacilityIvs {
    /** The facility. @source derived */
    facility?: string;
    /** The trainer numbers. @source bulbapedia */
    trainers?: FacilityRange;
    /** The ranks. @source bulbapedia */
    ranks?: FacilityRange;
    /** The battle numbers. Emerald's Battle Factory goes by round of seven, and a row of one battle is its round's last trainer. @source pret */
    battles?: FacilityRange;
    /** The facility whose win streak the game counts, where it is another one. @source pret */
    streakOf?: string;
    /** The IVs by stat. @source bulbapedia */
    ivs: Partial<StatTable>;
}
/** A Pokémon an apprentice of Emerald may ask about. */
export interface FacilityApprentice {
    /** The source's number. @source bulbapedia */
    number: number;
    /** The class. @source bulbapedia */
    class: string;
    /** The name. @source bulbapedia */
    name: string;
    /** The formes the apprentice may ask about. @source bulbapedia */
    formes: FormeId[];
}
/** The items the Battle Pyramid's floors and the Pickup ability give. A chance belongs to the item at the same position. */
export interface BattlePyramidItems {
    /** Ten items for each of rounds 1 to 20. @source bulbapedia */
    rounds: ItemId[][];
    /** Ten percent chances for each of floors 1 to 7. @source bulbapedia */
    floorChances: number[][];
    /** Ten percent chances of what Pickup finds, on every floor. @source bulbapedia */
    pickupChances: number[];
    /** What happens after round 20: floor items start again at round 1, and Pickup keeps round 20's. @source pret */
    roundsAfterLast: {
        floor: 'wrap';
        pickup: 'last';
    };
}
/** One battle facility pool file. */
export interface BattleFacility {
    /** The file's ID. @source derived */
    id: string;
    /** Every facility that draws from the file. @source derived */
    usedBy: FacilityUse[];
    /** `partial` where some of the facility's sets or trainers are not known. @source derived */
    coverage: 'partial' | 'present';
    /** The sets by key. A key links only inside this file and may change between releases. @source derived */
    sets: Record<string, FacilitySet>;
    /** Who draws from which sets. @source bulbapedia */
    pools: FacilityPool[];
    /** The opponents' IVs. @source bulbapedia */
    ivs?: FacilityIvs[];
    /** Emerald's apprentices. @source bulbapedia */
    apprentices?: FacilityApprentice[];
    /** The moves an apprentice may ask about. @source pret */
    apprenticeMoves?: MoveId[];
    /** Emerald's Battle Pyramid items. @source bulbapedia */
    pyramidItems?: BattlePyramidItems;
}
/** One row of the battle facility index. */
export interface BattleFacilityIndexRow {
    /** The file's ID. @source derived */
    id: string;
    /** Every facility that draws from the file. @source derived */
    usedBy: FacilityUse[];
    /** How many sets the file has. @source derived */
    sets: number;
    /** `partial` where some of the facility's sets or trainers are not known. @source derived */
    coverage: 'partial' | 'present';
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

// ===== trainers.d.ts =====
import type { Core } from './core.js';
import type { Dex } from './dex.js';
/** `dex.trainers`. A view limits the answers to the battles of its games, in its version group. */
export declare function buildTrainerLookup(core: Core, view?: {
    group: string;
    games: readonly string[];
}): Dex['trainers'];

// ===== view.d.ts =====
import { type Core } from './core.js';
import type { Dex } from './dex.js';
import { type ViewBase } from './viewEntities.js';
type PassThrough = Pick<Dex, 'locations' | 'games' | 'versionGroups' | 'generations' | 'learnMethods' | 'statusConditions' | 'effortLevels' | 'farmHarvests' | 'contests' | 'cooking' | 'eateries' | 'pelago' | 'refresh' | 'amie' | 'statRules' | 'battleRules'>;
type Base = PassThrough & Omit<ViewBase, 'sprites' | 'evolution'>;
type Resolve = (id: string, signal?: AbortSignal) => Promise<string | undefined>;
export declare function buildAt(core: Core, base: Base, resolveMethod: Resolve): Dex['at'];
export {};

// ===== viewEntities.d.ts =====
import type { Core } from './core.js';
import type { AppearanceRef, CallOptions, Dex, SourceQuery } from './dex.js';
import type { VersionGroup } from './records.js';
export type ViewBase = Pick<Dex, 'species' | 'formes' | 'moves' | 'items' | 'abilities' | 'types' | 'natures' | 'pokedexes' | 'games' | 'locationAreas' | 'sprites' | 'evolution'>;
export declare function buildViewEntities(core: Core, base: ViewBase, group: VersionGroup, games: readonly string[]): {
    species: {
        get: (id: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list: (filter?: Record<string, unknown>, options?: CallOptions) => Promise<{
            presence?: "future" | "present" | "absent" | "unknown" | undefined;
            unobtainable?: true;
            id: string;
            introducedIn?: unknown;
            formes?: readonly string[];
            type?: unknown;
        }[]>;
        bySource: (query: SourceQuery, options?: CallOptions) => Promise<string[]>;
    };
    formes: {
        get: (id: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list: (filter?: Record<string, unknown>, options?: CallOptions) => Promise<{
            presence?: "future" | "present" | "absent" | "unknown" | undefined;
            unobtainable?: true;
            id: string;
            introducedIn?: unknown;
            formes?: readonly string[];
            type?: unknown;
        }[]>;
        bySource: (query: SourceQuery, options?: CallOptions) => Promise<(string | AppearanceRef)[]>;
        species: (formeId: import("./records.js").FormeId, options?: CallOptions) => Promise<import("./records.js").SpeciesId | undefined>;
        appearance: (formeId: string, appearanceId: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
    };
    moves: {
        get: (id: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list: (filter?: Record<string, unknown>, options?: CallOptions) => Promise<{
            presence?: "future" | "present" | "absent" | "unknown" | undefined;
            unobtainable?: true;
            id: string;
            introducedIn?: unknown;
            formes?: readonly string[];
            type?: unknown;
        }[]>;
        bySource: (query: SourceQuery, options?: CallOptions) => Promise<string[]>;
    };
    items: {
        heldBy: (itemId: import("./records.js").ItemId, options?: CallOptions) => Promise<readonly import("./records.js").DeepReadonly<import("./dex.js").ItemHolder>[] | undefined>;
        pickups: (itemId: import("./records.js").ItemId, options?: CallOptions) => Promise<readonly import("./records.js").DeepReadonly<import("./records.js").ItemPickup>[] | undefined>;
        get: (id: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list: (filter?: Record<string, unknown>, options?: CallOptions) => Promise<{
            presence?: "future" | "present" | "absent" | "unknown" | undefined;
            unobtainable?: true;
            id: string;
            introducedIn?: unknown;
            formes?: readonly string[];
            type?: unknown;
        }[]>;
        bySource: (query: SourceQuery, options?: CallOptions) => Promise<string[]>;
    };
    abilities: {
        get: (id: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list: (filter?: Record<string, unknown>, options?: CallOptions) => Promise<{
            presence?: "future" | "present" | "absent" | "unknown" | undefined;
            unobtainable?: true;
            id: string;
            introducedIn?: unknown;
            formes?: readonly string[];
            type?: unknown;
        }[]>;
        bySource: (query: SourceQuery, options?: CallOptions) => Promise<string[]>;
    };
    types: {
        get: (id: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list(options?: CallOptions): Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        }[]>;
        bySource(query: SourceQuery, options?: CallOptions): Promise<string[]>;
    };
    natures: {
        get: (id: string, options?: CallOptions) => Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list(options?: CallOptions): Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        }[]>;
        bySource(query: SourceQuery, options?: CallOptions): Promise<string[]>;
    };
    pokedexes: {
        get(id: string, options?: CallOptions): Promise<{
            presence: "present" | "unknown" | "absent" | "future";
            unobtainable?: true;
            id: string;
            name: unknown;
            introducedIn?: unknown;
            lastGeneration?: number | undefined;
        } | undefined>;
        list(filter?: Record<string, unknown>, options?: CallOptions): Promise<{
            presence?: "future" | "present" | "absent" | "unknown" | undefined;
            unobtainable?: true;
            id: string;
            introducedIn?: unknown;
            formes?: readonly string[];
            type?: unknown;
        }[]>;
        bySource(query: SourceQuery, options?: CallOptions): Promise<string[]>;
        forSpecies(speciesId: string, options?: CallOptions): Promise<{
            pokedex: import("./records.js").PokedexId;
            number: number;
        }[] | undefined>;
    };
    locationAreas: {
        get(id: string, options?: CallOptions): Promise<{
            encounters: import("./records.js").Encounter[];
            location: import("./records.js").LocationId;
            id: string;
            name: string;
            sourceIds: import("./records.js").SourceIds;
        } | undefined>;
        list(filter?: import("./filters.js").Filter<import("./dex.js").LocationAreaRow> | undefined, options?: CallOptions): Promise<readonly {
            readonly location: import("./records.js").LocationId;
            readonly id: string;
            readonly name: string;
            readonly sourceIds: {
                readonly showdown?: string | undefined;
                readonly pokeapi?: string | undefined;
            };
        }[]>;
        bySource(source: SourceQuery, options?: CallOptions): Promise<readonly string[]>;
    };
    sprites: {
        url(subject: unknown, requestOrOptions?: unknown, options?: unknown): Promise<{} | null | undefined>;
        first(subject: unknown, requests: unknown, options?: unknown): Promise<{} | null | undefined>;
        list(subject: unknown, options?: unknown): Promise<readonly unknown[]>;
    };
    evolution: import("./dex.js").ViewEvolutionNamespace;
};
