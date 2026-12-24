import { fileURLToPath } from 'node:url';
import { buildAbilities } from '@build/abilities';
import { buildEvolutions } from '@build/evolutions';
import { loadModPruning } from '@build/evolutionMods';
import { buildEncounters, CoverageTableSchema, partialVersions } from '@build/encounters';
import { buildItems } from '@build/items';
import { buildLearnsets, checkDlcGroups, checkMachineJoin } from '@build/learnsets';
import { crossCheckLearnsets, loadPkmnGen9, staleAllowlist } from '@build/learnsetCrossCheck';
import { buildMoves } from '@build/moves';
import { buildNatures } from '@build/natures';
import { buildEffortLevels } from '@build/effortLevels';
import { buildStatusConditions } from '@build/statusConditions';
import { buildTypes } from '@build/types';
import { buildPokedexes, CoverageTableSchema as PokedexCoverageTableSchema } from '@build/pokedex';
import { buildPokemon } from '@build/pokemon';
import { toId } from '../ids/toId.ts';
import { buildSpecies } from '@build/species';
import { buildHeldItemCoverage, HeldItemCoverageTableSchema } from '@build/heldItems';
import { loadCrosswalk } from '../ids/crosswalk';
import { loadExceptions } from './exceptions';
import { readFile } from 'node:fs/promises';
import { attachItemSprites, SpriteVocabularySchema, transformSprites } from '@build/sprites';
import { buildPokemonSupplement } from '@build/supplement';
import { Dex } from '@pkmn/dex';
import { buildFormesIndex } from '@build/indexes';
import { buildVersionGroups } from '@build/versionGroups';
import { buildGranularity } from '../history/versionGroupGranularity';
import { GranularityRecord } from '../history/granularity';
import { citedOverrides } from '../presence/rosters';
import { buildTags, TagTableSchema } from '@build/tags';
import { fetchShowdownSource, type ShowdownMod } from '../history/showdownSource';
import { resolveHistory, type HistoryValues } from '../history/compare';
import { buildTypeHistory } from '../history/typeOverlays';
import { loadBase } from '../history/base';
import type { Finding } from './report';
import { arceusReadings, checkArceusStyleValues, buildMoveHistory, championsModPp, pkmnMoveEffects, type MoveHistoryInput } from '../history/moveOverlays';
import { buildAbilityHistory } from '../history/abilityOverlays';
import { buildItemHistory } from '../history/itemOverlays';
import { compareBuyPrices, type BuySource } from '../history/itemPrices';
import { buildFormeHistory } from '../history/formeOverlays';
import { abilitiesMechanics, checkMechanics, mechanicStates, MechanicsTableSchema, type MechanicsTable } from '../checks/mechanics';
import { checkChampionsLearnsets, checkReleaseOrder } from '../checks/presence';
import { ArceusBagMapSchema } from '../presence/arceusBag';
import { buildPresence, DLC_BASE } from '../presence/build';
import { checkCoverageTable, coverageStates, PresenceCoverageTableSchema, type PresenceCoverageTable } from '../presence/coverage';
import { checkConflictEntries, checkConflicts, checkOverrideKeys, loadHistoryConflicts, pokeapiOverrides, type Comparison } from '../history/conflicts';
import { DeviceTableSchema, SimulatorDevices } from '../history/devices';
import { MoveTargets, TargetTableSchema } from '../history/targets';
import { historyGroups } from '../history/pokeapiRows';
import { readZaMod } from '../history/zaMod';
import { checkZaTextport, FormeMapSchema, ZA_TEXTPORT_NAME, ItemMapSchema as ZaItemMapSchema, ZaTextport } from '../history/zaTextport';
import { fetchZaTextportSource, type ZaTextportData } from '../history/zaTextportSource';
import { AbilityMapSchema, checkPkhex, FormeMapSchema as PkhexFormeMapSchema, Pkhex } from '../history/pkhex';
import { fetchPkhexSource, type PkhexData } from '../history/pkhexSource';
import { buildWildLevels } from '../history/pkhexWild';
import { fetchPkhexWildSource, type PkhexWildData } from '../history/pkhexWildSource';
import { AbilityMapSchema as XdAbilityMapSchema, checkXdCode, FormeMapSchema as XdFormeMapSchema, MoveMapSchema as XdMoveMapSchema, XdCode } from '../history/xdCode';
import { fetchXdCodeSource, type XdCodeData } from '../history/xdCodeSource';
import { ALMARS_NAME, Almars, AlmarsNamesSchema, checkAlmars } from '../history/almars';
import { fetchAlmarsSource, type AlmarsData } from '../history/almarsSource';
import { buildUndergroundZones } from '../history/undergroundZones';
import { buildWildZones, mergeWildZones } from '../history/wildZones';
import { buildDrops } from '../history/drops';
import { buildWildPlaces } from '../history/wildPlaces';
import { checkSerebii, checkSerebiiChampions, checkSerebiiChampionsAbilities, checkSerebiiCrit, checkSerebiiHeld, Serebii, SerebiiNamesSchema } from '../history/serebii';
import { fetchSerebiiSource, type SerebiiData } from '../history/serebiiSource';
import { buildBdspEncounters } from '../history/bdspEncounters';
import { fetchBulbapediaSource, type BulbapediaData } from '../history/bulbapediaSource';
import { materialPrices } from '../history/bulbapediaPrices';
import type { ShadowExtract, ShadowRushExtract } from '../history/bulbapediaShadow';
import type { ShadowPokemonRow } from '../history/bulbapediaShadowPokemon';
import { buildShadowPokemon } from '../build/shadowPokemon';
import { AbilityMapSchema as PretAbilityMapSchema, checkPret, FormeMapSchema as PretFormeMapSchema, ItemMapSchema as PretItemMapSchema, Pret } from '../history/pret';
import { fetchPretSource, type PretData } from '../history/pretSource';
import { PKMN_MODS } from '../history/mods';
import { createVerdict } from '../presence/sources';
import type { ModLearnsetTable } from '@build/championsMod';
import { TextRedactions } from './redactions';
import type { Forme } from '../schema/species.ts';
import type { RawGameVersion } from './rawTypes';
import type { Step } from './runner';
import {
  fetchMeta, fetchPagedSource, fetchSpriteTree, type FetchDeps, type FetchedSources, type PagedSourceId, type SourceGroup,
} from './sources';

const repoPath = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const loadRepoCrosswalk = () => loadCrosswalk(repoPath('crosswalk/crosswalk.json'));
const loadRepoRedactions = () => TextRedactions.load(repoPath('exceptions'));

export interface SeedDef {
  /** Source group, for `--refresh <source>`. */
  source: SourceGroup;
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
  rawFormSprites: paged('formSprites'),
  rawItemSprites: paged('itemSprites'),
  rawItemPrices: paged('itemPrices'),
  rawPokedexes: paged('pokedexes'),
  rawMachines: paged('machines'),
  rawPokemonForms: paged('pokemonForms'),
  rawTypes: paged('types'),
  rawNatures: paged('natures'),
  rawMoves: paged('moves'),
  rawAbilities: paged('abilities'),
  rawMoveValues: paged('moveValues'),
  rawMoveChanges: paged('moveChanges'),
  rawPokemonTraits: paged('pokemonTraits'),
  rawStatPast: paged('statPast'),
  rawTypePast: paged('typePast'),
  rawAbilityPast: paged('abilityPast'),
  rawEfficacy: paged('efficacy'),
  rawEfficacyPast: paged('efficacyPast'),
  rawShadowMoves: paged('shadowMoves'),
  rawMeta: {
    source: 'pokeapi',
    async fetch(deps, fetched) {
      fetched.meta = await fetchMeta(deps);
      return fetched.meta.value;
    },
  },
  rawShowdownMod: {
    source: 'showdown',
    async fetch(deps, fetched) {
      fetched.showdown = await fetchShowdownSource(deps);
      return fetched.showdown.value;
    },
  },
  rawZaTextport: {
    source: 'zatextport',
    async fetch(deps, fetched) {
      fetched.zaTextport = await fetchZaTextportSource(deps);
      return fetched.zaTextport.value;
    },
  },
  rawPkhex: {
    source: 'pkhex',
    async fetch(deps, fetched) {
      fetched.pkhex = await fetchPkhexSource(deps);
      return fetched.pkhex.value;
    },
  },
  rawPkhexWild: {
    source: 'pkhexwild',
    async fetch(deps, fetched) {
      fetched.pkhexWild = await fetchPkhexWildSource(deps);
      return fetched.pkhexWild.value;
    },
  },
  rawXdCode: {
    source: 'xdcode',
    async fetch(deps, fetched) {
      fetched.xdCode = await fetchXdCodeSource(deps);
      return fetched.xdCode.value;
    },
  },
  rawAlmars: {
    source: 'almars',
    async fetch(deps, fetched) {
      fetched.almars = await fetchAlmarsSource(deps);
      return fetched.almars.value;
    },
  },
  rawSerebii: {
    source: 'serebii',
    async fetch(deps, fetched) {
      fetched.serebii = await fetchSerebiiSource(deps);
      return fetched.serebii.value;
    },
  },
  rawBulbapedia: {
    source: 'bulbapedia',
    async fetch(deps, fetched) {
      fetched.bulbapedia = await fetchBulbapediaSource(deps);
      return fetched.bulbapedia.value;
    },
  },
  rawPret: {
    source: 'pret',
    async fetch(deps, fetched) {
      fetched.pret = await fetchPretSource(deps);
      return fetched.pret.value;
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

/** Almar's lists with the pkdex ids their names join to. */
const loadAlmars = async (raw: unknown, ids: ConstructorParameters<typeof Almars>[2]) => new Almars(raw as AlmarsData, AlmarsNamesSchema.parse(await loadJson('tables/almars-names.json')), ids);

/** Serebii's Legends: Arceus move pages with the pkdex ids their names join to. */
const loadSerebii = async (raw: unknown, moveIds: Iterable<string>) => new Serebii(raw as SerebiiData, SerebiiNamesSchema.parse(await loadJson('tables/serebii-names.json')), moveIds);

const loadSpriteVocabulary = async () => SpriteVocabularySchema.parse(await loadJson('tables/sprite-vocabulary.json'));

/**
 * The transform graph. Each step carries today's data through until a later ticket replaces it.
 * Declaration order breaks ties, so the run order is stable.
 */
export const STEPS: readonly Step[] = [
  { name: 'pokemon', inputs: [], outputs: ['pokemonBase'], run: async () => ({ pokemonBase: await buildPokemon() }) },
  {
    name: 'xd-code',
    inputs: ['rawXdCode'],
    outputs: ['xdCode'],
    async run(bag) {
      return {
        xdCode: new XdCode(
          bag.rawXdCode as XdCodeData,
          XdFormeMapSchema.parse(await loadJson('tables/xd-code-formes.json')),
          XdMoveMapSchema.parse(await loadJson('tables/xd-code-moves.json')),
          XdAbilityMapSchema.parse(await loadJson('tables/xd-code-abilities.json')),
        ),
      };
    },
  },
  {
    name: 'pret',
    inputs: ['rawPret'],
    outputs: ['pret'],
    async run(bag) {
      return { pret: new Pret(bag.rawPret as PretData, PretFormeMapSchema.parse(await loadJson('tables/pret-formes.json')), PretItemMapSchema.parse(await loadJson('tables/pret-items.json')), PretAbilityMapSchema.parse(await loadJson('tables/pret-abilities.json'))) };
    },
  },
  {
    name: 'moves',
    inputs: ['rawMoves', 'rawShadowMoves', 'rawMoveValues', 'xdCode', 'rawBulbapedia', 'rawAlmars'],
    outputs: ['moveSnapshots', 'shadowComparisons', 'shadowFindings'],
    async run(bag) {
      const comparisons: Comparison[] = [];
      const findings: Finding[] = [];
      const almars = await loadAlmars(bag.rawAlmars, { moves: [], items: [], formes: [] });
      const shadow = {
        findings,
        almars: almars.game('colosseum').shadowMoves,
        rush: (bag.rawBulbapedia as BulbapediaData).extracts['shadow-rush'] as ShadowRushExtract | undefined,
        rows: bag.rawShadowMoves as never,
        values: bag.rawMoveValues as never,
        targets: TargetTableSchema.parse(await loadJson('tables/pokeapi-move-targets.json')).entries,
        xd: bag.xdCode as XdCode,
        comparisons,
        bulbapedia: (bag.rawBulbapedia as BulbapediaData).extracts['shadow-moves'] as ShadowExtract | undefined,
      };
      return { moveSnapshots: buildMoves(bag.rawMoves as never, await loadRepoCrosswalk(), await loadRepoRedactions(), undefined, shadow), shadowComparisons: comparisons, shadowFindings: findings };
    },
  },
  {
    name: 'abilities',
    inputs: ['rawAbilities'],
    outputs: ['abilitySnapshots'],
    run: async bag => ({ abilitySnapshots: buildAbilities(bag.rawAbilities as never, await loadRepoCrosswalk(), await loadRepoRedactions()) }),
  },
  {
    name: 'items',
    inputs: ['rawItems', 'rawItemSprites', 'rawSpriteTree'],
    outputs: ['itemSnapshots', 'itemSpriteFindings'],
    async run(bag) {
      const built = await buildItems(bag.rawItems as never);
      const withSprites = attachItemSprites(built, bag.rawItemSprites as never, await loadSpriteVocabulary(), bag.rawSpriteTree as never);
      return { itemSnapshots: withSprites.items, itemSpriteFindings: withSprites.findings };
    },
  },
  {
    name: 'natures',
    inputs: ['rawNatures'],
    outputs: ['natures'],
    run: async bag => ({ natures: buildNatures(bag.rawNatures as never, await loadRepoCrosswalk()) }),
  },
  {
    name: 'status-conditions',
    inputs: ['rawBulbapedia', 'versionGroupSnapshots', 'typeSnapshots'],
    outputs: ['statusConditions'],
    run: bag => ({ statusConditions: buildStatusConditions(bag.rawBulbapedia as never, new Set(Object.keys(bag.versionGroupSnapshots as object)), new Set(Object.keys(bag.typeSnapshots as object))) }),
  },
  {
    name: 'effort-levels',
    inputs: ['rawBulbapedia', 'rawPkhex', 'itemSnapshots', 'versionGroupSnapshots'],
    outputs: ['effortLevels'],
    async run(bag) {
      return { effortLevels: buildEffortLevels(bag.rawBulbapedia as never, bag.rawPkhex as PkhexData, new Set(Object.keys(bag.itemSnapshots as object)), new Set(Object.keys(bag.versionGroupSnapshots as object))) };
    },
  },
  {
    name: 'types',
    inputs: ['rawTypes'],
    outputs: ['typeSnapshots'],
    run: async bag => ({ typeSnapshots: buildTypes(bag.rawTypes as never, await loadRepoCrosswalk()) }),
  },
  {
    name: 'species-formes',
    inputs: ['rawSpecies', 'rawPokemonForms', 'rawItems', 'rawGames', 'pret', 'rawAlmars', 'rawSerebii', 'rawBulbapedia', 'rawPkhex', 'moveSnapshots'],
    outputs: ['speciesBase', 'formesBase', 'coreAbsences', 'coreNotes', 'heldItemFindings', 'formResolution', 'formResolutions', 'formeSpriteRows', 'shadowPokemonFindings'],
    async run(bag) {
      const moves = bag.moveSnapshots as Record<string, { num?: number; type: string }>;
      const spellings = await loadAlmars(bag.rawAlmars, { moves: Object.keys(moves), items: [], formes: [] });
      const shadow = buildShadowPokemon({ rows: (bag.rawBulbapedia as BulbapediaData).extracts['shadow-pokemon'] as ShadowPokemonRow[], pkhex: (bag.rawPkhex as PkhexData).shadow, almars: bag.rawAlmars as AlmarsData, moves, moveId: key => spellings.moveId(key) });
      const built = await buildSpecies({
        pokemonRows: bag.rawSpecies as never,
        formRows: bag.rawPokemonForms as never,
        itemNames: (bag.rawItems as { name: string }[]).map(i => i.name),
        rawGames: bag.rawGames as never,
        pret: bag.pret as Pret,
        almars: await loadAlmars(bag.rawAlmars, { moves: [], items: [], formes: [] }),
        shadowPokemon: shadow.bySpecies,
        serebii: await loadSerebii(bag.rawSerebii, []),
        crosswalk: await loadCrosswalk(repoFile('crosswalk/crosswalk.json').pathname),
        kinds: await loadJson('tables/forme-kinds.json'),
        triggers: await loadJson('tables/forme-triggers.json'),
        fixedGenderExceptions: await loadExceptions('forme-fixed-gender', repoFile('exceptions').pathname),
      });
      return { speciesBase: built.species, formesBase: built.formes, coreAbsences: built.absences, coreNotes: built.notes, heldItemFindings: built.heldItemFindings, formResolution: built.formResolution, formResolutions: built.formResolutions, formeSpriteRows: built.formeSpriteRows, shadowPokemonFindings: shadow.findings };
    },
  },
  {
    name: 'pokedexes',
    inputs: ['rawPokedexes', 'rawGames', 'speciesBase'],
    outputs: ['pokedexes', 'pokedexIndex', 'speciesPokedexes', 'pokedexCoverage', 'pokedexNotes'],
    async run(bag) {
      const built = buildPokedexes({
        rows: bag.rawPokedexes as never,
        versionGroups: [...new Map((bag.rawGames as RawGameVersion[]).map(g => [g.versiongroup.name, {
          name: g.versiongroup.name, generation: g.versiongroup.generation.id, regions: g.versiongroup.versiongroupregions.map(r => r.region.name),
        }])).values()],
        species: bag.speciesBase as never,
        crosswalk: await loadRepoCrosswalk(),
        absent: await loadExceptions('absent-fields', repoFile('exceptions').pathname),
        numbering: await loadExceptions('pokedex-numbering', repoFile('exceptions').pathname),
        coverage: PokedexCoverageTableSchema.parse(await loadJson('tables/pokedex-coverage.json')).entries,
      });
      return { pokedexes: built.pokedexes, pokedexIndex: built.index, speciesPokedexes: built.speciesPokedexes, pokedexCoverage: built.versionGroups, pokedexNotes: built.notes };
    },
  },
  {
    name: 'mechanics-table',
    inputs: [],
    outputs: ['mechanicsTable'],
    run: async () => ({ mechanicsTable: MechanicsTableSchema.parse(await loadJson('tables/mechanics.json')) }),
  },
  {
    name: 'presence-coverage-table',
    inputs: [],
    outputs: ['presenceCoverageTable'],
    run: async () => ({ presenceCoverageTable: PresenceCoverageTableSchema.parse(await loadJson('tables/presence-coverage.json')) }),
  },
  {
    name: 'held-items',
    inputs: ['rawGames', 'formesBase', 'mechanicsTable'],
    outputs: ['heldItemCoverage', 'heldItemCoverageFindings'],
    async run(bag) {
      const rowsPerGame: Record<string, number> = {};
      for (const f of Object.values(bag.formesBase as Record<string, { heldItems?: { game: string }[] }>)) for (const h of f.heldItems ?? []) rowsPerGame[h.game] = (rowsPerGame[h.game] ?? 0) + 1;
      const built = buildHeldItemCoverage({
        table: HeldItemCoverageTableSchema.parse(await loadJson('tables/held-item-coverage.json')),
        rawGames: bag.rawGames as never,
        rowsPerGame,
        mechanics: bag.mechanicsTable as MechanicsTable,
      });
      return { heldItemCoverage: built.coverage, heldItemCoverageFindings: built.findings };
    },
  },
  {
    name: 'version-groups',
    inputs: ['rawGames', 'pokedexCoverage', 'mechanicsTable', 'presenceCoverageTable'],
    outputs: ['versionGroupSnapshots', 'generations', 'learnMethods', 'presenceCoverageFindings'],
    run: bag => {
      const built = buildVersionGroups(bag.rawGames as never, bag.pokedexCoverage as never, mechanicStates(bag.mechanicsTable as MechanicsTable), coverageStates(bag.presenceCoverageTable as PresenceCoverageTable));
      const findings = checkCoverageTable(bag.presenceCoverageTable as PresenceCoverageTable, Object.keys(built.versionGroups)).map(message => ({ severity: 'error' as const, check: 'presence-coverage', message }));
      const { versionGroups, ...rest } = built;
      return { ...rest, versionGroupSnapshots: versionGroups, presenceCoverageFindings: findings };
    },
  },
  {
    name: 'evolutions',
    inputs: ['rawEvolutionChains', 'rawPokemonEvolutions', 'rawNatures', 'speciesBase', 'formeSnapshots', 'formResolutions', 'itemSnapshots', 'moveSnapshots', 'typeSnapshots', 'natures', 'abilitySnapshots', 'rawLocations', 'rawGames'],
    outputs: ['evolutions', 'evolutionNotes'],
    async run(bag) {
      const keys = (name: string) => new Set(Object.keys(bag[name] as object));
      const built = buildEvolutions({
        rows: bag.rawPokemonEvolutions as never,
        chains: bag.rawEvolutionChains as never,
        natures: bag.rawNatures as never,
        crosswalk: await loadRepoCrosswalk(),
        formResolutions: bag.formResolutions as never,
        species: bag.speciesBase as never,
        formes: bag.formeSnapshots as never,
        items: keys('itemSnapshots'),
        moves: keys('moveSnapshots'),
        types: keys('typeSnapshots'),
        natureIds: keys('natures'),
        abilities: keys('abilitySnapshots'),
        locations: new Set((bag.rawLocations as { name: string }[]).map(l => toId(l.name))),
        regions: new Set([...(bag.rawLocations as { region: { name: string } | null }[]).map(l => l.region?.name), ...(bag.rawGames as { versiongroupregions?: { region: { name: string } }[] }[]).flatMap(g => (g.versiongroupregions ?? []).map(r => r.region.name))].filter((r): r is string => !!r).map(toId)),
        implied: await loadJson('tables/evolution-implied-conditions.json'),
        rocks: await loadJson('tables/evolution-rocks.json'),
        formConditions: await loadJson('tables/evolution-form-conditions.json'),
        sourceErrors: await loadExceptions('evolution-source-errors', repoFile('exceptions').pathname),
        modPruning: loadModPruning(),
        groupOrder: Object.fromEntries((bag.rawGames as { versiongroup: { name: string; order: number } }[]).map(g => [toId(g.versiongroup.name), g.versiongroup.order])),
      });
      return { evolutions: built.chains, evolutionNotes: built.notes };
    },
  },
  {
    name: 'bdsp-encounters',
    inputs: ['rawBulbapedia', 'rawPkhexWild', 'rawLocations', 'speciesSnapshots', 'presence'],
    outputs: ['bdspEncounters', 'bdspEncounterCounts', 'bdspEncounterFindings'],
    async run(bag) {
      const built = buildBdspEncounters({
        bulbapedia: bag.rawBulbapedia as BulbapediaData,
        areas: await loadJson('tables/bdsp-encounter-areas.json') as never,
        wild: bag.rawPkhexWild as PkhexWildData,
        species: bag.speciesSnapshots as never,
        roster: new Set((bag.presence as Record<string, { formes?: { present?: string[]; unknown?: string[] } }>)['brilliant-diamond-shining-pearl']?.formes?.present ?? []),
        areaNames: new Set((bag.rawLocations as { locationareas: { name: string }[] }[]).flatMap(l => l.locationareas.map(a => a.name))),
      });
      return { bdspEncounters: built.extra, bdspEncounterCounts: built.counts, bdspEncounterFindings: built.findings };
    },
  },
  {
    name: 'encounters',
    inputs: ['rawLocations', 'rawGames', 'formeSnapshots', 'heldItemCoverage', 'wildLevelCounts', 'wildPlaceCounts', 'bdspEncounters'],
    outputs: ['games', 'locations', 'locationAreas', 'formeEncounters', 'encounterVocabulary', 'encounterFindings', 'countExtras', 'reviewOnChange'],
    async run(bag) {
      const coverage = CoverageTableSchema.parse(await loadJson('tables/encounter-coverage.json'));
      const built = buildEncounters({
        rawLocations: bag.rawLocations as never,
        rawGames: bag.rawGames as never,
        formeIds: new Set(Object.keys(bag.formeSnapshots as object)),
        crosswalk: await loadRepoCrosswalk(),
        coverage,
        heldItemCoverage: bag.heldItemCoverage as never,
        wildLevelCounts: bag.wildLevelCounts as never,
        wildPlaceCounts: bag.wildPlaceCounts as never,
        extraEncounters: bag.bdspEncounters as never,
      });
      return {
        games: built.games,
        locations: built.locations,
        locationAreas: built.locationAreas,
        formeEncounters: built.formeEncounters,
        encounterVocabulary: built.vocabulary,
        encounterFindings: built.findings,
        countExtras: {
          ...Object.fromEntries(Object.entries(built.versionCounts).map(([version, n]) => [`encounters:${version}`, n])),
          ...Object.fromEntries(Object.entries(bag.wildLevelCounts as Record<string, number>).map(([version, n]) => [`wild-levels:${version}`, n])),
        },
        reviewOnChange: partialVersions(coverage).map(version => `encounters:${version}`),
      };
    },
  },
  {
    name: 'pokemon-supplement',
    inputs: ['pokemonBase', 'rawSpecies'],
    outputs: ['pokemonSupplemented'],
    run: async bag => ({ pokemonSupplemented: await buildPokemonSupplement(bag.pokemonBase as never, bag.rawSpecies as never) }),
  },
  { name: 'pokemon-final', inputs: ['pokemonSupplemented'], outputs: ['pokemon'], run: bag => ({ pokemon: bag.pokemonSupplemented }) },
  {
    name: 'species-tags',
    inputs: ['speciesBase', 'formesBase', 'evolutions', 'rawSpecies'],
    outputs: ['speciesSnapshots', 'tagFindings'],
    async run(bag) {
      const built = buildTags({
        species: bag.speciesBase as never,
        formes: bag.formesBase as never,
        chains: bag.evolutions as never,
        rows: bag.rawSpecies as never,
        paradoxAdditions: TagTableSchema.parse(await loadJson('tables/paradox-additions.json')),
        starterRoots: TagTableSchema.parse(await loadJson('tables/starter-roots.json')),
      });
      return { speciesSnapshots: built.species, tagFindings: built.findings };
    },
  },
  { name: 'formes-index', inputs: ['formes'], outputs: ['formesIndex'], run: bag => ({ formesIndex: buildFormesIndex(bag.formes as never) }) },
  {
    name: 'learnsets',
    inputs: ['formesBase', 'rawLearnsets', 'rawMachines', 'moveSnapshots', 'itemSnapshots', 'rawShowdownMod'],
    outputs: ['learnsets', 'machines', 'formeSnapshots', 'learnsetFindings', 'learnsetCrossCheck'],
    async run(bag) {
      const exceptionsDir = repoFile('exceptions').pathname;
      const keptRowExceptions = await loadExceptions('learnset-battle-only-rows', exceptionsDir);
      const allowlist = await loadExceptions('learnset-cross-check', exceptionsDir);
      const formesIn = bag.formesBase as Record<string, Forme>;
      const moveIds = new Set(Object.keys(bag.moveSnapshots as object));
      const championsVerdict = createVerdict({ za: readZaMod(bag.rawShowdownMod as ShowdownMod), shadowMoves: {} });
      const championsGroup = { id: 'champions', generation: 9 };
      const showdownIds = (records: Readonly<Record<string, { sourceIds: { showdown?: string } }>>) =>
        new Map(Object.entries(records).flatMap(([id, r]) => (r.sourceIds.showdown === undefined ? [] : [[r.sourceIds.showdown, id] as const])));
      const built = buildLearnsets({
        learnRows: bag.rawLearnsets as never,
        machineRows: bag.rawMachines as never,
        formes: formesIn,
        moveIds,
        itemIds: new Set(Object.keys(bag.itemSnapshots as object)),
        crosswalk: await loadRepoCrosswalk(),
        keptRowExceptions,
        championsMod: {
          table: PKMN_MODS.champions!.data.Learnsets as ModLearnsetTable,
          formeByShowdown: showdownIds(formesIn),
          moveByShowdown: showdownIds(bag.moveSnapshots as never),
          inGame: id => ['present', 'unobtainable'].includes(championsVerdict(championsGroup, 'formes', { id, ...(formesIn[id]!.sourceIds.showdown !== undefined ? { showdown: formesIn[id]!.sourceIds.showdown } : {}) })),
        },
      });
      const pkmn = await loadPkmnGen9(Dex, Object.keys(formesIn), moveIds);
      const cross = crossCheckLearnsets({ learnsets: built.learnsets, formes: formesIn, pkmn: pkmn.formes, allowlist });
      const findings = [
        ...built.findings,
        ...checkMachineJoin(built.learnsets, built.machines),
        ...checkDlcGroups(bag.rawLearnsets as never, bag.rawMachines as never, DLC_BASE),
        ...cross.findings,
        ...(pkmn.unknownMoves.size > 0 ? [{ severity: 'report' as const, check: 'learnset-cross-check', message: `${pkmn.unknownMoves.size} @pkmn Gen 9 move id(s) match no pkdex move and were skipped: ${[...pkmn.unknownMoves].sort().slice(0, 10).join(', ')}` }] : []),
        ...staleAllowlist('learnset-cross-check', allowlist),
        ...staleAllowlist('learnset-battle-only-rows', keptRowExceptions),
      ];
      return { learnsets: built.learnsets, machines: built.machines, formeSnapshots: built.formes, learnsetFindings: findings, learnsetCrossCheck: cross.report };
    },
  },
  {
    name: 'sprites',
    inputs: ['formeSnapshots', 'formeSpriteRows', 'rawSprites', 'rawFormSprites', 'itemSnapshots', 'rawSpriteTree', 'rawGames'],
    outputs: ['sprites', 'spriteFindings'],
    async run(bag) {
      const built = transformSprites({
        formes: bag.formeSnapshots as never,
        formeSpriteRows: bag.formeSpriteRows as never,
        rawSprites: bag.rawSprites as never,
        rawFormSprites: bag.rawFormSprites as never,
        items: bag.itemSnapshots as never,
        tree: bag.rawSpriteTree as never,
        rawGames: bag.rawGames as never,
        crosswalk: await loadRepoCrosswalk(),
        vocab: await loadSpriteVocabulary(),
        gaps: await loadExceptions('sprite-gaps', repoFile('exceptions').pathname),
      });
      return { sprites: built.sprites, spriteFindings: built.findings };
    },
  },
  {
    name: 'mechanics',
    inputs: ['mechanicsTable', 'rawGames', 'rawSpecies', 'rawStatPast', 'rawLearnsets', 'formeSnapshots', 'rawZaTextport', 'rawBulbapedia'],
    outputs: ['mechanicsFindings'],
    async run(bag) {
      return {
        mechanicsFindings: await checkMechanics({
          table: bag.mechanicsTable as MechanicsTable,
          rawGames: bag.rawGames as RawGameVersion[],
          pokemon: bag.rawSpecies as never,
          statPast: bag.rawStatPast as never,
          learnRows: bag.rawLearnsets as never,
          formes: bag.formeSnapshots as never,
          zat: new ZaTextport(bag.rawZaTextport as ZaTextportData, FormeMapSchema.parse(await loadJson('tables/za-textport-formes.json'))),
          bulbapedia: bag.rawBulbapedia as BulbapediaData,
        }),
      };
    },
  },
  {
    name: 'presence',
    inputs: ['versionGroupSnapshots', 'presenceCoverageTable', 'mechanicsTable', 'formeSnapshots', 'moveSnapshots', 'abilitySnapshots', 'itemSnapshots', 'rawItems', 'rawLearnsets', 'rawShowdownMod', 'rawPokemonForms', 'formResolutions', 'learnsets', 'rawPkhex', 'xdCode', 'rawBulbapedia'],
    outputs: ['presence', 'presenceCounts', 'presenceComparisons', 'presenceFindings', 'presenceDebutGroups'],
    async run(bag) {
      const built = buildPresence({
        versionGroups: bag.versionGroupSnapshots as never,
        coverage: coverageStates(bag.presenceCoverageTable as PresenceCoverageTable),
        abilitiesMechanic: abilitiesMechanics(bag.mechanicsTable as MechanicsTable),
        formes: bag.formeSnapshots as never,
        moves: bag.moveSnapshots as never,
        abilities: bag.abilitySnapshots as never,
        items: bag.itemSnapshots as never,
        rawItems: bag.rawItems as never,
        za: readZaMod(bag.rawShowdownMod as ShowdownMod),
        shadowMoves: (bag.xdCode as XdCode).shadowMoves(Object.values(bag.moveSnapshots as Record<string, { id: string; type?: string }>).filter(m => m.type === 'shadow').map(m => m.id)),
        shadowPage: (bag.rawBulbapedia as BulbapediaData).extracts['shadow-moves'] as ShadowExtract | undefined,
        exceptions: await loadExceptions('presence-unknown', repoFile('exceptions').pathname),
        learnRows: bag.rawLearnsets as never,
        formRows: bag.rawPokemonForms as never,
        formResolutions: bag.formResolutions as never,
        itemPkmnOnly: ((await loadJson('crosswalk/item-pkmn-only.json')) as { entries: { id: string }[] }).entries.map(e => e.id),
        conflicts: await loadHistoryConflicts(repoFile('exceptions').pathname),
        arceusBag: (bag.rawPkhex as PkhexData).arceusBag,
        arceusBagMap: ArceusBagMapSchema.parse(await loadJson('tables/pkhex-arceus-items.json')),
      });
      return { presence: built.presence, presenceCounts: built.counts, presenceComparisons: built.comparisons, presenceFindings: [...checkReleaseOrder(Object.keys(bag.versionGroupSnapshots as object)), ...checkChampionsLearnsets(built.presence.champions?.formes, bag.learnsets as never), ...built.findings], presenceDebutGroups: built.debutGroups };
    },
  },
  {
    name: 'za-textport',
    inputs: ['rawZaTextport', 'formeSnapshots', 'speciesSnapshots', 'abilitySnapshots', 'moveSnapshots', 'itemSnapshots', 'presence'],
    outputs: ['zaTextport', 'zaTextportFindings'],
    async run(bag) {
      const zat = new ZaTextport(bag.rawZaTextport as ZaTextportData, FormeMapSchema.parse(await loadJson('tables/za-textport-formes.json')), ZaItemMapSchema.parse(await loadJson('tables/za-textport-items.json')));
      const presence = bag.presence as Record<string, { formes?: { present: string[] }; moves?: { present: string[] } }>;
      const abilities = Object.values(bag.abilitySnapshots as Record<string, { num?: unknown }>);
      return {
        zaTextport: zat,
        zaTextportFindings: checkZaTextport({
          zat,
          formes: bag.formeSnapshots as never,
          species: bag.speciesSnapshots as never,
          roster: [...new Set(['legends-za', 'mega-dimension'].flatMap(group => presence[group]?.formes?.present ?? []))].sort(),
          moves: bag.moveSnapshots as never,
          moveRoster: presence['legends-za']?.moves?.present ?? [],
          abilityNumbers: new Set(abilities.flatMap(a => (typeof a.num === 'number' ? [a.num] : []))),
          items: new Set(Object.keys(bag.itemSnapshots as object)),
        }),
      };
    },
  },
  {
    name: 'pkhex',
    inputs: ['rawPkhex', 'formeSnapshots', 'speciesSnapshots', 'abilitySnapshots', 'presence'],
    outputs: ['pkhex', 'pkhexFindings'],
    async run(bag) {
      const pkhex = new Pkhex(bag.rawPkhex as PkhexData, PkhexFormeMapSchema.parse(await loadJson('tables/pkhex-formes.json')), AbilityMapSchema.parse(await loadJson('tables/pkhex-abilities.json')));
      return {
        pkhex,
        pkhexFindings: checkPkhex({
          pkhex,
          formes: bag.formeSnapshots as never,
          species: bag.speciesSnapshots as never,
          rosters: bag.presence as never,
          abilityIds: new Set(Object.keys(bag.abilitySnapshots as object)),
        }),
      };
    },
  },
  {
    name: 'pkhex-wild',
    inputs: ['rawPkhexWild', 'formeSnapshots', 'speciesSnapshots', 'presence'],
    outputs: ['formeWildLevels', 'wildLevelCounts', 'pkhexWildFindings'],
    async run(bag) {
      const built = buildWildLevels({
        data: bag.rawPkhexWild as PkhexWildData,
        pkhexMap: PkhexFormeMapSchema.parse(await loadJson('tables/pkhex-formes.json')),
        zaMap: FormeMapSchema.parse(await loadJson('tables/za-textport-formes.json')),
        formes: bag.formeSnapshots as never,
        species: bag.speciesSnapshots as never,
        rosters: bag.presence as never,
      });
      return { formeWildLevels: built.levels, wildLevelCounts: built.counts, pkhexWildFindings: built.findings };
    },
  },
  {
    name: 'wild-zones',
    inputs: ['rawSerebii', 'rawBulbapedia', 'rawPkhexWild', 'speciesSnapshots', 'presence'],
    outputs: ['formeWildZones', 'wildZoneCounts', 'wildZoneFindings'],
    async run(bag) {
      const built = buildWildZones({
        serebii: await loadSerebii(bag.rawSerebii, []),
        wild: bag.rawPkhexWild as PkhexWildData,
        species: bag.speciesSnapshots as never,
        rosters: bag.presence as never,
      });
      const underground = buildUndergroundZones({
        bulbapedia: bag.rawBulbapedia as BulbapediaData,
        wild: bag.rawPkhexWild as PkhexWildData,
        species: bag.speciesSnapshots as never,
        roster: new Set((bag.presence as Record<string, { formes?: { present?: string[] } }>)['brilliant-diamond-shining-pearl']?.formes?.present ?? []),
      });
      return {
        formeWildZones: mergeWildZones(built.zones, underground.zones),
        wildZoneCounts: { ...built.counts, ...underground.counts },
        wildZoneFindings: [...built.findings, ...underground.findings],
      };
    },
  },
  {
    name: 'drops',
    inputs: ['rawSerebii', 'itemSnapshots', 'speciesSnapshots', 'presence'],
    outputs: ['formeDrops', 'dropTiers', 'dropCounts', 'dropFindings'],
    async run(bag) {
      const built = buildDrops({
        serebii: await loadSerebii(bag.rawSerebii, []),
        species: bag.speciesSnapshots as never,
        itemIds: new Set(Object.keys(bag.itemSnapshots as object)),
        rosters: bag.presence as never,
      });
      return { formeDrops: built.drops, dropTiers: built.tiers, dropCounts: built.counts, dropFindings: built.findings };
    },
  },
  {
    name: 'wild-places',
    inputs: ['rawSerebii', 'rawPkhexWild', 'rawLocations', 'speciesSnapshots', 'presence'],
    outputs: ['formeWildPlaces', 'wildPlaceCounts', 'wildPlaceFindings'],
    async run(bag) {
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const built = buildWildPlaces({
        serebii: await loadSerebii(bag.rawSerebii, []),
        wild: bag.rawPkhexWild as PkhexWildData,
        pkhexMap: PkhexFormeMapSchema.parse(await loadJson('tables/pkhex-formes.json')),
        species: bag.speciesSnapshots as never,
        rosters: bag.presence as never,
        locations: new Set((bag.rawLocations as { name: string }[]).map(l => toId(l.name))),
        allows: key => conflicts.allows(key),
      });
      return { formeWildPlaces: built.places, wildPlaceCounts: built.counts, wildPlaceFindings: built.findings };
    },
  },
  {
    name: 'xd-code-check',
    inputs: ['xdCode', 'formeSnapshots', 'speciesSnapshots', 'moveSnapshots', 'abilitySnapshots'],
    outputs: ['xdCodeFindings'],
    run: async bag => {
      const moves = bag.moveSnapshots as Record<string, Parameters<typeof pkmnMoveEffects>[0]>;
      return {
        xdCodeFindings: checkXdCode({
          xd: bag.xdCode as XdCode,
          formes: bag.formeSnapshots as never,
          species: bag.speciesSnapshots as never,
          moves: moves as never,
          abilityIds: new Set(Object.keys(bag.abilitySnapshots as object)),
          gen3Effects: id => (moves[id] ? pkmnMoveEffects(moves[id]!, 3, 'xd') : undefined),
        }),
      };
    },
  },
  {
    name: 'almars-check',
    inputs: ['rawAlmars', 'xdCode', 'moves', 'items', 'formeSnapshots'],
    outputs: ['almarsFindings', 'almarsDisagreements'],
    async run(bag) {
      const moves = bag.moves as Record<string, never>;
      const items = bag.items as Record<string, unknown>;
      const formes = bag.formeSnapshots as Record<string, unknown>;
      const almars = await loadAlmars(bag.rawAlmars, { moves: Object.keys(moves), items: Object.keys(items), formes: Object.keys(formes) });
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const checked = checkAlmars({ almars, xd: bag.xdCode as XdCode, moves: moves as never, itemIds: new Set(Object.keys(items)), formeIds: new Set(Object.keys(formes)), allows: key => conflicts.allows(key) });
      return { almarsFindings: checked.findings, almarsDisagreements: checked.disagreements };
    },
  },
  {
    name: 'serebii-check',
    inputs: ['rawSerebii', 'pkhex', 'moves', 'presence', 'formeSnapshots', 'speciesSnapshots'],
    outputs: ['serebiiFindings', 'serebiiDisagreements'],
    async run(bag) {
      const moves = bag.moves as Record<string, never>;
      const serebii = await loadSerebii(bag.rawSerebii, Object.keys(moves));
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const roster = (bag.presence as Record<string, { moves?: { present?: readonly string[]; unknown?: readonly string[] } }>)['legends-arceus']?.moves;
      const checked = checkSerebii({
        serebii, moves: moves as never, roster: new Set([...(roster?.present ?? []), ...(roster?.unknown ?? [])]),
        pkhexPp: num => (bag.pkhex as Pkhex).arceusPp(num), allows: key => conflicts.allows(key),
      });
      const held = checkSerebiiHeld({ serebii, formes: bag.formeSnapshots as never, species: bag.speciesSnapshots as never, presence: bag.presence as never });
      const swsh = (bag.presence as Record<string, { moves?: { present?: readonly string[]; unknown?: readonly string[] } }>)['sword-shield']?.moves;
      const crit = checkSerebiiCrit({
        serebii, moves: moves as never, swshRoster: new Set([...(swsh?.present ?? []), ...(swsh?.unknown ?? [])]),
        swshCritRatio: id => (pkmnMoveEffects(moves[id] as never, 8, 'sword-shield') as { critRatio?: number } | undefined)?.critRatio,
      });
      const championsMoves = (bag.presence as Record<string, { moves?: { present?: readonly string[]; unknown?: readonly string[] } }>).champions?.moves;
      const champions = checkSerebiiChampions({
        serebii, moves: moves as never, roster: new Set([...(championsMoves?.present ?? []), ...(championsMoves?.unknown ?? [])]),
        modPp: id => championsModPp((moves[id] as { sourceIds?: { showdown?: string } } | undefined)?.sourceIds?.showdown),
        gen9Pp: id => { const showdown = (moves[id] as { sourceIds?: { showdown?: string } } | undefined)?.sourceIds?.showdown; return showdown === undefined ? undefined : loadBase(9).move(showdown)?.pp; },
        allows: key => conflicts.allows(key),
      });
      const championsReport: Finding = {
        severity: 'report', check: 'serebii:champions',
        message: `Champions PP: ${champions.verified} of ${serebii.data.champions.moves.length} listed moves equal the mod's rule, ${champions.changed} differ from Generation 9; the updated attacks page has ${champions.updatedChanged} of ${serebii.data.champions.updated.length} changed; not listed, rule value used: ${champions.unlisted.join(', ') || 'none'}`,
      };
      const abilities = checkSerebiiChampionsAbilities({
        serebii, formes: bag.formeSnapshots as never, presence: (bag.presence as Record<string, never>).champions, allows: key => conflicts.allows(key),
      });
      const abilitiesReport: Finding = {
        severity: 'report', check: 'serebii:champions-abilities',
        message: `Champions abilities: the ${serebii.data.champions.species.length} species pages list ${abilities.union} distinct abilities; pkdex reads ${abilities.present} present and ${abilities.unknown} unknown for Champions; ${abilities.speciesEqual} of ${serebii.data.champions.species.length} species have the same ability set in pkdex's formes`,
      };
      return { serebiiFindings: [...checked.findings, ...held, ...crit.findings, ...champions.findings, championsReport, ...abilities.findings, abilitiesReport], serebiiDisagreements: [...checked.disagreements.map(d => ({ ...d })), ...champions.disagreements.map(d => ({ group: 'champions', ...d }))] };
    },
  },
  {
    name: 'pret-check',
    inputs: ['pret', 'pkhex', 'formeSnapshots', 'speciesSnapshots', 'itemSnapshots', 'formesBase'],
    outputs: ['pretFindings', 'pretComparisons', 'pretCompared'],
    run: async bag => {
      const checked = checkPret({
        pret: bag.pret as Pret,
        pkhex: bag.pkhex as Pkhex,
        formes: bag.formeSnapshots as never,
        species: bag.speciesSnapshots as never,
        itemIds: new Set(Object.keys(bag.itemSnapshots as object)),
        held: bag.formesBase as never,
      });
      return { pretFindings: checked.findings, pretComparisons: checked.comparisons, pretCompared: checked.compared };
    },
  },
  {
    name: 'history',
    inputs: ['rawGames', 'rawSpecies', 'rawMoveValues', 'rawMoveChanges', 'rawPokemonTraits', 'rawStatPast', 'rawTypePast', 'rawAbilityPast', 'rawEfficacy', 'rawEfficacyPast', 'rawShowdownMod', 'zaTextport', 'pkhex', 'xdCode', 'presence', 'mechanicsTable', 'moveSnapshots', 'formeSnapshots', 'speciesSnapshots', 'typeSnapshots', 'abilitySnapshots', 'presenceComparisons', 'shadowComparisons', 'pretComparisons', 'rawAlmars', 'pret'],
    outputs: ['history', 'historyGranularity', 'historyFindings'],
    async run(bag) {
      const devices = new SimulatorDevices(DeviceTableSchema.parse(await loadJson('tables/simulator-devices.json')).entries);
      const targets = new MoveTargets(TargetTableSchema.parse(await loadJson('tables/pokeapi-move-targets.json')).entries);
      const games = bag.rawGames as RawGameVersion[];
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const built = resolveHistory({
        games,
        overrides: pokeapiOverrides(conflicts, historyGroups(games)),
        moves: bag.moveSnapshots as never,
        formes: bag.formeSnapshots as never,
        species: bag.speciesSnapshots as never,
        types: bag.typeSnapshots as never,
        abilities: bag.abilitySnapshots as never,
        pokeapi: {
          pokemon: bag.rawSpecies as never,
          moveValues: bag.rawMoveValues as never,
          moveChanges: bag.rawMoveChanges as never,
          pokemonTraits: bag.rawPokemonTraits as never,
          statPast: bag.rawStatPast as never,
          typePast: bag.rawTypePast as never,
          abilityPast: bag.rawAbilityPast as never,
          efficacy: bag.rawEfficacy as never,
          efficacyPast: bag.rawEfficacyPast as never,
        },
        za: readZaMod(bag.rawShowdownMod as ShowdownMod),
        zat: bag.zaTextport as ZaTextport,
        pkhex: bag.pkhex as Pkhex,
        xd: bag.xdCode as XdCode,
        almars: await loadAlmars(bag.rawAlmars, { moves: [], items: [], formes: [] }),
        pret: bag.pret as Pret,
        rosters: bag.presence as never,
        mechanics: mechanicStates(bag.mechanicsTable as MechanicsTable),
        devices,
        targets,
      });
      const findings = [
        ...checkConflictEntries(conflicts, new Set(historyGroups(games).keys())),
        ...checkOverrideKeys(conflicts, historyGroups(games)),
        ...checkConflicts([...built.comparisons, ...(bag.presenceComparisons as Comparison[]), ...(bag.shadowComparisons as Comparison[]), ...(bag.pretComparisons as Comparison[])], conflicts),
        ...devices.findings(),
        ...targets.findings(),
      ];
      return { history: built.values, historyGranularity: built.granularity, historyFindings: findings };
    },
  },
  {
    name: 'version-group-granularity',
    inputs: ['versionGroupSnapshots', 'historyGranularity', 'moveHistoryGranularity', 'formeSnapshots', 'moveSnapshots', 'abilitySnapshots', 'itemSnapshots', 'rawItemPrices', 'rawShowdownMod', 'presenceCoverageTable', 'mechanicsTable', 'presenceDebutGroups', 'zaTextport', 'rawAlmars'],
    outputs: ['versionGroups'],
    async run(bag) {
      const exceptions = await loadExceptions('presence-unknown', repoFile('exceptions').pathname);
      const groups = new Set(Object.keys(bag.versionGroupSnapshots as object));
      return {
        versionGroups: buildGranularity({
          versionGroups: bag.versionGroupSnapshots as never,
          resolved: bag.historyGranularity as GranularityRecord,
          moveHistory: bag.moveHistoryGranularity as GranularityRecord,
          formes: bag.formeSnapshots as never,
          moves: bag.moveSnapshots as never,
          abilities: bag.abilitySnapshots as never,
          items: bag.itemSnapshots as never,
          priceRows: bag.rawItemPrices as never,
          buyPriceGroups: buyPriceSources(bag.zaTextport as ZaTextport, await loadAlmars(bag.rawAlmars, { moves: [], items: [], formes: [] })).flatMap(source => source.groups),
          za: readZaMod(bag.rawShowdownMod as ShowdownMod),
          coverage: coverageStates(bag.presenceCoverageTable as PresenceCoverageTable),
          abilitiesMechanic: abilitiesMechanics(bag.mechanicsTable as MechanicsTable),
          debutGroups: bag.presenceDebutGroups as string[],
          // A malformed key is reported by the presence step.
          citedExceptions: citedOverrides(exceptions.entries().map(e => e.key), groups),
        }),
      };
    },
  },
  {
    name: 'formes-history',
    inputs: ['formeSnapshots', 'speciesSnapshots', 'history', 'versionGroups', 'presence', 'rawSpecies', 'rawStatPast', 'zaTextport', 'pkhex', 'xdCode', 'pret', 'rawAlmars'],
    outputs: ['formes', 'species'],
    async run(bag) {
      return buildFormeHistory({
        formes: bag.formeSnapshots as never,
        species: bag.speciesSnapshots as never,
        groups: bag.versionGroups as never,
        rosters: bag.presence as never,
        forme: (bag.history as HistoryValues).forme,
        speciesValues: (bag.history as HistoryValues).species,
        pokemon: bag.rawSpecies as never,
        statPast: bag.rawStatPast as never,
        zat: bag.zaTextport as ZaTextport,
        pkhex: bag.pkhex as Pkhex,
        xd: bag.xdCode as XdCode,
        pret: bag.pret as Pret,
        almars: await loadAlmars(bag.rawAlmars, { moves: [], items: [], formes: [] }),
        unreleasedHidden: await loadExceptions('unreleased-hidden', repoFile('exceptions').pathname),
      });
    },
  },
  {
    name: 'types-history',
    inputs: ['typeSnapshots', 'history', 'versionGroups'],
    outputs: ['types'],
    run: bag => ({ types: buildTypeHistory(bag.typeSnapshots as never, (bag.history as HistoryValues).type, bag.versionGroups as never) }),
  },
  {
    name: 'moves-history',
    inputs: ['moveSnapshots', 'history', 'versionGroupSnapshots', 'presence', 'zaTextport', 'xdCode', 'rawSerebii', 'rawBulbapedia', 'pkhex'],
    outputs: ['moves', 'arceusEffectFindings', 'moveHistoryGranularity'],
    async run(bag) {
      const redactions = await loadRepoRedactions();
      const moves = bag.moveSnapshots as MoveHistoryInput['moves'];
      const versionGroups = bag.versionGroupSnapshots as Record<string, { generation: number }>;
      const granularity = new GranularityRecord();
      const serebii = await loadSerebii(bag.rawSerebii, Object.keys(moves));
      const bulbapedia = bag.rawBulbapedia as BulbapediaData;
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const vetoes: Record<'agreed' | 'alone' | 'vetoed', string[]> = { agreed: [], alone: [], vetoed: [] };
      const omitted: string[] = [];
      const history = buildMoveHistory({
        moves,
        groups: Object.keys(versionGroups),
        rosters: bag.presence as MoveHistoryInput['rosters'],
        resolved: (bag.history as HistoryValues).move,
        effects: (id, group) => pkmnMoveEffects(moves[id]!, versionGroups[group]!.generation, group),
        redacted: (id, field) => (field === 'effect' || field === 'shortEffect') && redactions.text('move', id, field, field) === undefined,
        zat: bag.zaTextport as ZaTextport,
        xd: bag.xdCode as XdCode,
        serebii,
        pkhex: bag.pkhex as Pkhex,
        bulbapedia,
        onArceusVeto: (id, field, veto) => vetoes[veto].push(`${id}:${field}`),
        onArceusStyleOmitted: (id, value) => omitted.push(`${id}:${value}`),
        onOwnValue: (field, group) => granularity.note(`move.${field}`, group),
      });
      const vetoFindings: Finding[] = Object.entries(vetoes).filter(([, values]) => values.length > 0).map(([veto, values]) => ({
        severity: 'report', check: `arceus-effects:${veto}`, message: values.sort().join(', '),
      }));
      return {
        arceusEffectFindings: [...checkConflicts(arceusReadings(serebii, bulbapedia, Object.keys(moves)).comparisons, conflicts), ...vetoFindings,
          ...(omitted.length > 0 ? [{ severity: 'report' as const, check: 'arceus-effects:style-omitted', message: omitted.sort().join(', ') }] : []),
          ...checkArceusStyleValues(history)],
        moves: history,
        moveHistoryGranularity: granularity,
      };
    },
  },
  {
    name: 'abilities-history',
    inputs: ['abilitySnapshots', 'versionGroups', 'presence'],
    outputs: ['abilities'],
    run: async bag => ({ abilities: buildAbilityHistory(bag.abilitySnapshots as never, bag.versionGroups as never, bag.presence as never, await loadRepoRedactions()) }),
  },
  {
    name: 'items-history',
    inputs: ['itemSnapshots', 'versionGroups', 'presence', 'moveSnapshots', 'rawItemPrices', 'zaTextport', 'rawAlmars', 'rawBulbapedia'],
    outputs: ['items', 'itemPriceFindings'],
    async run(bag) {
      const almars = await loadAlmars(bag.rawAlmars, { moves: [], items: Object.keys(bag.itemSnapshots as object), formes: [] });
      const sources = buyPriceSources(bag.zaTextport as ZaTextport, almars);
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      return {
        items: buildItemHistory(bag.itemSnapshots as never, bag.versionGroups as never, bag.presence as never, bag.moveSnapshots as never, bag.rawItemPrices as never, await loadRepoRedactions(), sources, materialPrices(bag.rawBulbapedia as BulbapediaData)),
        itemPriceFindings: checkConflicts(compareBuyPrices(bag.itemSnapshots as never, bag.versionGroups as never, bag.rawItemPrices as never, sources), conflicts),
      };
    },
  },
];

/** The raw tables that price items, each for the version groups it describes. */
function buyPriceSources(zat: ZaTextport, almars: Almars): BuySource[] {
  return [
    { name: ZA_TEXTPORT_NAME, groups: ['legends-za', 'mega-dimension'], buy: itemId => zat.buyPrice(itemId) },
    // Almar's lists are community compiled: they fill the groups no other source prices, and never override a PokeAPI buy price.
    { name: ALMARS_NAME, groups: ['colosseum', 'xd'], fillOnly: true, buy: (itemId, group) => almars.buyPrice(itemId, group) },
  ];
}

/** Outputs that may be empty until a later ticket fills them. */
export const EMPTY_ALLOWED: ReadonlySet<string> = new Set();

/** Output collections that become data files, with their file names. */
export const OUTPUT_FILES: Readonly<Record<string, string>> = {
  abilities: 'abilities.json',
  evolutions: 'evolutions.json',
  games: 'games.json',
  items: 'items.json',
  learnsets: 'learnsets.json',
  machines: 'machines.json',
  locationAreas: 'location-areas.json',
  locations: 'locations.json',
  formeEncounters: 'forme-encounters.json',
  formeWildLevels: 'forme-wild-levels.json',
  formeWildZones: 'forme-wild-zones.json',
  formeWildPlaces: 'forme-wild-places.json',
  formeDrops: 'forme-drops.json',
  dropTiers: 'drop-tiers.json',
  moves: 'moves.json',
  natures: 'natures.json',
  pokedexes: 'pokedexes.json',
  speciesPokedexes: 'species-pokedexes.json',
  pokedexCoverage: 'pokedex-coverage.json',
  pokemon: 'pokemon.json',
  presence: 'presence/',
  species: 'species.json',
  formes: 'formes.json',
  sprites: 'sprites/',
  types: 'types.json',
  versionGroups: 'version-groups.json',
  generations: 'generations.json',
  learnMethods: 'learn-methods.json',
  statusConditions: 'status-conditions.json',
  effortLevels: 'effort-levels.json',
};
