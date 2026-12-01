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

/**
 * Fetches every row of a PokeAPI GraphQL table, paging past the server's silent
 * 100,000-row cap with `order_by: {id: asc}` plus `limit`/`offset`.
 *
 * Reads `<table>_aggregate.count` first and throws if the fetched total differs
 * or if ids are not strictly increasing. Costs `ceil(count / pageSize) + 2` calls
 * at most against the 100 calls/hour/IP limit.
 *
 * @param table root table name, e.g. `pokemonmove`
 * @param selection fields to select besides `id`
 */
export async function gqlPaged<T extends { id: number }>(
  table: string,
  selection: string,
  opts: { pageSize?: number } = {},
): Promise<T[]> {
  const pageSize = opts.pageSize ?? 50_000;

  const { agg } = await gql<{ agg: { aggregate: { count: number } } }>(
    `query Count { agg: ${table}_aggregate { aggregate { count } } }`
  );
  const expected = agg.aggregate.count;

  const query = `
    query Page($limit: Int!, $offset: Int!) {
      rows: ${table}(order_by: { id: asc }, limit: $limit, offset: $offset) {
        id
        ${selection}
      }
    }
  `;

  const rows: T[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { rows: page } = await gql<{ rows: T[] }>(query, { limit: pageSize, offset });
    for (const row of page) rows.push(row);
    if (page.length < pageSize) break;
  }

  if (rows.length !== expected) {
    throw new Error(`${table}: fetched ${rows.length} rows but aggregate count is ${expected}`);
  }
  for (let i = 1; i < rows.length; i++) {
    if (rows[i]!.id <= rows[i - 1]!.id) {
      throw new Error(`${table}: ids not strictly increasing at index ${i} (${rows[i - 1]!.id} then ${rows[i]!.id})`);
    }
  }

  return rows;
}

// ---- Raw types (PokeAPI shape, pre-transform) ----

export interface RawPokemonSupplement {
  id: number;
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

// ---- Queries ----

const SPECIES_SUPPLEMENT_QUERY = `
  query SpeciesSupplements {
    pokemon(order_by: { id: asc }) {
      id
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

const LOCATION_QUERY = `
  query Locations {
    location(order_by: { id: asc }) {
      id
      name
      locationnames(where: { language: { name: { _eq: "en" } } }) {
        name
      }
      region { name }
      locationareas(order_by: { id: asc }) {
        name
        locationareanames(where: { language: { name: { _eq: "en" } } }) {
          name
        }
        encounters(
          where: {
            version: {
              name: { _in: ["red", "blue", "yellow", "gold", "silver", "crystal"] }
            }
          }
          order_by: [{ pokemon: { name: asc } }, { version: { name: asc } }]
        ) {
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
    }
  }
`

export const LEARNSET_SUPPLEMENT_SELECTION = `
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
`

const SPRITE_QUERY = `
query SpriteQuery {
  pokemon {
    name
    pokemonsprites {
      sprites
    }
  }
}
`

const POKEDEX_QUERY = `
query Pokedexes {
  pokedex {
    id
    name
    pokedexnames(where:  {
       language:  {
          name:  {
             _eq: "en"
          }
       }
    }) {
      name
    }
    is_main_series
    region {
      name
    }
    pokedexdescriptions (where:  {
      language:  {
         name:  {
            _eq: "en"
         }
      }
    }) {
      description
    }
    pokedexversiongroups {
      versiongroup {
        name
        generation {
          id
        }
        versions {
          name
        }
      }
    }
    pokemondexnumbers {
      pokedex_number
      pokemonspecy {
        name
        pokemonspeciesnames (where:  {
           language:  {
              name:  {
                 _eq: "en"
              }
           }
        }) {
          name
        }
      }
    }
  }
}`

// ---- Fetch helpers ----

export async function fetchSpeciesSupplements(): Promise<RawPokemonSupplement[]> {
  console.log('    fetching species supplements from PokeAPI...');
  const data = await gql<{ pokemon: RawPokemonSupplement[] }>(
    SPECIES_SUPPLEMENT_QUERY
  );
  return data.pokemon;
}

export async function fetchEvolutionChains(): Promise<RawEvolutionChain[]> {
  console.log('    fetching evolution chains from PokeAPI...');
  const data = await gql<{ evolutionchain: RawEvolutionChain[] }>(
    EVOLUTION_CHAINS_QUERY
  );
  return data.evolutionchain;
}

export async function fetchItemSupplements(): Promise<RawItemSupplement[]> {
  console.log('    fetching item supplements from PokeAPI...');
  const data = await gql<{ item: RawItemSupplement[] }>(
    ITEM_SUPPLEMENT_QUERY
  );
  return data.item;
}

export async function fetchGameVersions(): Promise<RawGameVersion[]> {
  console.log('    fetching game versions from PokeAPI...');
  const data = await gql<{ version: RawGameVersion[] }>(
    GAME_QUERY
  );
  return data.version;
}

export async function fetchLocations(): Promise<RawLocation[]> {
  console.log('    fetching locations from PokeAPI...');
  const data = await gql<{ location: RawLocation[] }>(LOCATION_QUERY);
  return data.location;
}

export async function fetchLearnsetSupplements(): Promise<RawLearnsetSupplement[]> {
  console.log('    fetching learnset supplements from PokeAPI...');
  return gqlPaged<RawLearnsetSupplement>('pokemonmove', LEARNSET_SUPPLEMENT_SELECTION);
}

export async function fetchSprites(): Promise<RawSprite[]> {
  console.log('    fetching sprites from PokeAPI...');
  const data = await gql<{ pokemon: RawSprite[] }>(
    SPRITE_QUERY
  );
  return data.pokemon;
}

export async function fetchPokedexes(): Promise<RawPokedex[]> {
  console.log('    fetching pokedexes from PokeAPI...');
  const data = await gql<{ pokedex: RawPokedex[] }>(
    POKEDEX_QUERY
  );
  return data.pokedex;
}
