import { execFile } from 'node:child_process';
import type { ShowdownMod } from '../history/showdownSource';
import type { PkhexData } from '../history/pkhexSource';
import type { PkhexWildData } from '../history/pkhexWildSource';
import type { PretData } from '../history/pretSource';
import type { AlmarsData } from '../history/almarsSource';
import type { SerebiiData } from '../history/serebiiSource';
import type { BulbapediaData } from '../history/bulbapediaSource';
import type { XdCodeData } from '../history/xdCodeSource';
import type { ZaTextportData } from '../history/zaTextportSource';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { SourceCache } from './cache';
import { compareCodeUnits } from './hash';
import {
  fetchPaged,
  type GraphqlClient,
  type PagedQuery,
  type PagedResult,
} from './graphql';
import type {
  RawEvolutionChain, RawEvolutionRow, RawGameVersion, RawItemSupplement, RawLearnsetSupplement, RawLocation,
  RawAbilityPast, RawEfficacy, RawMachine, RawMoveChange, RawMoveValues, RawNamedRow, RawItemPrice, RawNature,RawPokemonTraits, RawStatPast, RawTypePast, RawPokedex, RawPokemonForm, RawPokemonSupplement, RawFormSprite, RawItemSprite, RawSprite, RawType, RawShadowMove,
} from './rawTypes';

const execFileAsync = promisify(execFile);

export const SOURCE_GROUPS = ['pokeapi', 'showdown', 'sprites', 'zatextport', 'pkhex', 'pkhexwild', 'xdcode', 'pret', 'almars', 'serebii', 'bulbapedia'] as const;
export type SourceGroup = (typeof SOURCE_GROUPS)[number];

export const POKEAPI_META_URL = 'https://pokeapi.co/api/v2/meta';
export const SPRITES_REPO_URL = 'https://github.com/PokeAPI/sprites.git';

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
  itemPrices: RawItemPrice;
  moves: RawNamedRow;
  abilities: RawNamedRow;
  moveValues: RawMoveValues;
  moveChanges: RawMoveChange;
  pokemonTraits: RawPokemonTraits;
  statPast: RawStatPast;
  typePast: RawTypePast;
  abilityPast: RawAbilityPast;
  efficacy: RawEfficacy;
  efficacyPast: RawEfficacy & { generation_id: number };
  shadowMoves: RawShadowMove;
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
  itemPrices: { id: 'itemPrices', table: 'itemprice', selection: 'item { name } versiongroup { name } purchase_price sell_price', pageSize: 2_000 },
  moves: { id: 'moves', table: 'move', selection: 'name', pageSize: 2_000 },
  abilities: { id: 'abilities', table: 'ability', selection: 'name', pageSize: 1_000 },
  moveValues: { id: 'moveValues', table: 'move', selection: MOVE_VALUES_SELECTION, pageSize: 2_000 },
  moveChanges: { id: 'moveChanges', table: 'movechange', selection: MOVE_CHANGE_SELECTION, pageSize: 2_000 },
  pokemonTraits: { id: 'pokemonTraits', table: 'pokemon', selection: POKEMON_TRAITS_SELECTION, pageSize: 500 },
  statPast: { id: 'statPast', table: 'pokemonstatpast', selection: STAT_PAST_SELECTION, pageSize: 2_000 },
  typePast: { id: 'typePast', table: 'pokemontypepast', selection: TYPE_PAST_SELECTION, pageSize: 1_000 },
  abilityPast: { id: 'abilityPast', table: 'pokemonabilitypast', selection: ABILITY_PAST_SELECTION, pageSize: 2_000 },
  efficacy: { id: 'efficacy', table: 'typeefficacy', selection: EFFICACY_SELECTION, pageSize: 1_000 },
  efficacyPast: { id: 'efficacyPast', table: 'typeefficacypast', selection: EFFICACY_PAST_SELECTION, pageSize: 500 },
  shadowMoves: { id: 'shadowMoves', table: 'move', selection: SHADOW_MOVE_SELECTION, pageSize: 100, where: '{ id: { _gt: 10000 } }' },
};

export const PAGED_SOURCE_IDS = Object.keys(PAGED_QUERIES) as PagedSourceId[];

export interface SpriteTree {
  /** Pinned PokeAPI/sprites commit. */
  commit: string;
  /** Every file path in the commit's tree, sorted by code unit. */
  files: string[];
}

export interface PokeapiMeta {
  hash: string;
  deploy_date: string;
}

/** Everything the fetch stage writes into the source cache, with what the source manifest records. */
export interface FetchedSources {
  paged: { [K in PagedSourceId]?: PagedResult<SourceRows[K] & { id: number }> };
  spriteTree?: { value: SpriteTree; fetchedAt: string };
  meta?: { value: PokeapiMeta; fetchedAt: string };
  showdown?: { value: ShowdownMod; fetchedAt: string };
  zaTextport?: { value: ZaTextportData; fetchedAt: string };
  pkhex?: { value: PkhexData; fetchedAt: string };
  pkhexWild?: { value: PkhexWildData; fetchedAt: string };
  xdCode?: { value: XdCodeData; fetchedAt: string };
  pret?: { value: PretData; fetchedAt: string };
  almars?: { value: AlmarsData; fetchedAt: string };
  serebii?: { value: SerebiiData; fetchedAt: string };
  bulbapedia?: { value: BulbapediaData; fetchedAt: string };
}

export interface FetchDeps {
  client: GraphqlClient;
  cache: SourceCache;
  /** Replaceable for tests. Resolves to the tree of the sprites repo's default branch. */
  fetchSpriteTree?: () => Promise<SpriteTree>;
  /** Replaceable for tests. Resolves to the pinned upstream Showdown mod. */
  fetchShowdownMod?: () => Promise<ShowdownMod>;
  /** Replaceable for tests. Resolves to the extract of the pinned za-textport commit. */
  fetchZaTextport?: () => Promise<ZaTextportData>;
  /** Replaceable for tests. Resolves to the extract of the pinned PKHeX commit. */
  fetchPkhex?: () => Promise<PkhexData>;
  /** Replaceable for tests. Resolves to the extract of the wild files of the pinned PKHeX commit. */
  fetchPkhexWild?: () => Promise<PkhexWildData>;
  /** Replaceable for tests. Resolves to the extract of the pinned Pokemon-XD-Code commit. */
  fetchXdCode?: () => Promise<XdCodeData>;
  /** Replaceable for tests. Resolves to the extract of the five pinned pret commits. */
  fetchPret?: () => Promise<PretData>;
  /** Replaceable for tests. Resolves to the extract of Almar's Guides' lists for Colosseum and XD. */
  fetchAlmars?: () => Promise<AlmarsData>;
  /** Replaceable for tests. Resolves to the extract of Serebii's Legends: Arceus move pages. */
  fetchSerebii?: () => Promise<SerebiiData>;
  /** Replaceable for tests. Resolves to the extract of the Bulbapedia pages in `BULBAPEDIA_PAGES`. */
  fetchBulbapedia?: () => Promise<BulbapediaData>;
}

/** Blobless, no-checkout, depth-1 clone plus `git ls-tree` (spec 9.1). No HEAD requests. */
export async function cloneSpriteTree(): Promise<SpriteTree> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-sprites-'));
  try {
    const git = async (...args: string[]) =>
      (await execFileAsync('git', args, { maxBuffer: 512 * 1024 * 1024 })).stdout;
    await git('clone', '--quiet', '--filter=blob:none', '--no-checkout', '--depth', '1', SPRITES_REPO_URL, dir);
    const commit = (await git('-C', dir, 'rev-parse', 'HEAD')).trim();
    const files = (await git('-C', dir, 'ls-tree', '-r', '--name-only', 'HEAD'))
      .split('\n')
      .filter(Boolean)
      .sort(compareCodeUnits);
    return { commit, files };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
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

export async function fetchSpriteTree(deps: FetchDeps): Promise<{ value: SpriteTree; fetchedAt: string }> {
  const load = deps.fetchSpriteTree ?? cloneSpriteTree;
  const entry = await deps.cache.get('sprites', 'tree', `git ls-tree ${SPRITES_REPO_URL} HEAD`, null, async () =>
    JSON.stringify(await load()),
  );
  return { value: JSON.parse(entry.body) as SpriteTree, fetchedAt: entry.fetchedAt };
}
