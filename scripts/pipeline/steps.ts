import { fileURLToPath } from 'node:url';
import { buildAbilities } from '@build/abilities';
import { buildCap } from '../build/cap';
import { buildCompetitive } from '../build/competitive';
import { buildRandomBattles } from '../build/randomBattles';
import { buildSpecial } from '../build/special';
import { buildEvolutions } from '@build/evolutions';
import { loadModPruning } from '@build/evolutionMods';
import { buildEncounters, CoverageTableSchema, OWN_LOCATIONS, partialVersions } from '@build/encounters';
import { buildItems } from '@build/items';
import type { TowerInput } from '@build/towerValues';
import { zaFormes, type ZaTrainerInput } from '@build/zaTrainers';
import { AlphaRowsSchema, buildExtraLearnsets, movesByNumber } from '@build/extraLearnsets';
import { buildLearnsets, checkDlcGroups, checkMachineJoin } from '@build/learnsets';
import { crossCheckLearnsets, loadPkmnGen9, staleAllowlist } from '@build/learnsetCrossCheck';
import { buildMoves } from '@build/moves';
import { buildNatures } from '@build/natures';
import { buildEffortLevels } from '@build/effortLevels';
import { buildConquest } from '@build/conquest';
import { buildStatusConditions } from '@build/statusConditions';
import { addReversions, addStatusCures } from '@build/statusMoves';
import { buildContests } from '@build/contests';
import { buildCooking, checkPkhexDonutBerries } from '@build/cooking';
import { buildEateries } from '@build/eateries';
import { buildSideFeatures, pelagoVisitors } from '@build/sideFeatures';
import { buildAliases } from './aliases';
import { buildTrainers, trainerContext, type TrainerFacilities } from '@build/trainerBattles';
import { buildBattleFacilities, facilityNames, type FacilityFileTable } from '@build/battleFacilities';
import type { TrainerCoverageTable, TrainerIds } from '@build/trainers';
import { buildPlaces, type PlaceTables } from '@build/places';
import { buildStatRules } from '@build/statRules';
import { buildBattleRules } from '@build/battleRules';
import { buildBerries, buildFarmHarvests } from '@build/berries';
import { checkPretBerries, checkPretContests } from '../history/pretContests';
import { PRET_TABLES } from '../history/pretSource';
import yieldCorrections from '../../tables/berry-yield-corrections.json';
import { buildTypes } from '@build/types';
import { buildPokedexes, CoverageTableSchema as PokedexCoverageTableSchema } from '@build/pokedex';
import { toId } from '../ids/toId.ts';
import { pkhexLocationsByGame } from '../build/pkhexLocations';
import { buildChampionsGifts } from '../build/championsGifts';
import { buildEventGifts, eventFormeOf } from '../build/eventGifts';
import { buildRaids, RAID_APPEARANCES } from '../build/raids';
import { buildSpecialEncounters } from '../build/specialEncounters';
import { mergeChampionsGifts } from '../history/serebiiGiftsSource';
import { squash } from '../history/almarsSource';
import type { RawLocation } from './rawTypes';
import { pokeathlonByForm } from '@build/pokeathlon';
import { buildSpecies, type KindTable } from '@build/species';
import { buildHeldItemCoverage, HeldItemCoverageTableSchema } from '@build/heldItems';
import { loadCrosswalk } from '../ids/crosswalk';
import { loadExceptions } from './exceptions';
import { readFile } from 'node:fs/promises';
import { attachItemSprites, SpriteVocabularySchema, transformSprites } from '@build/sprites';
import { Dex } from '@pkmn/dex';
import { buildFormesIndex } from '@build/indexes';
import { buildVersionGroups } from '@build/versionGroups';
import { buildGranularity } from '../history/versionGroupGranularity';
import { citedOverrides } from '../presence/rosters';
import { buildTags, TagTableSchema } from '@build/tags';
import { resolveHistory } from '../history/compare';
import { buildTypeHistory } from '../history/typeOverlays';
import { loadBase } from '../history/base';
import type { Finding } from './report';
import { checkArceusStyleValues, buildMoveHistory } from '../history/moveOverlays';
import { championsModPp, pkmnMoveEffects } from '../history/settleMoves';
import { buildAbilityHistory } from '../history/abilityOverlays';
import { addNameHistory } from '../history/nameOverlays';
import { buildItemHistory } from '../history/itemOverlays';
import type { BuySource, PriceSources } from '../history/settlePrices';
import { buildFormeHistory } from '../history/formeOverlays';
import { abilitiesMechanics, checkMechanics, mechanicStates, MechanicsTableSchema } from '../checks/mechanics';
import { checkChampionsLearnsets, checkReleaseOrder } from '../checks/presence';
import { ArceusBagMapSchema } from '../presence/arceusBag';
import { buildPresence, DLC_BASE } from '../presence/build';
import { checkCoverageTable, coverageStates, PresenceCoverageTableSchema } from '../presence/coverage';
import { checkConflictEntries, checkConflicts, checkOverrideKeys, loadHistoryConflicts, pokeapiOverrides, type Comparison } from '../history/conflicts';
import { DeviceTableSchema, SimulatorDevices } from '../history/devices';
import { MoveTargets, TargetTableSchema } from '../history/targets';
import { historyGroups } from '../history/pokeapiRows';
import { readZaMod } from '../history/zaMod';
import { checkZaBaseExperience, checkZaTextport, FormeMapSchema, ZA_TEXTPORT_NAME, ItemMapSchema as ZaItemMapSchema, ZaTextport } from '../history/zaTextport';
import { AbilityMapSchema, checkPkhex, FormeMapSchema as PkhexFormeMapSchema, Pkhex, zaAlphaMoves } from '../history/pkhex';
import { buildWildLevels } from '../history/pkhexWild';
import { AbilityMapSchema as XdAbilityMapSchema, checkXdCode, FormeMapSchema as XdFormeMapSchema, MoveMapSchema as XdMoveMapSchema, XdCode } from '../history/xdCode';
import { ALMARS_NAME, Almars, AlmarsNamesSchema, checkAlmars } from '../history/almars';
import { buildUndergroundZones } from '../history/undergroundZones';
import { buildWildZones, mergeWildZones } from '../history/wildZones';
import { buildDrops } from '../history/drops';
import { buildWildPlaces } from '../history/wildPlaces';
import { buildPlaceSpawns, buildZoneSpawns } from '../history/spawnRows';
import { checkSerebii, checkSerebiiChampions, checkSerebiiChampionsAbilities, checkSerebiiCrit, checkSerebiiHeld, Serebii, SerebiiNamesSchema } from '../history/serebii';
import { buildCatchEncounters } from '../history/catchEncounters';
import { buildBdspEncounters } from '../history/bdspEncounters';
import { Bulbapedia } from '../history/bulbapedia';
import { hyperBerryPrices, materialPrices } from '../history/bulbapediaPrices';
import { buildShadowPokemon } from '../build/shadowPokemon';
import { AbilityMapSchema as PretAbilityMapSchema, checkPret, PRET_GROUP, FormeMapSchema as PretFormeMapSchema, ItemMapSchema as PretItemMapSchema, Pret } from '../history/pret';
import { PKMN_MODS } from '../history/mods';
import { createVerdict } from '../presence/sources';
import type { ModLearnsetTable } from '@build/championsMod';
import { TextRedactions } from './redactions';
import { addFlavorText } from '../build/descriptions';
import type { Step } from './runner';
import {
  fetchMeta, fetchPagedSource, type FetchDeps, type FetchedSources, type PagedSourceId, type SourceGroup,
} from './sources';
import { ADAPTERS, ADAPTER_KEYS, fetchAdapter, type AdapterKey } from './adapters';
import { step, type StepData } from './stepData';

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

const adapterSeed = (key: AdapterKey): SeedDef => ({
  source: ADAPTERS[key].refresh,
  fetch: (deps, fetched) => fetchAdapter(key, deps.cache, deps.fakes ?? {}, fetched),
});

/** Source data the transform steps read, by the name a step lists in `inputs`. */
export const SEEDS: Record<string, SeedDef> = {
  rawSpecies: paged('species'),
  rawFlavorText: paged('flavorText'),
  rawMoveFlavorText: paged('moveFlavorText'),
  rawAbilityFlavorText: paged('abilityFlavorText'),
  rawItemFlavorText: paged('itemFlavorText'),
  rawBerries: paged('berries'),
  rawContestTypes: paged('contestTypes'),
  rawContestEffects: paged('contestEffects'),
  rawSuperContestEffects: paged('superContestEffects'),
  rawContestCombos: paged('contestCombos'),
  rawSuperContestCombos: paged('superContestCombos'),
  rawMoveContests: paged('moveContests'),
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
  rawNatureTraits: paged('natureTraits'),
  rawSpeciesTraits: paged('speciesTraits'),
  rawItemFling: paged('itemFling'),
  rawMoves: paged('moves'),
  rawAbilities: paged('abilities'),
  rawMoveValues: paged('moveValues'),
  rawMoveChanges: paged('moveChanges'),
  rawPokemonTraits: paged('pokemonTraits'),
  rawStatPast: paged('statPast'),
  rawTypePast: paged('typePast'),
  rawAbilityPast: paged('abilityPast'),
  rawAbilityChanges: paged('abilityChanges'),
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
  ...Object.fromEntries(ADAPTER_KEYS.map(key => [ADAPTERS[key].seed, adapterSeed(key)])),
};

export const SEED_NAMES: ReadonlySet<string> = new Set(Object.keys(SEEDS));

const repoFile = (path: string) => new URL(`../../${path}`, import.meta.url);
const loadJson = async (path: string) => JSON.parse(await readFile(repoFile(path), 'utf8'));

const loadPkhexLocations = async (rawLocations: readonly RawLocation[]) =>
  pkhexLocationsByGame(await loadJson('tables/pkhex-locations.json'), new Set(rawLocations.map(l => toId(l.name))));

const loadPkhexFormeOf = async () => eventFormeOf(PkhexFormeMapSchema.parse(await loadJson('tables/pkhex-formes.json')).entries);

/** Adds to the formes the events PKHeX's gift data holds and they lack, and the Champions gifts (ticket 012). */
async function giftEvents(
  bag: Pick<StepData, 'moveSnapshots' | 'abilitySnapshots' | 'speciesSnapshots' | 'rawPkhexEvent' | 'rawPkhexSpecial' | 'rawSerebiiGifts' | 'bulbapedia'>,
  formes: StepData['formes'],
): Promise<{ formes: StepData['formes']; findings: Finding[] }> {
  const moveByNumber = movesByNumber(bag.moveSnapshots);
  const events = buildEventGifts({
    data: bag.rawPkhexEvent,
    existing: new Map(Object.entries(formes).map(([id, forme]) => [id, forme.events ?? []])),
    promotions: bag.rawPkhexSpecial.rows.filter(r => r.promotion),
    lookups: {
      formeId: await loadPkhexFormeOf(),
      moveId: num => moveByNumber.get(num),
      abilities(forme, generation) {
        const of = Dex.forGen(generation).species.get(forme).abilities;
        const id = (name: string | undefined) => (name ? toId(name) : undefined);
        return { first: id(of[0])!, second: id(of[1]), hidden: id(of.H) };
      },
    },
  });
  const merged = mergeChampionsGifts(bag.bulbapedia.championsGifts(), bag.rawSerebiiGifts.gifts);
  const champions = buildChampionsGifts({
    gifts: merged.gifts,
    serebiiOnly: merged.serebiiOnly,
    species: bag.speciesSnapshots,
    formes: new Set(Object.keys(formes)),
    moves: new Set(Object.keys(bag.moveSnapshots)),
    abilities: new Set(Object.keys(bag.abilitySnapshots)),
  });
  const out = { ...formes };
  for (const [id, added] of [...events, ...champions]) {
    const forme = out[id];
    if (!forme) throw new Error(`event gifts: ${id} is no forme`);
    out[id] = { ...forme, events: [...(forme.events ?? []), ...added] };
  }
  const findings: Finding[] = merged.differences.map(d => ({
    severity: 'report', check: 'champions-gifts',
    message: `#${d.dex} ${d.startDate} ${d.field}: Bulbapedia has ${JSON.stringify(d.bulbapedia)}, Serebii ${JSON.stringify(d.serebii)}`,
  }));
  return { formes: out, findings };
}

/** `<game>/<species>/<location>` for every Pokémon PokeAPI says can be snagged again. */
const shadowRematches = (rawLocations: readonly RawLocation[]): Set<string> => new Set(rawLocations.flatMap(l => l.locationareas.flatMap(area => area.encounters
  .filter(e => e.encounterslot.encountermethod.name === 'snag-rematch')
  .map(e => `${e.version.name}/${squash(e.pokemon.name)}/${toId(l.name)}`))));

const loadSpriteVocabulary = async () => SpriteVocabularySchema.parse(await loadJson('tables/sprite-vocabulary.json'));

/**
 * The transform graph. Each step carries today's data through until a later ticket replaces it.
 * Declaration order breaks ties, so the run order is stable.
 */
export const STEPS: readonly Step[] = [
  step({
    name: 'xd-code',
    inputs: ['rawXdCode'],
    outputs: ['xdCode'],
    async run(bag) {
      return {
        xdCode: new XdCode(
          bag.rawXdCode,
          XdFormeMapSchema.parse(await loadJson('tables/xd-code-formes.json')),
          XdMoveMapSchema.parse(await loadJson('tables/xd-code-moves.json')),
          XdAbilityMapSchema.parse(await loadJson('tables/xd-code-abilities.json')),
        ),
      };
    },
  }),
  step({
    name: 'pret',
    inputs: ['rawPret'],
    outputs: ['pret'],
    async run(bag) {
      return { pret: new Pret(bag.rawPret, PretFormeMapSchema.parse(await loadJson('tables/pret-formes.json')), PretItemMapSchema.parse(await loadJson('tables/pret-items.json')), PretAbilityMapSchema.parse(await loadJson('tables/pret-abilities.json'))) };
    },
  }),
  step({
    name: 'almars',
    inputs: ['rawAlmars', 'moveSnapshots', 'itemSnapshots'],
    outputs: ['almars'],
    async run(bag) {
      const ids = { moves: Object.keys(bag.moveSnapshots), items: Object.keys(bag.itemSnapshots) };
      return { almars: new Almars(bag.rawAlmars, AlmarsNamesSchema.parse(await loadJson('tables/almars-names.json')), ids) };
    },
  }),
  step({
    name: 'serebii',
    inputs: ['rawSerebii', 'moveSnapshots'],
    outputs: ['serebii'],
    async run(bag) {
      return { serebii: new Serebii(bag.rawSerebii, SerebiiNamesSchema.parse(await loadJson('tables/serebii-names.json')), Object.keys(bag.moveSnapshots)) };
    },
  }),
  step({
    name: 'bulbapedia',
    inputs: ['rawBulbapedia'],
    outputs: ['bulbapedia'],
    run: bag => ({ bulbapedia: new Bulbapedia(bag.rawBulbapedia) }),
  }),
  step({
    name: 'moves',
    inputs: ['rawMoves', 'rawShadowMoves', 'rawMoveValues', 'xdCode', 'bulbapedia', 'rawAlmars'],
    outputs: ['moveSnapshots', 'shadowComparisons', 'shadowFindings'],
    async run(bag) {
      const comparisons: Comparison[] = [];
      const findings: Finding[] = [];
      const shadow = {
        findings,
        almars: bag.rawAlmars.colosseum.shadowMoves,
        rush: bag.bulbapedia.shadowRush(),
        rows: bag.rawShadowMoves,
        values: bag.rawMoveValues,
        targets: TargetTableSchema.parse(await loadJson('tables/pokeapi-move-targets.json')).entries,
        xd: bag.xdCode,
        comparisons,
        bulbapedia: bag.bulbapedia.shadowMoves(),
      };
      return { moveSnapshots: buildMoves(bag.rawMoves, await loadRepoCrosswalk(), await loadRepoRedactions(), undefined, shadow), shadowComparisons: comparisons, shadowFindings: findings };
    },
  }),
  step({
    name: 'abilities',
    inputs: ['rawAbilities'],
    outputs: ['abilitySnapshots'],
    run: async bag => ({ abilitySnapshots: buildAbilities(bag.rawAbilities, await loadRepoCrosswalk(), await loadRepoRedactions()) }),
  }),
  step({
    name: 'items',
    inputs: ['rawItems', 'rawItemFling', 'rawItemSprites', 'rawSpriteTree'],
    outputs: ['itemSnapshots', 'itemSpriteFindings'],
    async run(bag) {
      const built = await buildItems(bag.rawItems, bag.rawItemFling);
      const withSprites = attachItemSprites(built, bag.rawItemSprites, await loadSpriteVocabulary(), bag.rawSpriteTree);
      return { itemSnapshots: withSprites.items, itemSpriteFindings: withSprites.findings };
    },
  }),
  step({
    name: 'natures',
    inputs: ['rawNatures', 'rawNatureTraits'],
    outputs: ['natures'],
    run: async bag => ({ natures: buildNatures(bag.rawNatures, bag.rawNatureTraits, await loadRepoCrosswalk()) }),
  }),
  step({
    name: 'apart',
    inputs: [],
    outputs: ['cap', 'special'],
    async run() {
      const crosswalk = await loadRepoCrosswalk();
      return { cap: await buildCap(crosswalk), special: await buildSpecial(crosswalk, await loadJson('tables/special-version-groups.json')) };
    },
  }),
  step({
    name: 'competitive',
    inputs: ['rawShowdownCompetitive', 'formes', 'moves', 'abilities', 'items', 'natures', 'types', 'cap', 'special'],
    outputs: ['competitive', 'competitiveMatched', 'competitiveUnmatched', 'competitiveFindings'],
    async run(bag) {
      const built = buildCompetitive({ source: bag.rawShowdownCompetitive, formes: bag.formes, abilities: bag.abilities, cap: bag.cap, special: bag.special });
      const sets = buildRandomBattles({
        source: bag.rawShowdownCompetitive, crosswalk: await loadRepoCrosswalk(), cap: bag.cap,
        records: { formes: bag.formes, moves: bag.moves, abilities: bag.abilities, items: bag.items, natures: bag.natures, types: bag.types },
      });
      return {
        competitive: { ...built.competitive, randomBattles: sets.randomBattles, capRandomBattles: sets.capRandomBattles },
        competitiveMatched: built.matched, competitiveUnmatched: built.unmatched, competitiveFindings: [...built.findings, ...sets.findings],
      };
    },
  }),
  step({
    name: 'conquest',
    inputs: ['rawPokeapiCsv', 'species', 'moves', 'abilities', 'items', 'types'],
    outputs: ['conquestSpecies', 'conquestMoves', 'conquestAbilities', 'conquestWarriors', 'conquestSkills', 'conquestKingdoms', 'conquestEpisodes'],
    run(bag) {
      const conquest = buildConquest(bag.rawPokeapiCsv, bag);
      return {
        conquestSpecies: conquest.species, conquestMoves: conquest.moves, conquestAbilities: conquest.abilities, conquestWarriors: conquest.warriors,
        conquestSkills: conquest.skills, conquestKingdoms: conquest.kingdoms, conquestEpisodes: conquest.episodes,
      };
    },
  }),
  step({
    name: 'effort-levels',
    inputs: ['bulbapedia', 'rawPkhex', 'itemSnapshots', 'versionGroupSnapshots'],
    outputs: ['effortLevels'],
    async run(bag) {
      return { effortLevels: buildEffortLevels(bag.bulbapedia, bag.rawPkhex, new Set(Object.keys(bag.itemSnapshots)), new Set(Object.keys(bag.versionGroupSnapshots))) };
    },
  }),
  step({
    name: 'types',
    inputs: ['rawTypes'],
    outputs: ['typeSnapshots'],
    run: async bag => ({ typeSnapshots: buildTypes(bag.rawTypes, await loadRepoCrosswalk()) }),
  }),
  step({
    name: 'species-formes',
    inputs: ['rawSpecies', 'rawSpeciesTraits', 'rawFlavorText', 'rawPokemonForms', 'rawItems', 'rawGames', 'pret', 'rawAlmars', 'almars', 'serebii', 'bulbapedia', 'rawPkhex', 'moveSnapshots', 'rawLocations', 'rawPokeapiCsv'],
    outputs: ['speciesBase', 'formesBase', 'coreAbsences', 'coreNotes', 'heldItemFindings', 'formResolution', 'formResolutions', 'formeSpriteRows', 'defaultLookRows', 'shadowPokemonFindings'],
    async run(bag) {
      const moves = bag.moveSnapshots;
      const shadow = buildShadowPokemon({
        rows: bag.bulbapedia.shadowPokemon(), pkhex: bag.rawPkhex.shadow, almars: bag.rawAlmars, moves, moveId: key => bag.almars.moveId(key),
        places: await loadPkhexLocations(bag.rawLocations), rematches: shadowRematches(bag.rawLocations),
      });
      const built = await buildSpecies({
        pokemonRows: bag.rawSpecies,
        flavorTextRows: bag.rawFlavorText,
        traitRows: bag.rawSpeciesTraits,
        redactions: await loadRepoRedactions(),
        formRows: bag.rawPokemonForms,
        pokeathlon: pokeathlonByForm(bag.rawPokeapiCsv),
        switchable: await loadJson('tables/switchable-appearances.json'),
        itemNames: bag.rawItems.map(i => i.name),
        rawGames: bag.rawGames,
        pret: bag.pret,
        almars: bag.almars,
        shadowPokemon: shadow.bySpecies,
        serebii: bag.serebii,
        crosswalk: await loadCrosswalk(repoFile('crosswalk/crosswalk.json').pathname),
        kinds: await loadJson('tables/forme-kinds.json'),
        triggers: await loadJson('tables/forme-triggers.json'),
        fixedGenderExceptions: await loadExceptions('forme-fixed-gender', repoFile('exceptions').pathname),
      });
      return { speciesBase: built.species, formesBase: built.formes, coreAbsences: built.absences, coreNotes: built.notes, heldItemFindings: built.heldItemFindings, formResolution: built.formResolution, formResolutions: built.formResolutions, formeSpriteRows: built.formeSpriteRows, defaultLookRows: built.defaultLookRows, shadowPokemonFindings: shadow.findings };
    },
  }),
  step({
    name: 'pokedexes',
    inputs: ['rawPokedexes', 'rawGames', 'speciesBase'],
    outputs: ['pokedexes', 'pokedexIndex', 'speciesPokedexes', 'pokedexCoverage', 'pokedexNotes'],
    async run(bag) {
      const built = buildPokedexes({
        rows: bag.rawPokedexes,
        versionGroups: [...new Map((bag.rawGames).map(g => [g.versiongroup.name, {
          name: g.versiongroup.name, generation: g.versiongroup.generation.id, regions: g.versiongroup.versiongroupregions.map(r => r.region.name),
        }])).values()],
        species: bag.speciesBase,
        crosswalk: await loadRepoCrosswalk(),
        absent: await loadExceptions('absent-fields', repoFile('exceptions').pathname),
        numbering: await loadExceptions('pokedex-numbering', repoFile('exceptions').pathname),
        coverage: PokedexCoverageTableSchema.parse(await loadJson('tables/pokedex-coverage.json')).entries,
      });
      return { pokedexes: built.pokedexes, pokedexIndex: built.index, speciesPokedexes: built.speciesPokedexes, pokedexCoverage: built.versionGroups, pokedexNotes: built.notes };
    },
  }),
  step({
    name: 'mechanics-table',
    inputs: [],
    outputs: ['mechanicsTable'],
    run: async () => ({ mechanicsTable: MechanicsTableSchema.parse(await loadJson('tables/mechanics.json')) }),
  }),
  step({
    name: 'presence-coverage-table',
    inputs: [],
    outputs: ['presenceCoverageTable'],
    run: async () => ({ presenceCoverageTable: PresenceCoverageTableSchema.parse(await loadJson('tables/presence-coverage.json')) }),
  }),
  step({
    name: 'held-items',
    inputs: ['rawGames', 'formesBase', 'mechanicsTable'],
    outputs: ['heldItemCoverage', 'heldItemCoverageFindings'],
    async run(bag) {
      const rowsPerGame: Record<string, number> = {};
      for (const f of Object.values(bag.formesBase)) for (const h of f.heldItems ?? []) rowsPerGame[h.game] = (rowsPerGame[h.game] ?? 0) + 1;
      const built = buildHeldItemCoverage({
        table: HeldItemCoverageTableSchema.parse(await loadJson('tables/held-item-coverage.json')),
        rawGames: bag.rawGames,
        rowsPerGame,
        mechanics: bag.mechanicsTable,
      });
      return { heldItemCoverage: built.coverage, heldItemCoverageFindings: built.findings };
    },
  }),
  step({
    name: 'version-groups',
    inputs: ['rawGames', 'pokedexCoverage', 'mechanicsTable', 'presenceCoverageTable'],
    outputs: ['versionGroupSnapshots', 'generations', 'learnMethods', 'presenceCoverageFindings'],
    run: bag => {
      const built = buildVersionGroups(bag.rawGames, bag.pokedexCoverage, mechanicStates(bag.mechanicsTable), coverageStates(bag.presenceCoverageTable));
      const findings = checkCoverageTable(bag.presenceCoverageTable, Object.keys(built.versionGroups)).map(message => ({ severity: 'error' as const, check: 'presence-coverage', message }));
      const { versionGroups, ...rest } = built;
      return { ...rest, versionGroupSnapshots: versionGroups, presenceCoverageFindings: findings };
    },
  }),
  step({
    name: 'evolutions',
    inputs: ['rawEvolutionChains', 'rawPokemonEvolutions', 'rawNatures', 'speciesBase', 'formeSnapshots', 'formResolutions', 'itemSnapshots', 'moveSnapshots', 'typeSnapshots', 'natures', 'abilitySnapshots', 'rawLocations', 'rawGames'],
    outputs: ['evolutions', 'evolutionNotes'],
    async run(bag) {
      const keys = (record: object) => new Set(Object.keys(record));
      const built = buildEvolutions({
        rows: bag.rawPokemonEvolutions,
        chains: bag.rawEvolutionChains,
        natures: bag.rawNatures,
        crosswalk: await loadRepoCrosswalk(),
        formResolutions: bag.formResolutions,
        species: bag.speciesBase,
        formes: bag.formeSnapshots,
        items: keys(bag.itemSnapshots),
        moves: keys(bag.moveSnapshots),
        types: keys(bag.typeSnapshots),
        natureIds: keys(bag.natures),
        abilities: keys(bag.abilitySnapshots),
        locations: new Set(bag.rawLocations.map(l => toId(l.name))),
        regions: new Set(bag.rawLocations.map(l => l.region?.name).filter((r): r is string => !!r).map(toId)),
        implied: await loadJson('tables/evolution-implied-conditions.json'),
        rocks: await loadJson('tables/evolution-rocks.json'),
        formConditions: await loadJson('tables/evolution-form-conditions.json'),
        sourceErrors: await loadExceptions('evolution-source-errors', repoFile('exceptions').pathname),
        modPruning: loadModPruning(),
        groupOrder: Object.fromEntries(bag.rawGames.map(g => [toId(g.versiongroup.name), g.versiongroup.order])),
      });
      return { evolutions: built.chains, evolutionNotes: built.notes };
    },
  }),
  step({
    name: 'bdsp-encounters',
    inputs: ['bulbapedia', 'rawPkhexWild', 'rawLocations', 'speciesSnapshots', 'presence'],
    outputs: ['bdspEncounters', 'bdspPlaces', 'bdspEncounterCounts', 'bdspEncounterFindings'],
    async run(bag) {
      const built = buildBdspEncounters({
        bulbapedia: bag.bulbapedia,
        areas: await loadJson('tables/bdsp-encounter-areas.json'),
        wild: bag.rawPkhexWild,
        species: bag.speciesSnapshots,
        roster: new Set(bag.presence['brilliant-diamond-shining-pearl']?.formes?.present ?? []),
        forms: await loadJson('tables/bulbapedia-forms.json'),
        areaNames: new Set(bag.rawLocations.flatMap(l => l.locationareas.map(a => a.name))),
      });
      return { bdspEncounters: built.extra, bdspPlaces: built.places, bdspEncounterCounts: built.counts, bdspEncounterFindings: built.findings };
    },
  }),
  step({
    name: 'catch-encounters',
    inputs: ['bulbapedia', 'rawPkhexWild', 'rawLocations', 'speciesSnapshots', 'presence'],
    outputs: ['catchEncounters', 'catchEncounterFindings'],
    async run(bag) {
      const groups = { 'x-y': ['x', 'y'], 'omega-ruby-alpha-sapphire': ['omega-ruby', 'alpha-sapphire'], 'sun-moon': ['sun', 'moon'], 'ultra-sun-ultra-moon': ['ultra-sun', 'ultra-moon'] };
      const built = buildCatchEncounters({
        pages: bag.bulbapedia.catchPages(),
        rawLocations: bag.rawLocations,
        wild: bag.rawPkhexWild,
        locationNumbers: await loadPkhexLocations(bag.rawLocations),
        species: bag.speciesSnapshots,
        rosters: Object.fromEntries(Object.entries(groups).flatMap(([group, games]) => games.map(game => [game, new Set(bag.presence[group]?.formes?.present ?? [])] as const))),
        forms: await loadJson('tables/bulbapedia-forms.json'),
      });
      return { catchEncounters: built.extra, catchEncounterFindings: built.findings };
    },
  }),
  step({
    name: 'encounters',
    inputs: ['rawLocations', 'rawGames', 'formeSnapshots', 'heldItemCoverage', 'wildLevelCounts', 'wildZoneCounts', 'wildPlaceCounts', 'bdspEncounters', 'catchEncounters', 'bulbapedia'],
    outputs: ['games', 'locations', 'locationAreas', 'formeEncounters', 'encounterVocabulary', 'encounterFindings', 'countExtras', 'reviewOnChange'],
    async run(bag) {
      const coverage = CoverageTableSchema.parse(await loadJson('tables/encounter-coverage.json'));
      const built = buildEncounters({
        pelago: pelagoVisitors(bag.bulbapedia.sideFeatures().pelago.visitors),
        rawLocations: bag.rawLocations,
        rawGames: bag.rawGames,
        formeIds: new Set(Object.keys(bag.formeSnapshots)),
        crosswalk: await loadRepoCrosswalk(),
        coverage,
        heldItemCoverage: bag.heldItemCoverage,
        trainerCoverage: await loadJson('tables/trainer-coverage.json'),
        wildLevelCounts: bag.wildLevelCounts,
        wildPlaceCounts: bag.wildPlaceCounts,
        wildZoneCounts: bag.wildZoneCounts,
        // The two sources fill different games, so an area's lists are joined.
        extraEncounters: Object.fromEntries([...new Set([...Object.keys(bag.bdspEncounters), ...Object.keys(bag.catchEncounters)])]
          .map(area => [area, [...(bag.bdspEncounters[area] ?? []), ...(bag.catchEncounters[area] ?? [])]])),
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
          ...Object.fromEntries(Object.entries(bag.wildLevelCounts).map(([version, n]) => [`wild-levels:${version}`, n])),
        },
        reviewOnChange: partialVersions(coverage).map(version => `encounters:${version}`),
      };
    },
  }),
  step({
    name: 'species-tags',
    inputs: ['speciesBase', 'formesBase', 'evolutions', 'rawSpecies'],
    outputs: ['speciesSnapshots', 'tagFindings'],
    async run(bag) {
      const built = buildTags({
        species: bag.speciesBase,
        formes: bag.formesBase,
        chains: bag.evolutions,
        rows: bag.rawSpecies,
        paradoxAdditions: TagTableSchema.parse(await loadJson('tables/paradox-additions.json')),
        starterRoots: TagTableSchema.parse(await loadJson('tables/starter-roots.json')),
      });
      return { speciesSnapshots: built.species, tagFindings: built.findings };
    },
  }),
  step({ name: 'formes-index', inputs: ['formes'], outputs: ['formesIndex'], run: bag => ({ formesIndex: buildFormesIndex(bag.formes) }) }),
  step({
    name: 'learnsets',
    inputs: ['formesBase', 'speciesBase', 'rawLearnsets', 'rawMachines', 'moveSnapshots', 'itemSnapshots', 'rawShowdownMod', 'rawPkhex'],
    outputs: ['learnsets', 'machines', 'formeSnapshots', 'learnsetFindings', 'learnsetCrossCheck'],
    async run(bag) {
      const exceptionsDir = repoFile('exceptions').pathname;
      const keptRowExceptions = await loadExceptions('learnset-battle-only-rows', exceptionsDir);
      const allowlist = await loadExceptions('learnset-cross-check', exceptionsDir);
      const formesIn = bag.formesBase;
      const moveIds = new Set(Object.keys(bag.moveSnapshots));
      const championsVerdict = createVerdict({ za: readZaMod(bag.rawShowdownMod), shadowMoves: {} });
      const championsGroup = { id: 'champions', generation: 9 };
      const showdownIds = (records: Readonly<Record<string, { sourceIds: { showdown?: string } }>>) =>
        new Map(Object.entries(records).flatMap(([id, r]) => (r.sourceIds.showdown === undefined ? [] : [[r.sourceIds.showdown, id] as const])));
      const formeByShowdown = showdownIds(formesIn);
      const moveByShowdown = showdownIds(bag.moveSnapshots);
      const extra = await buildExtraLearnsets({
        dex: Dex,
        formeByShowdown,
        moveByShowdown,
        moveByNumber: movesByNumber(bag.moveSnapshots),
        formeByNational: new Map(Object.values(formesIn).flatMap(f => (f.kind === 'default' ? [[bag.speciesBase[f.species]!.num, f.id] as const] : []))),
        walker: bag.rawPkhex.walker,
        alphaMoves: zaAlphaMoves(bag.rawPkhex),
        zaMap: FormeMapSchema.parse(await loadJson('tables/za-textport-formes.json')).entries,
        alphaRows: AlphaRowsSchema.parse(await loadJson('tables/za-alpha-rows.json')),
      });
      const built = buildLearnsets({
        extraRows: extra.extraRows,
        learnRows: bag.rawLearnsets,
        machineRows: bag.rawMachines,
        formes: formesIn,
        moveIds,
        itemIds: new Set(Object.keys(bag.itemSnapshots)),
        crosswalk: await loadRepoCrosswalk(),
        keptRowExceptions,
        lookFormes: new Set(Object.entries(await loadJson('tables/forme-kinds.json') as KindTable).flatMap(([name, kind]) => (kind.baseLearnset ? [toId(name)] : []))),
        championsMod: {
          table: PKMN_MODS.champions!.data.Learnsets as ModLearnsetTable,
          formeByShowdown,
          moveByShowdown,
          inGame: id => ['present', 'unobtainable'].includes(championsVerdict(championsGroup, 'formes', { id, ...(formesIn[id]!.sourceIds.showdown !== undefined ? { showdown: formesIn[id]!.sourceIds.showdown } : {}) })),
        },
      });
      const pkmn = await loadPkmnGen9(Dex, Object.keys(formesIn), moveIds);
      const cross = crossCheckLearnsets({ learnsets: built.learnsets, formes: formesIn, pkmn: pkmn.formes, allowlist });
      const findings = [
        ...extra.findings,
        ...built.findings,
        ...checkMachineJoin(built.learnsets, built.machines),
        ...checkDlcGroups(bag.rawLearnsets, bag.rawMachines, DLC_BASE),
        ...cross.findings,
        ...(pkmn.unknownMoves.size > 0 ? [{ severity: 'report' as const, check: 'learnset-cross-check', message: `${pkmn.unknownMoves.size} @pkmn Gen 9 move id(s) match no pkdex move and were skipped: ${[...pkmn.unknownMoves].sort().slice(0, 10).join(', ')}` }] : []),
        ...staleAllowlist('learnset-cross-check', allowlist),
        ...staleAllowlist('learnset-battle-only-rows', keptRowExceptions),
      ];
      return { learnsets: built.learnsets, machines: built.machines, formeSnapshots: built.formes, learnsetFindings: findings, learnsetCrossCheck: cross.report };
    },
  }),
  step({
    name: 'sprites',
    inputs: ['formeSnapshots', 'formeSpriteRows', 'defaultLookRows', 'rawSprites', 'rawFormSprites', 'itemSnapshots', 'rawSpriteTree', 'rawGames'],
    outputs: ['sprites', 'spriteFindings'],
    async run(bag) {
      const built = transformSprites({
        formes: bag.formeSnapshots,
        formeSpriteRows: bag.formeSpriteRows,
        defaultLookRows: bag.defaultLookRows,
        rawSprites: bag.rawSprites,
        rawFormSprites: bag.rawFormSprites,
        items: bag.itemSnapshots,
        tree: bag.rawSpriteTree,
        rawGames: bag.rawGames,
        crosswalk: await loadRepoCrosswalk(),
        vocab: await loadSpriteVocabulary(),
        gaps: await loadExceptions('sprite-gaps', repoFile('exceptions').pathname),
      });
      return { sprites: built.sprites, spriteFindings: built.findings };
    },
  }),
  step({
    name: 'mechanics',
    inputs: ['mechanicsTable', 'rawGames', 'rawSpecies', 'rawStatPast', 'rawLearnsets', 'formeSnapshots', 'zaTextport', 'bulbapedia', 'pkhex'],
    outputs: ['mechanicsFindings'],
    async run(bag) {
      return {
        mechanicsFindings: await checkMechanics({
          table: bag.mechanicsTable,
          rawGames: bag.rawGames,
          pokemon: bag.rawSpecies,
          statPast: bag.rawStatPast,
          learnRows: bag.rawLearnsets,
          formes: bag.formeSnapshots,
          zat: bag.zaTextport,
          bulbapedia: bag.bulbapedia,
          pkhex: bag.pkhex,
        }),
      };
    },
  }),
  step({
    name: 'presence',
    inputs: ['versionGroupSnapshots', 'presenceCoverageTable', 'mechanicsTable', 'formeSnapshots', 'moveSnapshots', 'abilitySnapshots', 'itemSnapshots', 'rawItems', 'rawLearnsets', 'rawShowdownMod', 'rawPokemonForms', 'formResolutions', 'learnsets', 'rawPkhex', 'xdCode', 'bulbapedia'],
    outputs: ['presence', 'presenceCounts', 'presenceComparisons', 'presenceFindings', 'presenceDebutGroups'],
    async run(bag) {
      const built = buildPresence({
        versionGroups: bag.versionGroupSnapshots,
        coverage: coverageStates(bag.presenceCoverageTable),
        abilitiesMechanic: abilitiesMechanics(bag.mechanicsTable),
        formes: bag.formeSnapshots,
        moves: bag.moveSnapshots,
        abilities: bag.abilitySnapshots,
        items: bag.itemSnapshots,
        rawItems: bag.rawItems,
        za: readZaMod(bag.rawShowdownMod),
        shadowMoves: bag.xdCode.shadowMoves(Object.values(bag.moveSnapshots).filter(m => m.type === 'shadow').map(m => m.id)),
        shadowPage: bag.bulbapedia.shadowMoves(),
        exceptions: await loadExceptions('presence-unknown', repoFile('exceptions').pathname),
        learnRows: bag.rawLearnsets,
        formRows: bag.rawPokemonForms,
        formResolutions: bag.formResolutions,
        itemPkmnOnly: ((await loadJson('crosswalk/item-pkmn-only.json')) as { entries: { id: string }[] }).entries.map(e => e.id),
        conflicts: await loadHistoryConflicts(repoFile('exceptions').pathname),
        arceusBag: bag.rawPkhex.arceusBag,
        arceusBagMap: ArceusBagMapSchema.parse(await loadJson('tables/pkhex-arceus-items.json')),
      });
      return { presence: built.presence, presenceCounts: built.counts, presenceComparisons: built.comparisons, presenceFindings: [...checkReleaseOrder(Object.keys(bag.versionGroupSnapshots)), ...checkChampionsLearnsets(built.presence.champions?.formes, bag.learnsets), ...built.findings], presenceDebutGroups: built.debutGroups };
    },
  }),
  step({
    name: 'za-textport',
    inputs: ['rawZaTextport'],
    outputs: ['zaTextport'],
    async run(bag) {
      return { zaTextport: new ZaTextport(bag.rawZaTextport, FormeMapSchema.parse(await loadJson('tables/za-textport-formes.json')), ZaItemMapSchema.parse(await loadJson('tables/za-textport-items.json'))) };
    },
  }),
  step({
    name: 'za-textport-check',
    inputs: ['zaTextport', 'pkhex', 'formeSnapshots', 'speciesSnapshots', 'abilitySnapshots', 'moveSnapshots', 'itemSnapshots', 'presence'],
    outputs: ['zaTextportFindings'],
    async run(bag) {
      const presence = bag.presence;
      const abilities = Object.values(bag.abilitySnapshots);
      return {
        zaTextportFindings: [...checkZaBaseExperience(bag.zaTextport, bag.pkhex), ...checkZaTextport({
          zat: bag.zaTextport,
          formes: bag.formeSnapshots,
          species: bag.speciesSnapshots,
          roster: [...new Set(['legends-za', 'mega-dimension'].flatMap(group => presence[group]?.formes?.present ?? []))].sort(),
          moves: bag.moveSnapshots,
          moveRoster: presence['legends-za']?.moves?.present ?? [],
          abilityNumbers: new Set(abilities.flatMap(a => (typeof a.num === 'number' ? [a.num] : []))),
          items: new Set(Object.keys(bag.itemSnapshots)),
        })],
      };
    },
  }),
  step({
    name: 'pkhex',
    inputs: ['rawPkhex', 'formeSnapshots', 'speciesSnapshots', 'abilitySnapshots', 'presence'],
    outputs: ['pkhex', 'pkhexFindings'],
    async run(bag) {
      const pkhex = new Pkhex(bag.rawPkhex, PkhexFormeMapSchema.parse(await loadJson('tables/pkhex-formes.json')), AbilityMapSchema.parse(await loadJson('tables/pkhex-abilities.json')));
      return {
        pkhex,
        pkhexFindings: checkPkhex({
          pkhex,
          formes: bag.formeSnapshots,
          species: bag.speciesSnapshots,
          rosters: bag.presence,
          abilityIds: new Set(Object.keys(bag.abilitySnapshots)),
        }),
      };
    },
  }),
  step({
    name: 'pkhex-wild',
    inputs: ['rawPkhexWild', 'pkhex', 'zaTextport', 'formeSnapshots', 'speciesSnapshots', 'presence'],
    outputs: ['formeWildLevels', 'wildLevelCounts', 'pkhexWildFindings'],
    async run(bag) {
      const built = buildWildLevels({
        data: bag.rawPkhexWild,
        pkhexMap: bag.pkhex.map,
        zaMap: bag.zaTextport.map,
        formes: bag.formeSnapshots,
        species: bag.speciesSnapshots,
        rosters: bag.presence,
      });
      return { formeWildLevels: built.levels, wildLevelCounts: built.counts, pkhexWildFindings: built.findings };
    },
  }),
  step({
    name: 'wild-zones',
    inputs: ['serebii', 'bulbapedia', 'rawPkhexWild', 'pkhex', 'rawPkhex', 'moveSnapshots', 'speciesSnapshots', 'presence'],
    outputs: ['formeWildZones', 'undergroundLevels', 'wildZoneCounts', 'wildZoneFindings'],
    async run(bag) {
      const built = buildWildZones({
        serebii: bag.serebii,
        wild: bag.rawPkhexWild,
        species: bag.speciesSnapshots,
        rosters: bag.presence,
      });
      const underground = buildUndergroundZones({
        bulbapedia: bag.bulbapedia,
        wild: bag.rawPkhexWild,
        species: bag.speciesSnapshots,
        roster: new Set(bag.presence['brilliant-diamond-shining-pearl']?.formes?.present ?? []),
      });
      const spawns = buildZoneSpawns({
        bulbapedia: bag.bulbapedia,
        wild: bag.rawPkhexWild,
        species: bag.speciesSnapshots,
        rosters: bag.presence,
        forms: await loadJson('tables/bulbapedia-forms.json'),
        pkhexMap: bag.pkhex.map,
        zones: mergeWildZones(built.zones, underground.zones),
        walker: bag.rawPkhex.walker,
        moveByNumber: movesByNumber(bag.moveSnapshots),
      });
      return {
        formeWildZones: spawns.rows,
        undergroundLevels: underground.levels,
        wildZoneCounts: spawns.counts,
        wildZoneFindings: [...built.findings, ...underground.findings, ...spawns.findings],
      };
    },
  }),
  step({
    name: 'drops',
    inputs: ['serebii', 'itemSnapshots', 'speciesSnapshots', 'presence'],
    outputs: ['formeDrops', 'dropTiers', 'dropCounts', 'dropFindings'],
    async run(bag) {
      const built = buildDrops({
        serebii: bag.serebii,
        species: bag.speciesSnapshots,
        itemIds: new Set(Object.keys(bag.itemSnapshots)),
        rosters: bag.presence,
      });
      return { formeDrops: built.drops, dropTiers: built.tiers, dropCounts: built.counts, dropFindings: built.findings };
    },
  }),
  step({
    name: 'wild-places',
    inputs: ['serebii', 'bulbapedia', 'pkhex', 'rawPkhexWild', 'rawLocations', 'speciesSnapshots', 'presence', 'bdspPlaces'],
    outputs: ['formeWildPlaces', 'wildPlaceCounts', 'wildPlaceFindings'],
    async run(bag) {
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const built = buildWildPlaces({
        serebii: bag.serebii,
        wild: bag.rawPkhexWild,
        pkhexMap: bag.pkhex.map,
        species: bag.speciesSnapshots,
        rosters: bag.presence,
        locations: new Set(bag.rawLocations.map(l => toId(l.name))),
        allows: key => conflicts.allows(key),
      });
      const spawns = buildPlaceSpawns({
        serebii: bag.serebii,
        bulbapedia: bag.bulbapedia,
        wild: bag.rawPkhexWild,
        pkhexMap: bag.pkhex.map,
        species: bag.speciesSnapshots,
        rosters: bag.presence,
        forms: await loadJson('tables/bulbapedia-forms.json'),
        places: built.places,
        extraPlaces: bag.bdspPlaces,
        locations: new Map<string, readonly string[]>([...OWN_LOCATIONS.map(([id]) => [id, []] as const), ...bag.rawLocations.map(l => [toId(l.name), l.locationareas.map(a => toId(a.name))] as const)]),
        paldeaNumbers: (await loadPkhexLocations(bag.rawLocations)).scarlet!,
      });
      return { formeWildPlaces: spawns.rows, wildPlaceCounts: spawns.counts, wildPlaceFindings: [...built.findings, ...spawns.findings] };
    },
  }),
  step({
    name: 'special-encounters',
    inputs: ['rawPkhexSpecial', 'formeSnapshots', 'speciesSnapshots', 'moveSnapshots', 'itemSnapshots', 'rawLocations', 'games', 'formeEncounters', 'bulbapedia'],
    outputs: ['formeSpecialEncounters', 'specialCounts', 'specialFindings'],
    async run(bag) {
      const itemByNumber = new Map(Dex.forGen(9).items.all().map(i => [i.num, i.id as string]));
      const built = buildSpecialEncounters({
        rows: bag.rawPkhexSpecial.rows,
        formeOf: await loadPkhexFormeOf(),
        formes: bag.formeSnapshots,
        species: bag.speciesSnapshots,
        moves: bag.moveSnapshots,
        items: new Set(Object.keys(bag.itemSnapshots)),
        itemName: num => itemByNumber.get(num),
        places: await loadPkhexLocations(bag.rawLocations),
        locations: new Set(bag.rawLocations.map(l => toId(l.name))),
        pokeapi: bag.formeEncounters,
        ranch: bag.bulbapedia.rosterRanch(),
        trades: bag.bulbapedia.inGameTrades(),
        games: Object.keys(bag.games),
      });
      return { formeSpecialEncounters: built.rows, specialCounts: built.counts, specialFindings: built.findings };
    },
  }),
  step({
    name: 'raids',
    inputs: ['rawPkhexRaids', 'formeSnapshots', 'speciesSnapshots', 'moveSnapshots', 'rawLocations', 'games'],
    outputs: ['formeRaids', 'formeEventOutbreaks', 'raidCounts', 'raidFindings'],
    async run(bag) {
      const formeOf = await loadPkhexFormeOf();
      const built = buildRaids({
        raids: bag.rawPkhexRaids.raids,
        outbreaks: bag.rawPkhexRaids.outbreaks,
        formeOf: (species, form) => {
          const look = RAID_APPEARANCES.get(`${species}:${form}`);
          if (look) return bag.formeSnapshots[look.forme]?.appearances?.some(a => a.id === look.appearance) ? look : undefined;
          const forme = formeOf(species, form);
          return forme !== undefined && bag.formeSnapshots[forme] ? { forme } : undefined;
        },
        moves: bag.moveSnapshots,
        places: await loadPkhexLocations(bag.rawLocations),
        games: Object.keys(bag.games),
      });
      return { formeRaids: built.raids, formeEventOutbreaks: built.outbreaks, raidCounts: built.counts, raidFindings: built.findings };
    },
  }),
  step({
    name: 'xd-code-check',
    inputs: ['xdCode', 'formeSnapshots', 'speciesSnapshots', 'moveSnapshots', 'abilitySnapshots'],
    outputs: ['xdCodeFindings'],
    run: async bag => {
      const moves = bag.moveSnapshots;
      return {
        xdCodeFindings: checkXdCode({
          xd: bag.xdCode,
          formes: bag.formeSnapshots,
          species: bag.speciesSnapshots,
          moves,
          abilityIds: new Set(Object.keys(bag.abilitySnapshots)),
          gen3Effects: id => (moves[id] ? pkmnMoveEffects(moves[id]!, 3, 'xd') : undefined),
        }),
      };
    },
  }),
  step({
    name: 'almars-check',
    inputs: ['almars', 'xdCode', 'moves', 'items', 'formeSnapshots'],
    outputs: ['almarsFindings', 'almarsDisagreements'],
    async run(bag) {
      const { moves } = bag;
      const items = bag.items;
      const formes = bag.formeSnapshots;
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const checked = checkAlmars({ almars: bag.almars, xd: bag.xdCode, moves, itemIds: new Set(Object.keys(items)), formeIds: new Set(Object.keys(formes)), allows: key => conflicts.allows(key) });
      return { almarsFindings: checked.findings, almarsDisagreements: checked.disagreements };
    },
  }),
  step({
    name: 'serebii-check',
    inputs: ['serebii', 'pkhex', 'moves', 'presence', 'formeSnapshots', 'speciesSnapshots'],
    outputs: ['serebiiFindings', 'serebiiDisagreements'],
    async run(bag) {
      const { moves } = bag;
      const { serebii } = bag;
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const roster = bag.presence['legends-arceus']?.moves;
      const checked = checkSerebii({
        serebii, moves, roster: new Set([...(roster?.present ?? []), ...(roster?.unknown ?? [])]),
        pkhexPp: num => (bag.pkhex).arceusPp(num), allows: key => conflicts.allows(key),
      });
      const held = checkSerebiiHeld({ serebii, formes: bag.formeSnapshots, species: bag.speciesSnapshots, presence: bag.presence });
      const swsh = bag.presence['sword-shield']?.moves;
      const crit = checkSerebiiCrit({
        serebii, moves, swshRoster: new Set([...(swsh?.present ?? []), ...(swsh?.unknown ?? [])]),
        swshCritRatio: id => (pkmnMoveEffects(moves[id]!, 8, 'sword-shield') as { critRatio?: number } | undefined)?.critRatio,
      });
      const championsMoves = bag.presence.champions?.moves;
      const champions = checkSerebiiChampions({
        serebii, moves, roster: new Set([...(championsMoves?.present ?? []), ...(championsMoves?.unknown ?? [])]),
        modPp: id => championsModPp(moves[id]?.sourceIds.showdown),
        gen9Pp: id => { const showdown = moves[id]?.sourceIds.showdown; return showdown === undefined ? undefined : loadBase(9).move(showdown)?.pp; },
        allows: key => conflicts.allows(key),
      });
      const championsReport: Finding = {
        severity: 'report', check: 'serebii:champions',
        message: `Champions PP: ${champions.verified} of ${serebii.data.champions.moves.length} listed moves equal the mod's rule, ${champions.changed} differ from Generation 9; the updated attacks page has ${champions.updatedChanged} of ${serebii.data.champions.updated.length} changed; not listed, rule value used: ${champions.unlisted.join(', ') || 'none'}`,
      };
      const abilities = checkSerebiiChampionsAbilities({
        serebii, formes: bag.formeSnapshots, presence: bag.presence.champions, allows: key => conflicts.allows(key),
      });
      const abilitiesReport: Finding = {
        severity: 'report', check: 'serebii:champions-abilities',
        message: `Champions abilities: the ${serebii.data.champions.species.length} species pages list ${abilities.union} distinct abilities; pkdex reads ${abilities.present} present and ${abilities.unknown} unknown for Champions; ${abilities.speciesEqual} of ${serebii.data.champions.species.length} species have the same ability set in pkdex's formes`,
      };
      return { serebiiFindings: [...checked.findings, ...held, ...crit.findings, ...champions.findings, championsReport, ...abilities.findings, abilitiesReport], serebiiDisagreements: [...checked.disagreements.map(d => ({ ...d })), ...champions.disagreements.map(d => ({ group: 'champions', ...d }))] };
    },
  }),
  step({
    name: 'pret-check',
    inputs: ['pret', 'pkhex', 'formeSnapshots', 'speciesSnapshots', 'itemSnapshots', 'formesBase'],
    outputs: ['pretFindings', 'pretComparisons', 'pretCompared'],
    run: async bag => {
      const checked = checkPret({
        pret: bag.pret,
        pkhex: bag.pkhex,
        formes: bag.formeSnapshots,
        species: bag.speciesSnapshots,
        itemIds: new Set(Object.keys(bag.itemSnapshots)),
        held: bag.formesBase,
      });
      return { pretFindings: checked.findings, pretComparisons: checked.comparisons, pretCompared: checked.compared };
    },
  }),
  step({
    name: 'history',
    inputs: ['shopPrices', 'rawGames', 'rawSpecies', 'rawMoveValues', 'rawMoveChanges', 'rawPokemonTraits', 'rawStatPast', 'rawTypePast', 'rawAbilityPast', 'rawEfficacy', 'rawEfficacyPast', 'rawShowdownMod', 'zaTextport', 'pkhex', 'xdCode', 'presence', 'mechanicsTable', 'moveSnapshots', 'formeSnapshots', 'speciesSnapshots', 'typeSnapshots', 'abilitySnapshots', 'presenceComparisons', 'shadowComparisons', 'pretComparisons', 'almars', 'pret', 'serebii', 'bulbapedia', 'itemSnapshots', 'rawItemPrices'],
    outputs: ['history', 'historySnapshot', 'historyGranularity', 'historyFindings', 'arceusVetoes'],
    async run(bag) {
      const devices = new SimulatorDevices(DeviceTableSchema.parse(await loadJson('tables/simulator-devices.json')).entries);
      const targets = new MoveTargets(TargetTableSchema.parse(await loadJson('tables/pokeapi-move-targets.json')).entries);
      const games = bag.rawGames;
      const conflicts = await loadHistoryConflicts(repoFile('exceptions').pathname);
      const built = resolveHistory({
        games,
        overrides: pokeapiOverrides(conflicts, historyGroups(games)),
        moves: bag.moveSnapshots,
        formes: bag.formeSnapshots,
        species: bag.speciesSnapshots,
        types: bag.typeSnapshots,
        abilities: bag.abilitySnapshots,
        pokeapi: {
          pokemon: bag.rawSpecies,
          moveValues: bag.rawMoveValues,
          moveChanges: bag.rawMoveChanges,
          pokemonTraits: bag.rawPokemonTraits,
          statPast: bag.rawStatPast,
          typePast: bag.rawTypePast,
          abilityPast: bag.rawAbilityPast,
          efficacy: bag.rawEfficacy,
          efficacyPast: bag.rawEfficacyPast,
        },
        za: readZaMod(bag.rawShowdownMod),
        zat: bag.zaTextport,
        pkhex: bag.pkhex,
        xd: bag.xdCode,
        almars: bag.almars,
        pret: bag.pret,
        serebii: bag.serebii,
        bulbapedia: bag.bulbapedia,
        rosters: bag.presence,
        mechanics: mechanicStates(bag.mechanicsTable),
        unreleasedHidden: await loadExceptions('unreleased-hidden', repoFile('exceptions').pathname),
        devices,
        targets,
        prices: { items: bag.itemSnapshots, rows: bag.rawItemPrices, sources: buyPriceSources(bag.zaTextport, bag.almars), fills: priceFills(bag.shopPrices, materialPrices(bag.bulbapedia), hyperBerryPrices(bag.bulbapedia.berryPages())) },
      });
      const findings = [
        ...checkConflictEntries(conflicts, new Set(historyGroups(games).keys())),
        ...checkOverrideKeys(conflicts, historyGroups(games)),
        ...checkConflicts([...built.comparisons, ...(bag.presenceComparisons), ...(bag.shadowComparisons), ...(bag.pretComparisons)], conflicts),
        ...devices.findings(),
        ...targets.findings(),
      ];
      return { history: built.values, historySnapshot: built.snapshot, historyGranularity: built.granularity, historyFindings: findings, arceusVetoes: built.arceusVetoes };
    },
  }),
  step({
    name: 'version-group-granularity',
    inputs: ['versionGroupSnapshots', 'historyGranularity', 'formeSnapshots', 'moveSnapshots', 'abilitySnapshots', 'itemSnapshots', 'rawShowdownMod', 'presenceCoverageTable', 'mechanicsTable', 'presenceDebutGroups'],
    outputs: ['versionGroups'],
    async run(bag) {
      const exceptions = await loadExceptions('presence-unknown', repoFile('exceptions').pathname);
      const groups = new Set(Object.keys(bag.versionGroupSnapshots));
      return {
        versionGroups: buildGranularity({
          versionGroups: bag.versionGroupSnapshots,
          resolved: bag.historyGranularity,
          formes: bag.formeSnapshots,
          moves: bag.moveSnapshots,
          abilities: bag.abilitySnapshots,
          items: bag.itemSnapshots,
          za: readZaMod(bag.rawShowdownMod),
          coverage: coverageStates(bag.presenceCoverageTable),
          abilitiesMechanic: abilitiesMechanics(bag.mechanicsTable),
          debutGroups: bag.presenceDebutGroups,
          // A malformed key is reported by the presence step.
          citedExceptions: citedOverrides(exceptions.entries().map(e => e.key), groups),
        }),
      };
    },
  }),
  step({
    name: 'formes-history',
    inputs: ['formeSnapshots', 'speciesSnapshots', 'history', 'historySnapshot', 'versionGroups', 'presence', 'moveSnapshots', 'abilitySnapshots', 'rawPkhexEvent', 'rawPkhexSpecial', 'rawSerebiiGifts', 'bulbapedia'],
    outputs: ['formes', 'species', 'giftFindings'],
    async run(bag) {
      const built = buildFormeHistory({
        formes: bag.formeSnapshots,
        species: bag.speciesSnapshots,
        groups: bag.versionGroups,
        rosters: bag.presence,
        settled: bag.history,
        snapshot: bag.historySnapshot,
      });
      const gifts = await giftEvents(bag, built.formes);
      return { ...built, formes: addReversions(gifts.formes), giftFindings: gifts.findings };
    },
  }),
  step({
    name: 'types-history',
    inputs: ['typeSnapshots', 'history', 'versionGroups'],
    outputs: ['types'],
    run: bag => ({ types: buildTypeHistory(bag.typeSnapshots, (bag.history).type, bag.versionGroups) }),
  }),
  step({
    name: 'status-conditions',
    inputs: ['versionGroups', 'types', 'moves'],
    outputs: ['statusConditions'],
    run: bag => ({ statusConditions: buildStatusConditions(bag.versionGroups, bag.types, new Set(Object.keys(bag.moves))) }),
  }),
  step({
    name: 'moves-history',
    inputs: ['moveSnapshots', 'history', 'versionGroupSnapshots', 'serebii', 'bulbapedia', 'arceusVetoes', 'rawMoveFlavorText', 'presence', 'moveContests'],
    outputs: ['moves', 'arceusEffectFindings'],
    async run(bag) {
      const redactions = await loadRepoRedactions();
      const moves = bag.moveSnapshots;
      const { serebii } = bag;
      const { bulbapedia } = bag;
      const omitted: string[] = [];
      const history = buildMoveHistory({
        moves,
        groups: Object.keys(bag.versionGroupSnapshots),
        resolved: (bag.history).move,
        redacted: (id, field) => (field === 'effect' || field === 'shortEffect') && redactions.text('move', id, field, field) === undefined,
        serebii,
        bulbapedia,
        onArceusStyleOmitted: (id, value) => omitted.push(`${id}:${value}`),
      });
      const vetoFindings: Finding[] = Object.entries(bag.arceusVetoes).filter(([, values]) => values.length > 0).map(([veto, values]) => ({
        severity: 'report', check: `arceus-effects:${veto}`, message: [...values].sort().join(', '),
      }));
      return {
        arceusEffectFindings: [...vetoFindings,
          ...(omitted.length > 0 ? [{ severity: 'report' as const, check: 'arceus-effects:style-omitted', message: omitted.sort().join(', ') }] : []),
          ...checkArceusStyleValues(history)],
        moves: attach(addFlavorText({
          kind: 'move', records: addStatusCures(addNameHistory('move', history, bag.bulbapedia.entities('move'), bag.versionGroupSnapshots, bag.presence), bag.versionGroupSnapshots, bag.presence), rows: bag.rawMoveFlavorText, bulbapedia: bag.bulbapedia.descriptions('move'),
          groups: bag.versionGroupSnapshots, presence: bag.presence, redactions,
        }), 'contests', bag.moveContests),
      };
    },
  }),
  step({
    name: 'abilities-history',
    inputs: ['abilitySnapshots', 'versionGroups', 'presence', 'rawAbilityFlavorText', 'rawAbilityChanges', 'bulbapedia'],
    outputs: ['abilities'],
    async run(bag) {
      const redactions = await loadRepoRedactions();
      return { abilities: addFlavorText({
        kind: 'ability', records: addNameHistory('ability', buildAbilityHistory(bag.abilitySnapshots, bag.versionGroups, bag.presence, redactions, bag.rawAbilityChanges), bag.bulbapedia.entities('ability'), bag.versionGroups, bag.presence), rows: bag.rawAbilityFlavorText,
        bulbapedia: bag.bulbapedia.descriptions('ability'), groups: bag.versionGroups, presence: bag.presence, redactions,
      }) };
    },
  }),
  step({
    name: 'rules',
    inputs: ['versionGroups'],
    outputs: ['statRules', 'battleRules'],
    run: bag => ({ statRules: buildStatRules(bag.versionGroups), battleRules: buildBattleRules(bag.versionGroups) }),
  }),
  step({
    name: 'contests',
    inputs: ['moveSnapshots', 'bulbapedia', 'rawMoveContests', 'rawContestTypes', 'rawContestEffects', 'rawSuperContestEffects', 'rawContestCombos', 'rawSuperContestCombos', 'rawPret'],
    outputs: ['moveContests', 'contests'],
    run(bag) {
      const built = buildContests({
        moves: Object.values(bag.moveSnapshots), moveContests: bag.rawMoveContests, types: bag.rawContestTypes, effects: bag.rawContestEffects, superEffects: bag.rawSuperContestEffects,
        combos: bag.rawContestCombos, superCombos: bag.rawSuperContestCombos, spectacularMove: id => bag.bulbapedia.spectacularMove(id),
        spectacularCombos: bag.bulbapedia.spectacularCombos(), show: bag.bulbapedia.superContestShow(),
      });
      checkPretContests(bag.rawPret, Object.values(bag.moveSnapshots), built.moves);
      return { moveContests: built.moves, contests: built.file };
    },
  }),
  step({
    name: 'berries',
    inputs: ['itemSnapshots', 'bulbapedia', 'rawBerries', 'rawPret', 'rawCookingChecks'],
    outputs: ['berries', 'farmHarvests'],
    async run(bag) {
      const items = Object.values(bag.itemSnapshots);
      const zaItems = ZaItemMapSchema.parse(await loadJson('tables/za-textport-items.json'));
      const conflicts = await loadExceptions('history-conflicts');
      const pages = checkPkhexDonutBerries(bag.bulbapedia.berryPages(), bag.rawCookingChecks.donutBerries, new Map(zaItems.entries.map(e => [e.id, e.item])), key => conflicts.allows(key));
      const berries = buildBerries({ items, rows: bag.rawBerries, pages, curry: bag.bulbapedia.curryRarities(), corrections: yieldCorrections });
      checkPretBerries(bag.rawPret, berries);
      return {
        berries,
        farmHarvests: buildFarmHarvests(bag.bulbapedia.farmHarvests(), items),
      };
    },
  }),
  step({
    name: 'cooking',
    inputs: ['itemSnapshots', 'formeSnapshots', 'speciesSnapshots', 'bulbapedia', 'rawCookingChecks', 'berries'],
    outputs: ['cooking', 'cookingFindings'],
    async run(bag) {
      const conflicts = await loadExceptions('history-conflicts');
      const built = buildCooking({
        ...bag.bulbapedia.cooking(), berryRarity: bag.bulbapedia.curryRarities(), checks: bag.rawCookingChecks,
        npcRows: bag.bulbapedia.pokeblockNpcResults(), berries: bag.berries, excused: key => conflicts.allows(key),
        items: new Set(Object.keys(bag.itemSnapshots)),
        forme: id => (bag.formeSnapshots[id] ? id : bag.speciesSnapshots[id]?.formes[0]),
      });
      return { cooking: built.cooking, cookingFindings: built.findings };
    },
  }),
  step({
    name: 'eateries',
    inputs: ['itemSnapshots', 'typeSnapshots', 'rawLocations', 'bulbapedia', 'rawEateryChecks', 'cooking'],
    outputs: ['eateries', 'eateryFindings'],
    async run(bag) {
      const conflicts = await loadExceptions('history-conflicts');
      const built = buildEateries({
        ...bag.bulbapedia.eateries(), ...bag.bulbapedia.eateryRewards(), checks: bag.rawEateryChecks, excused: key => conflicts.allows(key),
        items: new Set(Object.keys(bag.itemSnapshots)), types: new Set(Object.keys(bag.typeSnapshots)),
        locations: new Set([...OWN_LOCATIONS.map(([id]) => id), ...bag.rawLocations.map(l => toId(l.name))]),
        mealPowers: new Set(bag.cooking.sandwiches.powers.map(p => p.id)), pokeblockColors: bag.cooking.pokeblocks.remake.berries,
      });
      return { eateries: built.eateries, eateryFindings: built.findings };
    },
  }),
  step({
    name: 'side-features',
    inputs: ['itemSnapshots', 'formeSnapshots', 'bulbapedia', 'rawPelagoChecks', 'rawAmieChecks', 'cooking'],
    outputs: ['sideFeatures', 'sideFeatureFindings'],
    async run(bag) {
      const built = buildSideFeatures({
        ...bag.bulbapedia.sideFeatures(), checks: bag.rawPelagoChecks, amie: bag.bulbapedia.amie(), amieChecks: bag.rawAmieChecks,
        puffs: new Set(bag.cooking['poke-puffs'].puffs), items: new Set(Object.keys(bag.itemSnapshots)), formes: new Set(Object.keys(bag.formeSnapshots)),
      });
      return { sideFeatures: built.sideFeatures, sideFeatureFindings: built.findings };
    },
  }),
  step({
    name: 'battle-facilities',
    inputs: ['itemSnapshots', 'moveSnapshots', 'abilitySnapshots', 'typeSnapshots', 'speciesSnapshots', 'locations', 'bulbapedia', 'rawPretFacilities'],
    outputs: ['battleFacilities', 'battleFacilityFindings', 'facilityClasses'],
    async run(bag) {
      const forms = await loadJson('tables/facility-forms.json');
      const pretItems = (await loadJson('tables/pret-trainers.json')).items as Record<string, string>;
      const context = trainerContext({
        notes: { notes: {}, ignored: [], unstated: [], headings: {} }, editions: { pages: {}, tournaments: {} }, facilities: {}, pageGames: {}, pagePlaces: {}, forms: { ...await loadJson('tables/bulbapedia-forms.json'), ...forms },
        species: bag.speciesSnapshots,
        items: new Set(Object.keys(bag.itemSnapshots)),
        moves: new Set(Object.keys(bag.moveSnapshots)),
        abilities: new Set(Object.keys(bag.abilitySnapshots)),
        types: new Set(Object.keys(bag.typeSnapshots)),
        locations: bag.locations,
        aliases: buildAliases({ moves: bag.moveSnapshots, abilities: bag.abilitySnapshots, items: bag.itemSnapshots }, {}),
      });
      const built = buildBattleFacilities({
        pages: bag.bulbapedia.facilityPages(),
        pret: bag.rawPretFacilities,
        // pret writes a few items by their older constants.
        names: facilityNames({ ...context, item: name => context.item(pretItems[name.toUpperCase()] ?? name) }, forms, Object.keys(bag.speciesSnapshots)),
        table: await loadJson('tables/battle-facilities.json') as FacilityFileTable,
      });
      return {
        battleFacilities: built.files,
        facilityClasses: built.classes,
        battleFacilityFindings: built.findings.map(message => ({ severity: 'report' as const, check: 'battle-facilities', message })),
      };
    },
  }),
  step({
    name: 'items-history',
    inputs: ['itemSnapshots', 'versionGroups', 'presence', 'moveSnapshots', 'history', 'rawItemFlavorText', 'bulbapedia', 'berries'],
    outputs: ['items'],
    async run(bag) {
      const redactions = await loadRepoRedactions();
      return { items: attach(addFlavorText({
        kind: 'item', records: addNameHistory('item', buildItemHistory(bag.itemSnapshots, bag.versionGroups, bag.presence, bag.moveSnapshots, bag.history.item!, redactions), bag.bulbapedia.entities('item'), bag.versionGroups, bag.presence),
        rows: bag.rawItemFlavorText, bulbapedia: bag.bulbapedia.descriptions('item'), groups: bag.versionGroups, presence: bag.presence, redactions,
      }), 'berry', bag.berries) };
    },
  }),
  step({
    name: 'trainers',
    inputs: ['itemSnapshots', 'moveSnapshots', 'abilitySnapshots', 'typeSnapshots', 'speciesSnapshots', 'formeSnapshots', 'locations', 'versionGroups', 'moves', 'abilities', 'items', 'bulbapedia', 'rawPretTrainers', 'rawZaTrainers', 'facilityClasses', 'rawPretFacilities'],
    outputs: ['trainers', 'trainerFindings'],
    async run(bag) {
      const conflicts = new Set((await loadJson('tables/trainer-conflicts.json')).conflicts as string[]);
      const historyConflicts = await loadExceptions('history-conflicts');
      const groupOf = new Map(Object.entries(bag.versionGroups).flatMap(([id, g]) => g.versions.map(game => [game as string, id] as const)));
      const facilities = await loadJson('tables/trainer-facilities.json');
      const shadows = new Set(Object.entries(bag.formeSnapshots).flatMap(([id, forme]) => (forme.shadowPokemon ?? []).map(({ game }) => `${id} ${game}`)));
      const items = new Set(Object.keys(bag.itemSnapshots));
      const moves = new Set(Object.keys(bag.moveSnapshots));
      const zaForms = FormeMapSchema.parse(await loadJson('tables/za-textport-formes.json')).entries;
      const zaItems = ZaItemMapSchema.parse(await loadJson('tables/za-textport-items.json'));
      const moveOf = new Map(Object.entries(bag.moveSnapshots).map(([id, m]) => [m.num, id]));
      const formeOf = zaFormes(zaForms, AlphaRowsSchema.parse(await loadJson('tables/za-alpha-rows.json')).appearances);
      const itemOf = new Map(zaItems.entries.map(e => [e.id, e.item]));
      const required = <K>(map: ReadonlyMap<K, string>, key: K, what: string): string => {
        const found = map.get(key);
        if (!found) throw new Error(`trainers: za-textport ${what} ${String(key)} has no pkdex id`);
        return found;
      };
      const built = buildTrainers({
        facilityClasses: bag.facilityClasses,
        za: {
          data: bag.rawZaTrainers,
          forme: (national, form) => required(formeOf, `${national}:${form}`, 'forme'),
          move: num => required(moveOf, num, 'move'),
          item: num => required(itemOf, num, 'item'),
          ...(await loadJson('tables/za-trainer-suffixes.json') as Pick<ZaTrainerInput, 'suffixes' | 'partner'>),
        },
        towers: {
          trainers: bag.rawPretFacilities.towers,
          classes: (await loadJson('tables/pret-trainers.json')).towerClasses as Record<string, string[]>,
          names: await loadJson('tables/pret-trainers.json') as TowerInput['names'],
          forme: id => {
            const snapshot = bag.speciesSnapshots[bag.formeSnapshots[id]!.species]!;
            const of = Dex.forGen(3).species.get(id).abilities;
            const ratio = snapshot.genderRatio;
            return {
              num: snapshot.num,
              abilities: [of[0], of[1]].flatMap(name => (name ? [toId(name)] : [])),
              ...(typeof ratio === 'object' && { femaleUnder: ratio.female === 8 ? 256 : Math.max(0, ratio.female * 32 - 1) }),
            };
          },
          species: bag.speciesSnapshots,
          moves,
          items,
          recorded: key => historyConflicts.allows(key),
        },
        pret: {
          data: bag.rawPretTrainers,
          table: await loadJson('tables/pret-trainers.json'),
          numberOf: forme => bag.speciesSnapshots[bag.formeSnapshots[forme]!.species]!.num,
          species: bag.speciesSnapshots,
          moves,
          items,
        },
        pages: bag.bulbapedia.trainerPages(),
        context: trainerContext({
          notes: await loadJson('tables/trainer-conditions.json'),
          editions: await loadJson('tables/trainer-editions.json'),
          facilities: facilities.pages as TrainerFacilities,
          pageGames: facilities.games as Record<string, string[]>,
          pagePlaces: facilities.places as Record<string, string>,
          forms: await loadJson('tables/bulbapedia-forms.json'),
          species: bag.speciesSnapshots,
          items,
          moves,
          abilities: new Set(Object.keys(bag.abilitySnapshots)),
          types: new Set(Object.keys(bag.typeSnapshots)),
          locations: bag.locations,
          aliases: buildAliases({ moves: bag.moves, abilities: bag.abilities, items: bag.items }, {}),
        }),
        ids: (await loadJson('tables/trainer-ids.json')).ids as TrainerIds,
        recorded: key => conflicts.has(key),
        isShadow: (forme, game) => shadows.has(`${forme} ${game}`),
        versionGroup(game) {
          const group = groupOf.get(game);
          if (!group) throw new Error(`trainers: ${game} is in no version group`);
          return group;
        },
      });
      const covered = await loadJson('tables/trainer-coverage.json') as TrainerCoverageTable;
      const listed = new Set([...covered.present, ...covered.partial]);
      const unlisted = new Set(built.games.filter(game => !listed.has(game)));
      if (unlisted.size > 0) throw new Error(`trainers: tables/trainer-coverage.json does not list ${[...unlisted].join(', ')}`);
      if (built.unnumbered.length > 0) throw new Error(`trainers: tables/trainer-ids.json does not number ${built.unnumbered.length} battles, such as ${built.unnumbered.slice(0, 10).join(', ')}`);
      return {
        trainers: built.files,
        trainerFindings: [
          ...built.leftovers.map(l => ({ severity: 'report' as const, check: 'trainer-leftovers', message: `${l.page}: ${l.reason} (${l.count})` })),
          { severity: 'report' as const, check: 'za-unnamed-trainers', message: `${built.unnamed.length} Z-A rows have no Bulbapedia team, so they ship without a name or place` },
          ...built.unjoinedTowers.map(row => ({ severity: 'report' as const, check: 'pret-tower-rows', message: row })),
          ...built.unproven.map(suffix => ({ severity: 'report' as const, check: 'za-unproven-suffixes', message: `no joined team bears out the trainer ID ending ${suffix}` })),
          ...[...Map.groupBy(built.unjoined, row => `${row.repo} ${row.class}: ${row.reason}`)].map(([what, rows]) => ({ severity: 'report' as const, check: 'pret-trainer-rows', message: `${what}: ${rows.map(r => r.id).join(', ')}` })),
        ],
      };
    },
  }),
  step({
    name: 'places',
    inputs: ['itemSnapshots', 'locations', 'versionGroupSnapshots', 'bulbapedia', 'zaTextport', 'rawPret'],
    outputs: ['shops', 'itemPickups', 'shopPrices', 'placeFindings'],
    async run(bag) {
      const built = buildPlaces({
        pages: bag.bulbapedia.placePages(),
        tables: await loadJson('tables/place-pages.json') as PlaceTables,
        locations: bag.locations,
        items: new Set(Object.keys(bag.itemSnapshots)),
        aliases: buildAliases({ moves: {}, abilities: {}, items: bag.itemSnapshots }, {}).items ?? {},
        versionGroups: bag.versionGroupSnapshots,
        screws: bag.zaTextport.colorfulScrews(),
        pret: Object.fromEntries(PRET_TABLES.map(table => [PRET_GROUP[table].group, bag.rawPret.prices[table]])),
      });
      return {
        shops: built.shops,
        itemPickups: built.pickups,
        shopPrices: built.prices,
        placeFindings: Object.entries(built.leftovers).map(([message, count]) => ({ severity: 'report' as const, check: 'place-leftovers', message: `${message} (${count})` })),
      };
    },
  }),
];

/** Gives each record that `values` names the field `key`. */
function attach<R, K extends string, V>(records: Record<string, R>, key: K, values: Readonly<Record<string, V>>): Record<string, R & { [P in K]?: V }> {
  return Object.fromEntries(Object.entries(records).map(([id, record]) => [id, values[id] ? { ...record, [key]: values[id] } : record])) as Record<string, R & { [P in K]?: V }>;
}

/** The prices no other source gives, by version group and item id: the shops', then the Legends: Arceus item pages' and Hyper Berry pages'. */
export function priceFills(...fills: PriceSources['fills'][]): PriceSources['fills'] {
  const out: Record<string, Record<string, PriceSources['fills'][string][string]>> = {};
  for (const fill of fills) {
    for (const [group, prices] of Object.entries(fill)) {
      const held = (out[group] ??= {});
      // A page can give only the sell price of an item whose buy price a shop gives.
      for (const [id, price] of Object.entries(prices)) held[id] = { ...held[id], ...price };
    }
  }
  return out;
}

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
  undergroundLevels: 'underground-levels.json',
  formeSpecialEncounters: 'forme-special-encounters.json',
  shops: 'shops.json',
  itemPickups: 'item-pickups.json',
  formeRaids: 'forme-raids.json',
  formeEventOutbreaks: 'forme-event-outbreaks.json',
  formeDrops: 'forme-drops.json',
  dropTiers: 'drop-tiers.json',
  moves: 'moves.json',
  natures: 'natures.json',
  cap: 'cap.json',
  special: 'special.json',
  competitive: 'competitive.json',
  pokedexes: 'pokedexes.json',
  speciesPokedexes: 'species-pokedexes.json',
  pokedexCoverage: 'pokedex-coverage.json',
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
  contests: 'contests.json',
  farmHarvests: 'farm-harvests.json',
  cooking: 'cooking/',
  eateries: 'eateries/',
  trainers: 'trainers/',
  battleFacilities: 'battle-facilities/',
  statRules: 'stat-rules.json',
  battleRules: 'battle-rules.json',
  conquestSpecies: 'conquest-species.json',
  conquestMoves: 'conquest-moves.json',
  conquestAbilities: 'conquest-abilities.json',
  conquestWarriors: 'conquest-warriors.json',
  conquestSkills: 'conquest-skills.json',
  conquestKingdoms: 'conquest-kingdoms.json',
  conquestEpisodes: 'conquest-episodes.json',
};
