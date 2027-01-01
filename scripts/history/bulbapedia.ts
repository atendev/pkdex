import type { AmieExtract } from '../build/amie';
import type { DecorRow, MinigameRow, SupremeSourceRow } from './bulbapediaAmie';
import type { AffectionLine, PelagoExtract, PettingExtract } from './bulbapediaPelago';
import { PLACE_PAGE_IDS, type TitledPlacePage } from './bulbapediaPlaces';
import { CHAMPIONS_EVENTS_PAGE_ID, CHAMPIONS_GAME_GIFTS_PAGE_ID, IN_GAME_TRADES_PAGE_ID, ROSTER_RANCH_PAGE_ID, type ChampionsGift, type InGameTrade, type RosterRanchExtract } from './bulbapediaGiftsSource';
import { entityPageId, type EntityExtract } from './bulbapediaNames';
import type { BuffetExtract, CafeRewardRow, FoodCourtRewardRow } from './bulbapediaEateryRewards';
import type { AlolaCafeExtract, CafeItemRow, CafeRow, JuiceBerryRow, PaldeaEateryRow } from './bulbapediaEateries';
import type { CurryExtract, DonutPowerRow, SandwichIngredientRow, SandwichRecipeRow, PokeblockNpcRow } from './bulbapediaCooking';
import type { FarmHarvestRow } from './bulbapediaBerries';
import { TRAINER_PAGE_IDS, type TitledTrainerPage } from './bulbapediaTrainers';
import { BERRY_PAGES_ID, SPECTACULAR_MOVES_ID, type BerryPageExtract, type SpectacularMoveExtract } from './bulbapediaBerryPages';
import type { SpectacularCombo, SuperContestShowRow } from './bulbapediaContests';
import { ARCEUS_MOVE_PAGES, type ArceusMovePageRow } from './arceusNumbers';
import { ACTION_SPEED_PAGE, ARCEUS_MOVES_PAGE, type ActionTimeRow, type ArceusMoveRow } from './arceusStyles';
import { CATCH_TITLES, catchPageId, type CatchExtract, type CatchRow } from './catchExtract';
import { BDSP_CAVE_TITLES, bdspPageId, type BdspExtract, type BdspRow } from './bdspExtract';
import type { EffortLevelExtract, EffortValuesExtract, GritExtract } from './bulbapediaEffort';
import { PRICE_PAGE_PREFIX, type MaterialPrice } from './bulbapediaPrices';
import type { ShadowExtract, ShadowRushExtract } from './bulbapediaShadow';
import type { ShadowPokemonRow } from './bulbapediaShadowPokemon';
import { BULBAPEDIA_PAGES, type BulbapediaData } from './bulbapediaSource';
import facilityPages from '../../tables/facility-pages.json';
import { FACILITY_PAGE_IDS, type FacilityPage } from './bulbapediaFacilityPages';
import { descriptionPageId, type DescriptionExtract, type DescriptionKind, type DescriptionRow } from './bulbapediaText';
import { squash } from './serebiiSource';
import type { SpawnPage, WalkerCourseRow } from './bulbapediaSpawns';
import { ZA_MOVE_PAGES, type ZaEffectRow } from './zaEffects';
import { ZA_MOVES_PAGE, type ZaMoveRow } from './zaMoves';

/** The pages whose rows are read by their own rules. */
const BDSP_KINDS: ReadonlyMap<string, BdspPage['kind']> = new Map([
  ...BDSP_CAVE_TITLES.map(title => [bdspPageId(title), 'cave'] as const),
  [bdspPageId('Great Marsh'), 'great-marsh'],
  [bdspPageId('Honey Tree'), 'honey-tree'],
]);

export interface BdspPage {
  id: string;
  /** A `cave` page is one of the Grand Underground's. */
  kind: 'area' | 'cave' | 'great-marsh' | 'honey-tree';
  rows: readonly BdspRow[];
}

/**
 * The reader over what the build keeps of Bulbapedia: it knows each page's id and shape and joins move rows to move ids. A page that was not read is an error, never an empty list.
 */
export class Bulbapedia {
  private readonly moveRows = new Map<string, ReadonlyMap<string, unknown>>();

  /** `required` is the ids of the pages that must have been read: every page of the build. A test that holds only some pages passes fewer. */
  constructor(private readonly data: BulbapediaData, required: readonly string[] = Object.keys(BULBAPEDIA_PAGES)) {
    const missing = required.filter(id => !(id in data.extracts));
    if (missing.length > 0) throw new Error(`Bulbapedia: the build's pages were not all read: ${missing.join(', ')}`);
  }

  /** The row of the Legends: Arceus move list. */
  arceusMove(moveId: string): ArceusMoveRow | undefined {
    return this.moveRow<ArceusMoveRow>(ARCEUS_MOVES_PAGE, moveId);
  }

  /** The Legends: Arceus block of the move's own page. */
  arceusMovePage(moveId: string): ArceusMovePageRow | undefined {
    return this.moveRow<ArceusMovePageRow>(ARCEUS_MOVE_PAGES, moveId);
  }

  /** The move's action time modifiers. */
  actionTime(moveId: string): ActionTimeRow | undefined {
    return this.moveRow<ActionTimeRow>(ACTION_SPEED_PAGE, moveId);
  }

  /** The effects the Legends: Z-A description on the move's own page states. */
  zaMovePage(moveId: string): ZaEffectRow | undefined {
    return this.moveRow<ZaEffectRow>(ZA_MOVE_PAGES, moveId);
  }

  zaMoves(): readonly ZaMoveRow[] {
    return this.page(ZA_MOVES_PAGE);
  }

  shadowMoves(): ShadowExtract {
    return this.page('shadow-moves');
  }

  shadowRush(): ShadowRushExtract {
    return this.page('shadow-rush');
  }

  shadowPokemon(): ShadowPokemonRow[] {
    return this.page('shadow-pokemon');
  }

  rosterRanch(): RosterRanchExtract {
    return this.page(ROSTER_RANCH_PAGE_ID);
  }

  championsGifts(): ChampionsGift[] {
    return [CHAMPIONS_EVENTS_PAGE_ID, CHAMPIONS_GAME_GIFTS_PAGE_ID].flatMap(id => this.page<ChampionsGift[]>(id));
  }

  inGameTrades(): InGameTrade[] {
    return this.page(IN_GAME_TRADES_PAGE_ID);
  }

  effortLevel(): EffortLevelExtract {
    return this.page('effortLevel');
  }

  grit(): GritExtract {
    return this.page('grit');
  }

  effortValues(): EffortValuesExtract {
    return this.page('effortValues');
  }

  /** The Legends: Arceus price of a drop material. */
  materialPrice(itemId: string): MaterialPrice {
    return this.page(`${PRICE_PAGE_PREFIX}${itemId}`);
  }

  /** The Brilliant Diamond and Shining Pearl wild pages, by id. */
  bdspPages(): BdspPage[] {
    return Object.keys(this.data.extracts).filter(id => id.startsWith('bdsp-')).sort()
      .map(id => ({ id, kind: BDSP_KINDS.get(id) ?? 'area', rows: this.page<BdspExtract>(id).rows }));
  }

  /** The Generation 6 and 7 wild pages. */
  catchPages(): { title: string; rows: readonly CatchRow[] }[] {
    return CATCH_TITLES.map(title => ({ title, rows: this.page<CatchExtract>(catchPageId(title)).rows }));
  }

  spawnPages(id: string): readonly SpawnPage[] {
    return this.page(id);
  }

  walkerCourses(id: string): readonly WalkerCourseRow[] {
    return this.page(id);
  }

  /** The Grand Underground cave pages, in the games' order, each with the zone it is. */
  bdspCaves(): { id: string; zone: string; rows: readonly BdspRow[]; levels: NonNullable<BdspExtract['levels']> }[] {
    return BDSP_CAVE_TITLES.map(title => {
      const id = bdspPageId(title);
      return { id, zone: id.slice('bdsp-'.length), rows: this.page<BdspExtract>(id).rows, levels: this.page<BdspExtract>(id).levels ?? [] };
    });
  }

  cooking(): { recipes: SandwichRecipeRow[]; ingredients: SandwichIngredientRow[]; curry: CurryExtract; donutPowers: DonutPowerRow[] } {
    return { recipes: this.page('sandwich-recipes'), ingredients: this.page('sandwich-ingredients'), curry: this.page('curry-dex'), donutPowers: this.page('donut-powers') };
  }

  eateries(): { paldea: PaldeaEateryRow[]; cafes: CafeRow[]; juiceBerries: JuiceBerryRow[]; alola: AlolaCafeExtract; cafeItems: CafeItemRow[] } {
    return { paldea: this.page('paldea-eateries'), cafes: this.page('za-cafes'), juiceBerries: this.page('juice-berries'), alola: this.page('alola-cafes'), cafeItems: this.page('alola-cafe-items') };
  }

  eateryRewards(): { cafeRewards: CafeRewardRow[]; buffet: BuffetExtract; foodCourt: FoodCourtRewardRow[] } {
    return { cafeRewards: this.page('battle-cafe'), buffet: this.page('battle-buffet'), foodCourt: this.page('mauville-food-court') };
  }

  sideFeatures(): { pelago: PelagoExtract; petting: PettingExtract; affectionLines: AffectionLine[] } {
    return { pelago: this.page('pelago'), petting: this.page('petting'), affectionLines: this.page('affection-lines') };
  }

  amie(): AmieExtract {
    const minigame = (id: string): MinigameRow[] => this.page(id);
    return {
      decor: this.page<DecorRow[]>('amie-decor'),
      minigames: { 'berry-picker': minigame('amie-berry-picker'), 'head-it': minigame('amie-head-it'), 'tile-puzzle': minigame('amie-tile-puzzle') },
      supremeSources: this.page<SupremeSourceRow[]>('amie-supreme-puffs'),
    };
  }

  pokeblockNpcResults(): PokeblockNpcRow[] {
    return this.page('pokeblock-npc');
  }

  berryPages(): BerryPageExtract[] {
    return this.page<BerryPageExtract[]>(BERRY_PAGES_ID);
  }

  /** The curry rarity of each Berry, by its name without "Berry". */
  curryRarities(): Record<string, number> {
    return this.page('berry-curry');
  }

  placePages(): TitledPlacePage[] {
    return PLACE_PAGE_IDS.flatMap(id => this.page<TitledPlacePage[]>(id));
  }

  trainerPages(): TitledTrainerPage[] {
    return TRAINER_PAGE_IDS.flatMap(id => this.page<TitledTrainerPage[]>(id));
  }

  facilityPages(): (FacilityPage & { title: string })[] {
    return FACILITY_PAGE_IDS.flatMap(id => this.page<FacilityPage[]>(id)).map(page => ({ ...page, title: facilityPages.titles[page.page]! }));
  }

  farmHarvests(): FarmHarvestRow[] {
    return this.page('arceus-farm');
  }

  superContestShow(): SuperContestShowRow[] {
    return this.page('super-contest-show');
  }

  spectacularCombos(): SpectacularCombo[] {
    return this.page('spectacular-combos');
  }

  /** The Omega Ruby and Alpha Sapphire contest values, or nothing where the move's page has none. */
  spectacularMove(moveId: string): SpectacularMoveExtract | undefined {
    return this.moveRow<SpectacularMoveExtract>(SPECTACULAR_MOVES_ID, moveId);
  }

  /** The game text the description pages give, by record id. */
  descriptions(kind: DescriptionKind): Record<string, readonly DescriptionRow[]> {
    return Object.fromEntries(this.page<DescriptionExtract[]>(descriptionPageId(kind)).map(e => [e.id, e.rows]));
  }

  /** The older names and bag rows the entity pages give. */
  entities(kind: DescriptionKind): readonly EntityExtract[] {
    return this.page<EntityExtract[]>(entityPageId(kind));
  }

  private page<T>(id: string): T {
    if (!(id in this.data.extracts)) throw new Error(`Bulbapedia ${id}: the page was not read`);
    return this.data.extracts[id] as T;
  }

  private moveRow<T extends { key: string }>(id: string, moveId: string): T | undefined {
    let rows = this.moveRows.get(id) as ReadonlyMap<string, T> | undefined;
    if (!rows) {
      rows = new Map(this.page<T[]>(id).map(r => [r.key, r] as const));
      this.moveRows.set(id, rows);
    }
    return rows.get(squash(moveId));
  }
}
