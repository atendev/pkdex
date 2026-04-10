const POKEAPI_GQL = 'https://graphql.pokeapi.co/v1beta2';

// ---- Core executor ----

export async function gql<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await fetch(POKEAPI_GQL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) throw new Error(`PokeAPI GraphQL error: ${res.status} ${res.statusText}`);

  const json = JSON.parse(await res.text()) as { data?: T; errors?: { message: string }[] };

  if (json.errors?.length) {
    throw new Error(`PokeAPI GraphQL errors:\n${json.errors.map(e => e.message).join('\n')}`);
  }

  if (!json.data) throw new Error('PokeAPI returned no data');

  return json.data;
}

// ---- Raw types (PokeAPI shape, pre-transform) ----

export interface RawPokemonSupplement {
  name: string;
  base_experience: number | null;
  height: number | null;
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
    pokemonspeciesflavortexts: {
      flavor_text: string;
      version: { name: string };
    }[];
    pokemonspeciesnames: {
      genus: string;
    }[];
  } | null;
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
  name: string;
  itemattributemaps: {
    itemattribute: { name: string };
  }[];
  itemcategory: {
    name: string;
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

// ---- Queries ----

const SPECIES_SUPPLEMENT_QUERY = `
  query SpeciesSupplements {
    pokemon(order_by: { id: asc }) {
      name
      base_experience
      height
      pokemonstats {
        base_stat
        effort
        stat { name }
      }
      pokemonspecy {
        name
        base_happiness
        growthrate {name}
        capture_rate
        hatch_counter
        evolution_chain_id
        pokemonegggroups {
          egggroup { name }
        }
        pokemonspeciesflavortexts(where:  {
           language:  {
              name:  {
                 _eq: "en"
              }
           }
        }) {
          flavor_text
          version {name}
        }
        pokemonspeciesnames(where:  {
           language:  {
              name:  {
                 _eq: "en"
              }
           }
        }){
          genus
        }
      }
    }
  }
`;

const EVOLUTION_CHAINS_QUERY = `
  query EvolutionChains {
    evolutionchain(order_by: { id: asc }) {
      id
      pokemonspecies(order_by: { order: asc }) {
        id
        name
        evolves_from_species_id
    pokemonevolutions {
          min_level
          min_happiness
          min_beauty
          min_affection
          needs_overworld_rain
          turn_upside_down
          time_of_day
          gender_id
          location_id
          relative_physical_stats
          item { name }
          held_item_id
          move { name }
          type { name }
          party_type_id
          evolutiontrigger { name }
        }
      }
    }
  }
`;

const ITEM_SUPPLEMENT_QUERY = `
  query ItemSupplements {
    item(order_by: { id: asc }) {
      name
      itemattributemaps {
        itemattribute { name }
      }
      itemcategory { name }
    }
  }
`;

const GAME_QUERY = `
query GameVersions {
  version {
    name
    versionnames(where:{language:  {
       name:  {
          _eq: "en"
       }
    }}){
      name
    }
    versiongroup {
      name
      order
      generation {
        id
      }
      versiongroupregions{
        region {
          name
        }
      }
    }
  }
}
`

// ---- Fetch helpers ----

export async function fetchSpeciesSupplements(): Promise<RawPokemonSupplement[]> {
  console.log('  fetching species supplements from PokeAPI...');
  const data = await gql<{ pokemon: RawPokemonSupplement[] }>(
    SPECIES_SUPPLEMENT_QUERY
  );
  return data.pokemon;
}

export async function fetchEvolutionChains(): Promise<RawEvolutionChain[]> {
  console.log('  fetching evolution chains from PokeAPI...');
  const data = await gql<{ evolutionchain: RawEvolutionChain[] }>(
    EVOLUTION_CHAINS_QUERY
  );
  return data.evolutionchain;
}

export async function fetchItemSupplements(): Promise<RawItemSupplement[]> {
  console.log('  fetching item supplements from PokeAPI...');
  const data = await gql<{ item: RawItemSupplement[] }>(
    ITEM_SUPPLEMENT_QUERY
  );
  return data.item;
}

export async function fetchGameVersions(): Promise<RawGameVersion[]> {
  console.log('  fetching game versions from PokeAPI...');
  const data = await gql<{ version: RawGameVersion[] }>(
    GAME_QUERY
  );
  return data.version;
}
