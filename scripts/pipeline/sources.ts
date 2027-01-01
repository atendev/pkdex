import { ADAPTERS, ADAPTER_KEYS, type AdapterGroup, type Fakes, type FetchedAdapters } from './adapters';
import type { SourceCache } from './cache';
import {
  fetchPaged,
  type GraphqlClient,
  type PagedQuery,
  type PagedResult,
} from './graphql';
import type {
  RawEvolutionChain, RawEvolutionRow, RawGameVersion, RawItemSupplement, RawLearnsetSupplement, RawLocation,
  RawAbilityPast, RawAbilityChange, RawEfficacy, RawMachine, RawMoveChange, RawMoveValues, RawNamedRow, RawItemPrice, RawNature, RawNatureTraits, RawSpeciesTraits, RawItemFling, RawPokemonTraits, RawStatPast, RawTypePast, RawPokedex, RawPokemonForm, RawPokemonSupplement, RawFormSprite, RawItemSprite, RawSprite, RawType, RawShadowMove, RawFlavorText, RawEntityFlavorText, RawBerryRow, RawContestType, RawContestEffect, RawSuperContestEffect, RawContestCombo, RawMoveContest,
} from './rawTypes';

export type SourceGroup = 'pokeapi' | AdapterGroup;
export const SOURCE_GROUPS: readonly SourceGroup[] = ['pokeapi', ...ADAPTER_KEYS.map(key => ADAPTERS[key].refresh)];

export const POKEAPI_META_URL = 'https://pokeapi.co/api/v2/meta';

export const LEARNSET_SELECTION = `
  pokemon { name }
  move { name }
  movelearnmethod { name }
  versiongroup {
    name
    generation { id }
    versions {
      name
    }
  }
  level
  order
  enhancement_level
`;

const SPECIES_SELECTION = `
  id
  name
  is_default
  base_experience
  height
  weight
  pokemonstats {
    base_stat
    effort
    stat { name }
  }
  pokemonitems(order_by: [{ version: { name: asc } }, { item: { name: asc } }]) {
    rarity
    item { name }
    version { name }
  }
  pokemonspecy {
    name
    base_happiness
    growthrate { name }
    capture_rate
    hatch_counter
    gender_rate
    evolution_chain_id
    is_legendary
    is_mythical
    is_baby
    pokemoncolor { name }
    pokemonshape { name }
    pokemonegggroups {
      egggroup { name }
    }
    pokemonspeciesnames(where: { language: { name: { _eq: "en" } } }) {
      genus
    }
  }
`;

const FLAVOR_TEXT_SELECTION = `
  flavor_text
  pokemonspecy { name }
  version { name }
`;

const entityFlavorTextSelection = (entity: 'move' | 'ability' | 'item') => `
  flavor_text
  ${entity} { name }
  versiongroup { name }
`;

const TYPE_SELECTION = `
  name
  generation_id
  typenames(where: { language: { name: { _eq: "en" } } }) { name }
`;

const SHADOW_MOVE_SELECTION = `
  name
  generation_id
  priority
  power
  pp
  accuracy
  move_effect_chance
  type { name }
  movedamageclass { name }
  movetarget { name }
  movenames(where: { language: { name: { _eq: "en" } } }) { name }
  moveeffect { moveeffecteffecttexts(where: { language: { name: { _eq: "en" } } }) { effect short_effect } }
`;

const NATURE_SELECTION = `
  name
  statByIncreasedStatId: StatByIncreasedStatId { name }
  statByDecreasedStatId: stat { name }
`;

const NATURE_TRAITS_SELECTION = `
  name
  disliked: berryflavor { name }
  liked: BerryflavorByLikesFlavorId { name }
  naturepokeathlonstats { max_change pokeathlonstat { name } }
  naturebattlestylepreferences { low_hp_preference high_hp_preference movebattlestyle { name } }
`;

const SPECIES_TRAITS_SELECTION = `
  name
  has_gender_differences
  pokemonhabitat { name }
`;

const EVOLUTION_CHAIN_SELECTION = `
  item { id name }
  pokemonspecies(order_by: { order: asc }) {
    id
    name
    evolves_from_species_id
  }
`;

const EVOLUTION_ROW_SELECTION = `
  is_default
  condition_expression
  evolutiontrigger { name }
  pokemonspecy { name }
  required_pokemon_form { id name }
  evolved_pokemon_form { id name }
  versiongroup { id name }
  min_level
  min_happiness
  min_affection
  min_beauty
  min_damage_taken
  min_move_count
  min_steps
  nature_bitmask
  near_special_rock
  needs_multiplayer
  needs_overworld_rain
  turn_upside_down
  percentage_chance
  relative_physical_stats
  time_of_day
  gender_id
  ItemByHeldItemId { id name }
  item { id name }
  move { id name }
  usedmove { id name }
  type { name }
  TypeByPartyTypeId { name }
  location { name }
  region { name }
  PokemonspecyByPartySpeciesId { name }
  PokemonspecyByTradeSpeciesId { name }
`;

const ITEM_SELECTION = `
  id
  name
  itemnames(where: { language: { name: { _eq: "en" } } }) {
    name
  }
  itemeffecttexts(where: { language: { name: { _eq: "en" } } }) {
    effect
    short_effect
  }
  itemgameindices {
    generation_id
  }
  itemattributemaps(order_by: { id: asc }) {
    itemattribute { name }
  }
  itemcategory {
    name
    itempocket { name }
  }
`;

const GAME_SELECTION = `
  id
  name
  versionnames(where: { language: { name: { _eq: "en" } } }) {
    name
  }
  versiongroup {
    name
    order
    generation { id }
    versiongroupregions {
      region { name }
    }
  }
`;

const LOCATION_SELECTION = `
  id
  name
  locationnames(where: { language: { name: { _eq: "en" } } }) {
    name
  }
  region { name }
  locationareas(order_by: { id: asc }) {
    id
    name
    locationareanames(where: { language: { name: { _eq: "en" } } }) {
      name
    }
    encounters(order_by: { id: asc }) {
      pokemon { name }
      version { name }
      min_level
      max_level
      encounterslot {
        rarity
        encountermethod { name }
      }
      encounterconditionvaluemaps {
        encounterconditionvalue { name }
      }
    }
  }
`;

const SPRITE_SELECTION = `
  name
  pokemonsprites {
    sprites
  }
`;

const FORM_SPRITE_SELECTION = `
  name
  pokemonformsprites {
    sprites
  }
`;

const ITEM_SPRITE_SELECTION = `
  name
  itemsprites {
    sprites
  }
`;

const POKEMON_FORM_SELECTION = `
  versiongroup {
    name
  }
  name
  form_name
  is_default
  pokemon_id
  pokemon {
    name
  }
  pokemonformnames(where: { language: { name: { _eq: "en" } } }) {
    name
  }
`;

const POKEDEX_SELECTION = `
  name
  pokedexnames(where: { language: { name: { _eq: "en" } } }) {
    name
  }
  is_main_series
  region { name }
  pokedexdescriptions(where: { language: { name: { _eq: "en" } } }) {
    description
  }
  pokedexversiongroups {
    versiongroup {
      name
      generation { id }
      versions { name }
    }
  }
  pokemondexnumbers(order_by: { id: asc }) {
    pokedex_number
    pokemonspecy {
      name
      pokemonspeciesnames(where: { language: { name: { _eq: "en" } } }) {
        name
      }
    }
  }
`;

const MACHINE_SELECTION = `
  machine_number
  item { name }
  move { name }
  versiongroup { name }
`;

const MOVE_VALUE_FIELDS = `
  power
  pp
  accuracy
  move_effect_chance
  type { name }
`;

const MOVE_VALUES_SELECTION = `
  name
  priority
  movedamageclass { name }
  movetarget { name }${MOVE_VALUE_FIELDS}`;

const MOVE_CHANGE_SELECTION = `
  move { name }
  versiongroup { name }${MOVE_VALUE_FIELDS}`;

const POKEMON_TRAITS_SELECTION = `
  name
  pokemontypes(order_by: { slot: asc }) { slot type { name } }
  pokemonabilities(order_by: { slot: asc }) { slot is_hidden ability { name } }
`;

const STAT_PAST_SELECTION = `
  generation_id
  base_stat
  effort
  pokemon { name }
  stat { name }
`;

const TYPE_PAST_SELECTION = `
  generation_id
  slot
  pokemon { name }
  type { name }
`;

const ABILITY_PAST_SELECTION = `
  generation_id
  slot
  is_hidden
  pokemon { name }
  ability { name }
`;

const ABILITY_CHANGE_SELECTION = `
  versiongroup { name }
  ability { name }
  abilitychangeeffecttexts(where: { language: { name: { _eq: "en" } } }) { effect }
`;

const EFFICACY_SELECTION = `
  damage_factor
  damage: type { name }
  target: TypeByTargetTypeId { name }
`;

const EFFICACY_PAST_SELECTION = `
  generation_id${EFFICACY_SELECTION}`;

/** Row types per source, keyed by the id of the paged query that fetches them. */
export interface SourceRows {
  species: RawPokemonSupplement;
  evolutionChains: RawEvolutionChain;
  pokemonEvolutions: RawEvolutionRow;
  items: RawItemSupplement;
  games: RawGameVersion;
  locations: RawLocation;
  learnsets: RawLearnsetSupplement;
  sprites: RawSprite;
  formSprites: RawFormSprite;
  itemSprites: RawItemSprite;
  pokedexes: RawPokedex;
  machines: RawMachine;
  pokemonForms: RawPokemonForm;
  types: RawType;
  natures: RawNature;
  natureTraits: RawNatureTraits;
  speciesTraits: RawSpeciesTraits;
  itemFling: RawItemFling;
  itemPrices: RawItemPrice;
  moves: RawNamedRow;
  abilities: RawNamedRow;
  moveValues: RawMoveValues;
  moveChanges: RawMoveChange;
  pokemonTraits: RawPokemonTraits;
  statPast: RawStatPast;
  typePast: RawTypePast;
  abilityPast: RawAbilityPast;
  abilityChanges: RawAbilityChange;
  efficacy: RawEfficacy;
  efficacyPast: RawEfficacy & { generation_id: number };
  shadowMoves: RawShadowMove;
  flavorText: RawFlavorText;
  moveFlavorText: RawEntityFlavorText;
  abilityFlavorText: RawEntityFlavorText;
  itemFlavorText: RawEntityFlavorText;
  berries: RawBerryRow;
  contestTypes: RawContestType;
  contestEffects: RawContestEffect;
  superContestEffects: RawSuperContestEffect;
  contestCombos: RawContestCombo;
  superContestCombos: RawContestCombo;
  moveContests: RawMoveContest;
}

export type PagedSourceId = keyof SourceRows;

export const PAGED_QUERIES: Record<PagedSourceId, PagedQuery> = {
  species: { id: 'species', table: 'pokemon', selection: SPECIES_SELECTION, pageSize: 500 },
  evolutionChains: { id: 'evolutionChains', table: 'evolutionchain', selection: EVOLUTION_CHAIN_SELECTION, pageSize: 500 },
  pokemonEvolutions: { id: 'pokemonEvolutions', table: 'pokemonevolution', selection: EVOLUTION_ROW_SELECTION, pageSize: 1_000 },
  items: { id: 'items', table: 'item', selection: ITEM_SELECTION, pageSize: 1_000 },
  games: { id: 'games', table: 'version', selection: GAME_SELECTION, pageSize: 200 },
  locations: { id: 'locations', table: 'location', selection: LOCATION_SELECTION, pageSize: 100 },
  learnsets: { id: 'learnsets', table: 'pokemonmove', selection: LEARNSET_SELECTION, pageSize: 50_000 },
  sprites: { id: 'sprites', table: 'pokemon', selection: SPRITE_SELECTION, pageSize: 500 },
  formSprites: { id: 'formSprites', table: 'pokemonform', selection: FORM_SPRITE_SELECTION, pageSize: 2_000 },
  itemSprites: { id: 'itemSprites', table: 'item', selection: ITEM_SPRITE_SELECTION, pageSize: 1_000 },
  pokedexes: { id: 'pokedexes', table: 'pokedex', selection: POKEDEX_SELECTION, pageSize: 50 },
  machines: { id: 'machines', table: 'machine', selection: MACHINE_SELECTION, pageSize: 5_000 },
  pokemonForms: { id: 'pokemonForms', table: 'pokemonform', selection: POKEMON_FORM_SELECTION, pageSize: 2_000 },
  types: { id: 'types', table: 'type', selection: TYPE_SELECTION, pageSize: 200 },
  natures: { id: 'natures', table: 'nature', selection: NATURE_SELECTION, pageSize: 100 },
  natureTraits: { id: 'natureTraits', table: 'nature', selection: NATURE_TRAITS_SELECTION, pageSize: 100 },
  speciesTraits: { id: 'speciesTraits', table: 'pokemonspecies', selection: SPECIES_TRAITS_SELECTION, pageSize: 2_000 },
  itemFling: { id: 'itemFling', table: 'item', selection: 'name fling_power', pageSize: 1_000, where: '{ fling_power: { _is_null: false } }' },
  itemPrices: { id: 'itemPrices', table: 'itemprice', selection: 'item { name } versiongroup { name } purchase_price sell_price', pageSize: 2_000 },
  moves: { id: 'moves', table: 'move', selection: 'name', pageSize: 2_000 },
  abilities: { id: 'abilities', table: 'ability', selection: 'name', pageSize: 1_000 },
  moveValues: { id: 'moveValues', table: 'move', selection: MOVE_VALUES_SELECTION, pageSize: 2_000 },
  moveChanges: { id: 'moveChanges', table: 'movechange', selection: MOVE_CHANGE_SELECTION, pageSize: 2_000 },
  pokemonTraits: { id: 'pokemonTraits', table: 'pokemon', selection: POKEMON_TRAITS_SELECTION, pageSize: 500 },
  statPast: { id: 'statPast', table: 'pokemonstatpast', selection: STAT_PAST_SELECTION, pageSize: 2_000 },
  typePast: { id: 'typePast', table: 'pokemontypepast', selection: TYPE_PAST_SELECTION, pageSize: 1_000 },
  abilityPast: { id: 'abilityPast', table: 'pokemonabilitypast', selection: ABILITY_PAST_SELECTION, pageSize: 2_000 },
  abilityChanges: { id: 'abilityChanges', table: 'abilitychange', selection: ABILITY_CHANGE_SELECTION, pageSize: 200, where: '{ versiongroup: { name: { _in: ["emerald", "platinum"] } } }' },
  efficacy: { id: 'efficacy', table: 'typeefficacy', selection: EFFICACY_SELECTION, pageSize: 1_000 },
  efficacyPast: { id: 'efficacyPast', table: 'typeefficacypast', selection: EFFICACY_PAST_SELECTION, pageSize: 500 },
  shadowMoves: { id: 'shadowMoves', table: 'move', selection: SHADOW_MOVE_SELECTION, pageSize: 100, where: '{ id: { _gt: 10000 } }' },
  // Its own query, not part of the species selection, so adding it refetched no other row.
  flavorText: { id: 'flavorText', table: 'pokemonspeciesflavortext', selection: FLAVOR_TEXT_SELECTION, pageSize: 5_000, where: '{ language: { name: { _eq: "en" } } }' },
  moveFlavorText: { id: 'moveFlavorText', table: 'moveflavortext', selection: entityFlavorTextSelection('move'), pageSize: 5_000, where: '{ language: { name: { _eq: "en" } } }' },
  abilityFlavorText: { id: 'abilityFlavorText', table: 'abilityflavortext', selection: entityFlavorTextSelection('ability'), pageSize: 5_000, where: '{ language: { name: { _eq: "en" } } }' },
  itemFlavorText: { id: 'itemFlavorText', table: 'itemflavortext', selection: entityFlavorTextSelection('item'), pageSize: 5_000, where: '{ language: { name: { _eq: "en" } } }' },
  berries: { id: 'berries', table: 'berry', selection: 'item { id name } growth_time size berryfirmness { name }', pageSize: 200 },
  contestTypes: { id: 'contestTypes', table: 'contesttype', selection: 'name contesttypenames(where: { language: { name: { _eq: "en" } } }) { name color flavor }', pageSize: 100 },
  contestEffects: { id: 'contestEffects', table: 'contesteffect', selection: 'appeal jam contesteffectflavortexts(where: { language: { name: { _eq: "en" } } }) { flavor_text } contesteffecteffecttexts(where: { language: { name: { _eq: "en" } } }) { effect }', pageSize: 100 },
  superContestEffects: { id: 'superContestEffects', table: 'supercontesteffect', selection: 'appeal supercontesteffectflavortexts(where: { language: { name: { _eq: "en" } } }) { flavor_text }', pageSize: 100 },
  contestCombos: { id: 'contestCombos', table: 'contestcombo', selection: 'first_move_id second_move_id', pageSize: 1_000 },
  superContestCombos: { id: 'superContestCombos', table: 'supercontestcombo', selection: 'first_move_id second_move_id', pageSize: 1_000 },
  moveContests: { id: 'moveContests', table: 'move', selection: 'name contest_type_id contest_effect_id super_contest_effect_id', pageSize: 2_000, where: '{ contest_type_id: { _is_null: false } }' },
};

export const PAGED_SOURCE_IDS = Object.keys(PAGED_QUERIES) as PagedSourceId[];

export interface PokeapiMeta {
  hash: string;
  deploy_date: string;
}

/** Everything the fetch stage writes into the source cache, with what the source manifest records. */
export type FetchedSources = FetchedAdapters & {
  paged: { [K in PagedSourceId]?: PagedResult<SourceRows[K] & { id: number }> };
  meta?: { value: PokeapiMeta; fetchedAt: string };
};

export interface FetchDeps {
  client: GraphqlClient;
  cache: SourceCache;
  /** Replaceable for tests. */
  fakes?: Fakes;
}

export async function fetchPagedSource<K extends PagedSourceId>(
  deps: FetchDeps,
  id: K,
): Promise<PagedResult<SourceRows[K] & { id: number }>> {
  return fetchPaged(deps.client, deps.cache, 'pokeapi', PAGED_QUERIES[id]);
}

export async function fetchMeta(deps: FetchDeps): Promise<{ value: PokeapiMeta; fetchedAt: string }> {
  const entry = await deps.cache.get('pokeapi', 'meta', POKEAPI_META_URL, null, () => deps.client.get(POKEAPI_META_URL));
  const parsed = JSON.parse(entry.body) as PokeapiMeta;
  return { value: { hash: parsed.hash, deploy_date: parsed.deploy_date }, fetchedAt: entry.fetchedAt };
}
