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
}

export interface RawNature {
  name: string;
  statByIncreasedStatId: { name: string } | null;
  statByDecreasedStatId: { name: string } | null;
}

export interface RawEvolutionChain {
  id: number;
  pokemonspecies: {
    id: number;
    name: string;
    evolves_from_species_id: number | null;
    pokemonevolutions: {
      min_level: number | null;
      min_happiness: number | null;
      min_beauty: number | null;
      min_affection: number | null;
      needs_overworld_rain: boolean;
      turn_upside_down: boolean;
      time_of_day: string;
      gender_id: number | null;
      location_id: number | null;
      relative_physical_stats: number | null;
      item: { name: string } | null;
      held_item_id: number | null; // raw id — resolved separately
      move: { name: string } | null;
      type: { name: string } | null;
      party_type_id: number | null; // raw id — resolved separately
      evolutiontrigger: { name: string };
      // note: party_species and trade_species not available in this schema
    }[];
  }[];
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

export interface RawPokemonForm {
  name: string;
  form_name: string;
  is_default: boolean;
  pokemon_id: number;
  pokemon: { name: string } | null;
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

/** A PokeAPI row of which pkdex reads only the id and name (moves, abilities). */
export interface RawNamedRow {
  id: number;
  name: string;
}
