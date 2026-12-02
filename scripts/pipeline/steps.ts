import { fileURLToPath } from 'node:url';
import { buildAbilities } from '@build/abilities';
import { buildEvolutions } from '@build/evolutions';
import { buildGames } from '@build/games';
import { buildItems } from '@build/items';
import { buildLearnsets } from '@build/learnsets';
import { buildLocations } from '@build/locations';
import { buildMoves } from '@build/moves';
import { buildNatures } from '@build/natures';
import { buildTypes } from '@build/types';
import { buildPokedex } from '@build/pokedex';
import { buildPokemon } from '@build/pokemon';
import { toId } from '../ids/toId.ts';
import { buildSpecies } from '@build/species';
import { loadCrosswalk } from '../ids/crosswalk';
import { loadExceptions } from './exceptions';
import { readFile } from 'node:fs/promises';
import { buildSprites } from '@build/sprites';
import { buildLearnsetSupplement, buildPokemonSupplement } from '@build/supplement';
import { PokemonTagBuilder } from '@build/tags/pokemonTags';
import { TagBuilder, type TagInputs } from '@build/tags/base';
import { TextRedactions } from './redactions';
import type { Step } from './runner';
import {
  fetchMeta, fetchPagedSource, fetchSpriteTree, type FetchDeps, type FetchedSources, type PagedSourceId,
} from './sources';

const repoPath = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const loadRepoCrosswalk = () => loadCrosswalk(repoPath('crosswalk/crosswalk.json'));
const loadRepoRedactions = () => TextRedactions.load(repoPath('exceptions'));

export interface SeedDef {
  /** Source group, for `--refresh <source>`. */
  source: 'pokeapi' | 'sprites';
  fetch(deps: FetchDeps, fetched: FetchedSources): Promise<unknown>;
}

const paged = (id: PagedSourceId): SeedDef => ({
  source: 'pokeapi',
  async fetch(deps, fetched) {
    const result = await fetchPagedSource(deps, id);
    (fetched.paged as Record<string, unknown>)[id] = result;
    return result.rows;
  },
});

/** Source data the transform steps read, by the name a step lists in `inputs`. */
export const SEEDS: Record<string, SeedDef> = {
  rawSpecies: paged('species'),
  rawEvolutionChains: paged('evolutionChains'),
  rawPokemonEvolutions: paged('pokemonEvolutions'),
  rawItems: paged('items'),
  rawGames: paged('games'),
  rawLocations: paged('locations'),
  rawLearnsets: paged('learnsets'),
  rawSprites: paged('sprites'),
  rawPokedexes: paged('pokedexes'),
  rawMachines: paged('machines'),
  rawPokemonForms: paged('pokemonForms'),
  rawTypes: paged('types'),
  rawNatures: paged('natures'),
  rawMoves: paged('moves'),
  rawAbilities: paged('abilities'),
  rawMeta: {
    source: 'pokeapi',
    async fetch(deps, fetched) {
      fetched.meta = await fetchMeta(deps);
      return fetched.meta.value;
    },
  },
  rawSpriteTree: {
    source: 'sprites',
    async fetch(deps, fetched) {
      fetched.spriteTree = await fetchSpriteTree(deps);
      return fetched.spriteTree.value;
    },
  },
};

export const SEED_NAMES: ReadonlySet<string> = new Set(Object.keys(SEEDS));

const repoFile = (path: string) => new URL(`../../${path}`, import.meta.url);
const loadJson = async (path: string) => JSON.parse(await readFile(repoFile(path), 'utf8'));

const tagStep = (name: string, builder: () => TagBuilder, inputs: string[], output: string): Step => ({
  name,
  inputs,
  outputs: [output],
  async run(bag) {
    const tagInputs: TagInputs = {
      pokemon: bag.pokemonSupplemented as TagInputs['pokemon'],
      evolutions: Object.fromEntries(
        Object.entries(bag.evolutions as Record<string, { species: string[] }>).map(([id, chain]) => [id, { allSpecies: chain.species }]),
      ) as unknown as TagInputs['evolutions'],
      items: bag.itemsBase as TagInputs['items'],
      itemSupplements: bag.rawItems as TagInputs['itemSupplements'],
    };
    return { [output]: await builder().run(tagInputs) };
  },
});

/**
 * The transform graph. Each step carries today's data through until a later ticket replaces it.
 * Declaration order breaks ties, so the run order is stable.
 */
export const STEPS: readonly Step[] = [
  { name: 'pokemon', inputs: [], outputs: ['pokemonBase'], run: async () => ({ pokemonBase: await buildPokemon() }) },
  {
    name: 'moves',
    inputs: ['rawMoves'],
    outputs: ['moves'],
    run: async bag => ({ moves: buildMoves(bag.rawMoves as never, await loadRepoCrosswalk(), await loadRepoRedactions()) }),
  },
  {
    name: 'abilities',
    inputs: ['rawAbilities'],
    outputs: ['abilities'],
    run: async bag => ({ abilities: buildAbilities(bag.rawAbilities as never, await loadRepoCrosswalk(), await loadRepoRedactions()) }),
  },
  { name: 'items', inputs: ['rawItems'], outputs: ['items'], run: async bag => ({ items: await buildItems(bag.rawItems as never) }) },
  { name: 'natures', inputs: [], outputs: ['natures'], run: async () => ({ natures: await buildNatures() }) },
  { name: 'types', inputs: [], outputs: ['types'], run: async () => ({ types: await buildTypes() }) },
  {
    name: 'species-formes',
    inputs: ['rawSpecies', 'rawPokemonForms', 'rawItems'],
    outputs: ['species', 'formes', 'coreAbsences', 'coreNotes', 'formResolutions'],
    async run(bag) {
      const built = await buildSpecies({
        pokemonRows: bag.rawSpecies as never,
        formRows: bag.rawPokemonForms as never,
        itemNames: (bag.rawItems as { name: string }[]).map(i => i.name),
        crosswalk: await loadCrosswalk(repoFile('crosswalk/crosswalk.json').pathname),
        kinds: await loadJson('tables/forme-kinds.json'),
        triggers: await loadJson('tables/forme-triggers.json'),
        fixedGenderExceptions: await loadExceptions('forme-fixed-gender', repoFile('exceptions').pathname),
      });
      return { species: built.species, formes: built.formes, coreAbsences: built.absences, coreNotes: built.notes, formResolutions: built.formResolutions };
    },
  },
  { name: 'games', inputs: ['rawGames'], outputs: ['games'], run: bag => ({ games: buildGames(bag.rawGames as never) }) },
  { name: 'pokedexes', inputs: ['rawPokedexes'], outputs: ['pokedexes'], run: bag => ({ pokedexes: buildPokedex(bag.rawPokedexes as never) }) },
  { name: 'locations', inputs: ['rawLocations'], outputs: ['locations'], run: bag => ({ locations: buildLocations(bag.rawLocations as never) }) },
  {
    name: 'evolutions',
    inputs: ['rawEvolutionChains', 'rawPokemonEvolutions', 'rawNatures', 'species', 'formes', 'formResolutions', 'items', 'moves', 'types', 'natures', 'abilities', 'rawLocations', 'rawGames'],
    outputs: ['evolutions', 'evolutionNotes'],
    async run(bag) {
      const keys = (name: string) => new Set(Object.keys(bag[name] as object));
      const built = buildEvolutions({
        rows: bag.rawPokemonEvolutions as never,
        chains: bag.rawEvolutionChains as never,
        natures: bag.rawNatures as never,
        crosswalk: await loadRepoCrosswalk(),
        formResolutions: bag.formResolutions as never,
        species: bag.species as never,
        formes: bag.formes as never,
        items: keys('items'),
        moves: keys('moves'),
        types: keys('types'),
        natureIds: keys('natures'),
        abilities: keys('abilities'),
        locations: new Set((bag.rawLocations as { name: string }[]).map(l => toId(l.name))),
        regions: new Set([...(bag.rawLocations as { region: { name: string } | null }[]).map(l => l.region?.name), ...(bag.rawGames as { versiongroupregions?: { region: { name: string } }[] }[]).flatMap(g => (g.versiongroupregions ?? []).map(r => r.region.name))].filter((r): r is string => !!r).map(toId)),
        implied: await loadJson('tables/evolution-implied-conditions.json'),
        rocks: await loadJson('tables/evolution-rocks.json'),
        formConditions: await loadJson('tables/evolution-form-conditions.json'),
      });
      return { evolutions: built.chains, evolutionNotes: built.notes };
    },
  },
  {
    name: 'pokemon-supplement',
    inputs: ['pokemonBase', 'rawSpecies'],
    outputs: ['pokemonSupplemented'],
    run: async bag => ({ pokemonSupplemented: await buildPokemonSupplement(bag.pokemonBase as never, bag.rawSpecies as never) }),
  },
  tagStep('pokemon-tags', () => new PokemonTagBuilder(), ['pokemonSupplemented', 'evolutions'], 'pokemon'),
  { name: 'learnsets', inputs: [], outputs: ['learnsetsBase'], run: async () => ({ learnsetsBase: await buildLearnsets() }) },
  {
    name: 'learnset-supplement',
    inputs: ['learnsetsBase', 'rawLearnsets'],
    outputs: ['learnsets'],
    run: async bag => ({ learnsets: await buildLearnsetSupplement(bag.learnsetsBase as never, bag.rawLearnsets as never) }),
  },
  { name: 'sprites', inputs: ['pokemon', 'rawSprites'], outputs: ['sprites'], run: bag => ({ sprites: buildSprites(bag.pokemon as never, bag.rawSprites as never) }) },
];

/** Outputs that may be empty until a later ticket fills them. */
export const EMPTY_ALLOWED: ReadonlySet<string> = new Set();

/** Output collections that become data files, with their file names. */
export const OUTPUT_FILES: Readonly<Record<string, string>> = {
  abilities: 'abilities.json',
  evolutions: 'evolutions.json',
  games: 'games.json',
  items: 'items.json',
  learnsets: 'learnsets.json',
  locations: 'locations.json',
  moves: 'moves.json',
  natures: 'natures.json',
  pokedexes: 'pokedexes.json',
  pokemon: 'pokemon.json',
  species: 'species.json',
  formes: 'formes.json',
  sprites: 'sprites.json',
  types: 'types.json',
};
