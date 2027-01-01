/** PokeAPI GraphQL row shapes, pre-transform. The queries live in `sources.ts`. */

// ---- Raw types (PokeAPI shape, pre-transform) ----

export interface RawPokemonSupplement {
  id: number;
  name: string;
  is_default: boolean;
  base_experience: number | null;
  height: number | null;
  /** Hectograms. Read only by the report-only weight cross-check. */
  weight?: number | null;
  pokemonstats: {
    base_stat: number;
    effort: number;
    stat: { name: string };
  }[];
  pokemonspecy: {
    name: string;
    base_happiness: number | null;
    capture_rate: number | null;
    hatch_counter: number | null;
    evolution_chain_id: number | null;
    /** Source flags for the species tags (spec 6.6). */
    is_legendary: boolean;
    is_mythical: boolean;
    is_baby: boolean;
    growthrate: { name: string } | null;
    pokemonegggroups: { egggroup: { name: string } }[];
    gender_rate: number | null;
    pokemoncolor: { name: string } | null;
    pokemonshape: { name: string } | null;
    pokemonspeciesnames: {
      genus: string;
    }[];
  } | null;
  pokemonitems: { rarity: number; item: { name: string }; version: { name: string } }[];
}

export interface RawType {
  name: string;
  generation_id: number;
  /** The English name. */
  typenames: { name: string }[];
}

/** A PokeAPI move with an id over 10000, which only PokeAPI holds. */
export interface RawShadowMove {
  id: number;
  name: string;
  generation_id: number;
  priority: number | null;
  power: number | null;
  pp: number | null;
  accuracy: number | null;
  move_effect_chance: number | null;
  type: { name: string };
  movedamageclass: { name: string } | null;
  movetarget: { name: string } | null;
  movenames: { name: string }[];
  moveeffect: { moveeffecteffecttexts: { effect: string; short_effect: string }[] } | null;
}

export interface RawNature {
  name: string;
  statByIncreasedStatId: { name: string } | null;
  statByDecreasedStatId: { name: string } | null;
}

export interface RawNatureTraits {
  name: string;
  liked: { name: string } | null;
  disliked: { name: string } | null;
  naturepokeathlonstats: { max_change: number; pokeathlonstat: { name: string } }[];
  naturebattlestylepreferences: { low_hp_preference: number; high_hp_preference: number; movebattlestyle: { name: string } }[];
}

export interface RawSpeciesTraits {
  name: string;
  has_gender_differences: boolean;
  pokemonhabitat: { name: string } | null;
}

export interface RawItemFling {
  name: string;
  fling_power: number;
}

export interface RawEvolutionChain {
  id: number;
  /** The item a parent must hold for the root to hatch (spec 8.1). Null on every chain today. */
  item: { id: number; name: string } | null;
  pokemonspecies: { id: number; name: string; evolves_from_species_id: number | null }[];
}

type Named = { name: string };
type IdNamed = { id: number; name: string };

/** One PokeAPI `pokemonevolution` row. The row evolves into `pokemonspecy`. */
export interface RawEvolutionRow {
  id: number;
  is_default: boolean;
  condition_expression: string;
  evolutiontrigger: Named;
  pokemonspecy: Named;
  required_pokemon_form: IdNamed | null;
  evolved_pokemon_form: IdNamed | null;
  versiongroup: IdNamed;
  min_level: number | null;
  min_happiness: number | null;
  min_affection: number | null;
  min_beauty: number | null;
  min_damage_taken: number | null;
  min_move_count: number | null;
  min_steps: number | null;
  nature_bitmask: number | null;
  near_special_rock: boolean;
  needs_multiplayer: boolean;
  needs_overworld_rain: boolean;
  turn_upside_down: boolean;
  percentage_chance: number | null;
  relative_physical_stats: number | null;
  time_of_day: string;
  gender_id: number | null;
  ItemByHeldItemId: IdNamed | null;
  item: IdNamed | null;
  move: IdNamed | null;
  usedmove: IdNamed | null;
  type: Named | null;
  TypeByPartyTypeId: Named | null;
  location: Named | null;
  region: Named | null;
  PokemonspecyByPartySpeciesId: Named | null;
  PokemonspecyByTradeSpeciesId: Named | null;
}

export interface RawItemSupplement {
  id: number;
  name: string;
  itemnames: { name: string }[];
  itemeffecttexts: { effect: string; short_effect: string }[];
  itemgameindices: { generation_id: number }[];
  itemattributemaps: {
    itemattribute: { name: string };
  }[];
  itemcategory: {
    name: string;
    itempocket: { name: string };
  };
}

export interface RawGameVersion {
  id: number;
  name: string;
  versionnames: {
    name: string;
  }[];
  versiongroup: {
    name: string;
    order: number;
    generation: { id: number };
    versiongroupregions: {
      region: { name: string };
    }[];
  };
}

export interface RawLearnsetSupplement {
  id: number;
  pokemon: { name: string };
  move: { name: string };
  movelearnmethod: { name: string };
  versiongroup: {
    name: string;
    generation: { id: number };
    versions: { name: string }[];
  };
  level: number | null;
  order: number | null;
  enhancement_level: number | null;
}

export interface RawLocation {
  id: number;
  name: string;
  locationnames: { name: string }[];
  region: { name: string } | null;
  locationareas: {
    id: number;
    name: string;
    locationareanames: { name: string }[];
    encounters: {
      pokemon: { name: string };
      version: { name: string };
      min_level: number;
      max_level: number;
      encounterslot: {
        rarity: number;
        encountermethod: { name: string };
      };
      encounterconditionvaluemaps: {
        encounterconditionvalue: { name: string };
      }[];
    }[];
  }[];
}

export interface RawSprite {
  name: string;
  pokemonsprites: {
    sprites: object;
  }[];
}

export interface RawFormSprite {
  name: string;
  pokemonformsprites: {
    sprites: object;
  }[];
}

export interface RawItemSprite {
  name: string;
  itemsprites: {
    sprites: object;
  }[];
}

export interface RawPokemonForm {
  id: number;
  /** The version group that introduced the form. */
  versiongroup: { name: string } | null;
  name: string;
  form_name: string;
  is_default: boolean;
  pokemon_id: number;
  pokemon: { name: string } | null;
  /** The English form name, in at most one row. */
  pokemonformnames: { name: string }[];
}

export interface RawPokedex {
  id: number;
  name: string;
  pokedexnames: {
    name: string;
  }[];
  is_main_series: boolean;
  region: { name: string } | null;
  pokedexdescriptions: {
    description: string;
  }[];
  pokedexversiongroups: {
    versiongroup: {
      name: string;
      generation: { id: number };
      versions: { name: string }[];
    };
  }[];
  pokemondexnumbers: {
    pokedex_number: number;
    pokemonspecy: {
      name: string;
      pokemonspeciesnames: {
        name: string;
      }[];
    }
  }[];
}

export interface RawMachine {
  id: number;
  machine_number: number;
  item: { name: string };
  move: { name: string };
  versiongroup: { name: string };
}

/** One item's price in one version group. A null `purchase_price` is an item the games do not sell. */
export interface RawItemPrice {
  item: { name: string };
  versiongroup: { name: string };
  purchase_price: number | null;
  sell_price: number | null;
}

/** A PokeAPI row of which pkdex reads only the id and name (moves, abilities). */
export interface RawNamedRow {
  id: number;
  name: string;
}

export interface RawMoveChange {
  move: Named;
  versiongroup: Named;
  power: number | null;
  pp: number | null;
  accuracy: number | null;
  move_effect_chance: number | null;
  type: Named | null;
}

export interface RawMoveValues extends Omit<RawMoveChange, 'move' | 'versiongroup'> {
  name: string;
  priority: number | null;
  movedamageclass: Named | null;
  movetarget: Named | null;
}

export interface RawPokemonTraits {
  name: string;
  pokemontypes: { slot: number; type: Named }[];
  pokemonabilities: { slot: number; is_hidden: boolean; ability: Named }[];
}

/** `generation_id` on a past row is the last generation the value held in. */
export interface RawStatPast {
  generation_id: number;
  base_stat: number;
  effort: number;
  pokemon: Named;
  stat: Named;
}

export interface RawTypePast {
  generation_id: number;
  slot: number;
  pokemon: Named;
  type: Named;
}

export interface RawAbilityPast {
  generation_id: number;
  slot: number;
  is_hidden: boolean;
  pokemon: Named;
  ability: Named | null;
}

export interface RawAbilityChange {
  versiongroup: Named;
  ability: Named;
  abilitychangeeffecttexts: { effect: string }[];
}

export interface RawEfficacy {
  damage_factor: number;
  damage: Named;
  target: Named;
}

export interface RawFlavorText {
  flavor_text: string;
  pokemonspecy: { name: string };
  version: { name: string };
}

/** One row of `moveflavortext`, `abilityflavortext` or `itemflavortext`. Exactly one of the three entity names is present. */
export interface RawEntityFlavorText {
  flavor_text: string;
  move?: { name: string };
  ability?: { name: string };
  item?: { name: string };
  versiongroup: { name: string };
}

/** One PokeAPI Berry, by the pkdex id of its item. */
export interface RawBerry {
  id: string;
  growthTime: number;
}

/** One row of PokeAPI's `berry` table. */
export interface RawBerryRow {
  item: { id: number; name: string };
  growth_time: number;
  /** Null on Kee, Maranga and the two rows with no English name. */
  size: number | null;
  berryfirmness: { name: string } | null;
}

export interface RawContestType {
  name: string;
  contesttypenames: { name: string; color: string; flavor: string }[];
}

export interface RawContestEffect {
  appeal: number;
  jam: number;
  contesteffectflavortexts: { flavor_text: string }[];
  contesteffecteffecttexts: { effect: string }[];
}

export interface RawSuperContestEffect {
  appeal: number;
  supercontesteffectflavortexts: { flavor_text: string }[];
}

export interface RawContestCombo {
  first_move_id: number;
  second_move_id: number;
}

/** The contest columns of one PokeAPI move. */
export interface RawMoveContest {
  name: string;
  contest_type_id: number;
  contest_effect_id: number | null;
  super_contest_effect_id: number | null;
}
