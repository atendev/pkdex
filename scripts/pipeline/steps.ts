import { fileURLToPath } from 'node:url';
import { buildAbilities } from '@build/abilities';
import { buildEvolutions } from '@build/evolutions';
import { buildEncounters, CoverageTableSchema, partialVersions } from '@build/encounters';
import { buildItems } from '@build/items';
import { buildLearnsets } from '@build/learnsets';
import { buildMoves } from '@build/moves';
import { buildNatures } from '@build/natures';
import { buildTypes } from '@build/types';
import { buildPokedex } from '@build/pokedex';
import { buildPokemon } from '@build/pokemon';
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
      evolutions: bag.evolutions as TagInputs['evolutions'],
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
    outputs: ['species', 'formes', 'coreAbsences', 'coreNotes'],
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
      return { species: built.species, formes: built.formes, coreAbsences: built.absences, coreNotes: built.notes };
    },
  },
  { name: 'pokedexes', inputs: ['rawPokedexes'], outputs: ['pokedexes'], run: bag => ({ pokedexes: buildPokedex(bag.rawPokedexes as never) }) },
  {
    name: 'encounters',
    inputs: ['rawLocations', 'rawGames', 'formes'],
    outputs: ['games', 'locations', 'locationAreas', 'formeEncounters', 'encounterVocabulary', 'encounterFindings', 'countExtras', 'reviewOnChange'],
    async run(bag) {
      const coverage = CoverageTableSchema.parse(await loadJson('tables/encounter-coverage.json'));
      const built = buildEncounters({
        rawLocations: bag.rawLocations as never,
        rawGames: bag.rawGames as never,
        formeIds: new Set(Object.keys(bag.formes as object)),
        crosswalk: await loadRepoCrosswalk(),
        coverage,
      });
      return {
        games: built.games,
        locations: built.locations,
        locationAreas: built.locationAreas,
        formeEncounters: built.formeEncounters,
        encounterVocabulary: built.vocabulary,
        encounterFindings: built.findings,
        countExtras: Object.fromEntries(Object.entries(built.versionCounts).map(([version, n]) => [`encounters:${version}`, n])),
        reviewOnChange: partialVersions(coverage).map(version => `encounters:${version}`),
      };
    },
  },
  { name: 'evolutions', inputs: ['rawEvolutionChains'], outputs: ['evolutions'], run: bag => ({ evolutions: buildEvolutions(bag.rawEvolutionChains as never) }) },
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
  locationAreas: 'location-areas.json',
  locations: 'locations.json',
  formeEncounters: 'forme-encounters.json',
  moves: 'moves.json',
  natures: 'natures.json',
  pokedexes: 'pokedexes.json',
  pokemon: 'pokemon.json',
  species: 'species.json',
  formes: 'formes.json',
  sprites: 'sprites.json',
  types: 'types.json',
};
