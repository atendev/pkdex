import type { EvolutionChainId, ItemId, LocationId, MoveId, PokemonType, Region, SpeciesId } from "./index.js";

/**
 * All possible triggers that can cause a Pokémon to evolve.
 *
 * - `"level-up"` — reaches a certain level (most common)
 * - `"trade"` — traded to another player
 * - `"use-item"` — a specific item is used on the Pokémon
 * - `"shed"` — Nincada evolves into Shedinja when Ninjask evolves
 * - `"spin"` — player spins (Milcery → Alcremie)
 * - `"tower-of-darkness"` / `"tower-of-waters"` — Kubfu's tower
 * - `"three-critical-hits"` — land three crits in one battle (Farfetch'd)
 * - `"take-damage"` — take enough recoil damage (Runerigus)
 * - `"agile-style-move"` / `"strong-style-move"` — Hisui move-style evolutions
 * - `"recoil-damage"` — accumulate recoil damage (Basculegion)
 * - `"use-move"` — use a specific move a set number of times
 * - `"three-defeated-bisharp"` — defeat three Bisharp holding Leader's Crest
 * - `"gimmmighoul-coins"` — collect 999 Gimmighoul Coins
 * - `"other"` — catch-all for unusual or undocumented triggers
 */
export type EvolutionTriggerName =
  | "level-up"
  | "trade"
  | "use-item"
  | "shed"
  | "spin"
  | "tower-of-darkness"
  | "tower-of-waters"
  | "three-critical-hits"
  | "take-damage"
  | "other"
  | "agile-style-move"
  | "strong-style-move"
  | "recoil-damage"
  | "use-move"
  | "three-defeated-bisharp"
  | "gimmmighoul-coins";

/** A trigger type with a human-readable description. */
export interface EvolutionTrigger {
  name: EvolutionTriggerName;
  description: string;
}

/**
 * All conditions that must be satisfied for an evolution to occur.
 *
 * Every field is optional — only the fields relevant to the specific evolution are present.
 * Multiple fields are ANDed (all must be true simultaneously).
 */
export interface EvolutionDetail {
  /** The primary action that triggers the evolution. */
  trigger: EvolutionTrigger;

  /** Item that must be used on the Pokémon (e.g. Fire Stone for Vulpix → Ninetales). */
  item?: ItemId;
  /** Required gender: `'M'` for male only, `'F'` for female only. */
  gender?: 'M' | 'F';
  /** Item the Pokémon must be holding during evolution (e.g. Metal Coat for Scizor). */
  heldItem?: ItemId;
  /** Move the Pokémon must know (e.g. Ancient Power for Tangela → Tangrowth). */
  knownMove?: MoveId;
  /** Type of move the Pokémon must know (e.g. Fairy-type for Meloetta). */
  knownMoveType?: PokemonType;
  /** Minimum level required. For `"level-up"` this is the level-up threshold. */
  minLevel?: number;
  /** Minimum friendship/happiness value (0–255). */
  minHappiness?: number;
  /** Minimum beauty contest stat (Gen 3 Feebas only). */
  minBeauty?: number;
  /** Minimum affection in Pokémon-Amie / Camp (Gen 6+). */
  minAffection?: number;
  /** Must be traded with another player present (Link Cable evolutions). */
  needsMultiplayer?: boolean;
  /** Must be raining in the overworld (Goodra). */
  needsOverworldRain?: boolean;
  /** A specific species must be in the party (e.g. Mantine needs Remoraid). */
  partySpecies?: SpeciesId;
  /** A Pokémon of this type must be in the party. */
  partyType?: PokemonType;
  /**
   * Comparison of Attack vs Defense base stats:
   * - `-1` — Attack < Defense (e.g. Wurmple → Cascoon)
   * - `0`  — Attack = Defense (e.g. Wurmple → neither)
   * - `1`  — Attack > Defense (e.g. Wurmple → Silcoon)
   */
  relativePhysicalStats?: -1 | 0 | 1;
  /** Time of day required: `'day'` or `'night'`. */
  timeOfDay?: 'day' | 'night';
  /** Species that must be offered in a trade (e.g. Karrablast ↔ Shelmet). */
  tradeSpecies?: SpeciesId;
  /** Device must be held upside-down (Inkay → Malamar). */
  turnUpsideDown?: boolean;
  /** Regional game required for the evolution to be available (e.g. Hisuian Ursaluna). */
  region?: Region;
  /** The specific forme required before evolving. (e.g. Galarian Meowth for Perrserker, White-Striped Basculin for Basculegion) */
  requiredForme?: SpeciesId;
  /** Specific location required (e.g. Magneton → Magnezone at Mt. Coronet). */
  location?: LocationId;
  /** The specific base forme required before evolving. */
  baseForme?: SpeciesId;

  /** Move that must be used to trigger the evolution (see `"use-move"` trigger). */
  usedMove?: MoveId;
  /** Number of times `usedMove` must be used. */
  minMoveCount?: number;

  /** Minimum steps walked (e.g. Hisuian Ursaring → Ursaluna during full moon). */
  minSteps?: number;
  /** Minimum recoil/damage taken (Runerigus, Basculegion). */
  minDamageTaken?: number;
}

/**
 * A single node in an evolution chain tree.
 *
 * Each `ChainLink` represents one species and holds the conditions under which it evolved
 * from its parent, plus links to its own evolutions.
 */
export interface ChainLink {
  /** The species at this node. */
  species: SpeciesId;
  /**
   * Conditions required to reach this species from its pre-evolution.
   * Empty array for the root species (no pre-evolution).
   * Multiple entries represent alternate evolution methods for the same species.
   */
  evolutionDetails: EvolutionDetail[];
  /** Species this Pokémon can evolve into, each with their own conditions. */
  evolvesTo: ChainLink[];
}

/**
 * A complete evolution chain, from the unevolved base species through all final forms.
 *
 * @example
 * // Charmander chain
 * {
 *   id: 'charmander',
 *   baseSpecies: 'charmander',
 *   allSpecies: ['charmander', 'charmeleon', 'charizard', 'charizard-mega-x', 'charizard-mega-y'],
 *   babyTriggerItem: null,
 *   chain: { species: 'charmander', evolutionDetails: [], evolvesTo: [...] }
 * }
 */
export interface EvolutionChain {
  id: EvolutionChainId;
  /**
   * Item needed in the party to produce a baby egg instead of the base species.
   * `null` for chains without a baby branch (the vast majority).
   *
   * @example
   * // Snorlax chain: Munchlax requires Lax Incense on parent
   * babyTriggerItem: 'lax-incense'
   */
  babyTriggerItem: ItemId | null;
  /** The root species — does not evolve from anything else in this chain. */
  baseSpecies: SpeciesId;
  /**
   * Flat list of every species in this chain (including the base species and all formes).
   * Useful for membership checks without traversing the tree.
   */
  allSpecies: SpeciesId[];
  /** The full evolution tree, starting from the base species. */
  chain: ChainLink;
}
