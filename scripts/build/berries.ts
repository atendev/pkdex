import { marker } from '../history/markers.ts';
import type { BerryPage, FarmCrop, FarmHarvestRow } from '../history/bulbapediaBerries.ts';
import { BERRY_NAMES, E_READER_BERRIES, type BerryPageExtract } from '../history/bulbapediaBerryPages.ts';
import type { RawBerry, RawBerryRow } from '../pipeline/rawTypes.ts';
import { toId } from '../ids/toId.ts';
import type { BerryFlavor } from '../../src/records.ts';
import type { Missing } from '../../src/missing.ts';

const FLAVORS: readonly BerryFlavor[] = ['spicy', 'dry', 'sweet', 'bitter', 'sour'];

export interface Yield { min: number; max: number }

export interface BerryGrowthRow {
  versionGroups: string[];
  place?: 'dream-world';
  hours: number | Missing;
  yield?: Yield | Missing;
  yieldByPhase?: number[];
  soilDrying?: { percent: number; everyHours: number };
  perWatering?: number;
  perWeeding?: number;
  perPest?: number;
  pest?: string;
  mutatesFrom?: string[];
}

export interface BerryTasteRow {
  versionGroups: string[];
  flavors: Partial<Record<BerryFlavor, number>> | Missing;
  smoothness?: number | Missing;
}

/** One row of `tables/berry-yield-corrections.json`: a BDSP yield the wiki files under `yield` in place of `yield8`. */
export interface YieldCorrection { id: string; min: number; max: number; reason: string }

export interface BerryInput {
  /** The item id, such as `kee-berry`. */
  id: string;
  page: BerryPage;
  curryRarity?: number;
  mutatesFrom?: readonly string[];
  correction?: YieldCorrection;
}

const berryId = (name: string) => `${toId(name)}-berry`;

/** The pairs of parents each Berry comes from in X and Y, by result id. The wiki states a pair on a parent's page. */
export function mutations(pages: Readonly<Record<string, BerryPage>>): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const [id, { mutation }] of Object.entries(pages)) {
    if (!mutation) continue;
    const result = berryId(mutation.into);
    const pair = [id, berryId(mutation.with)].sort();
    if (out[result] && out[result]!.join() !== pair.join()) throw new Error(`berries: two pairs of parents for ${result}: ${out[result]!.join(' + ')} and ${pair.join(' + ')}`);
    out[result] = pair;
  }
  return out;
}

function growthRows({ id, page, mutatesFrom, correction }: BerryInput): BerryGrowthRow[] {
  const g = page.growth ?? {};
  const num = (key: string) => g[key] as number | undefined;
  const range = (key: string): Yield | undefined => {
    const value = g[key] as [number, number] | undefined;
    return value && { min: value[0], max: value[1] };
  };
  const need = <T>(value: T | undefined, key: string): T => {
    if (value === undefined) throw new Error(`berries: ${id} has no ${key}`);
    return value;
  };
  if (correction && (g.yield8 !== undefined || g.yield === undefined)) throw new Error(`berries: the page of ${id} is fixed, so remove its row from tables/berry-yield-corrections.json`);
  if (!correction && g.yield !== undefined) throw new Error(`berries: ${id} has a yield filed under no game`);

  const rows: BerryGrowthRow[] = [];
  if (g.growth3 !== undefined) rows.push({ versionGroups: ['ruby-sapphire', 'emerald'], hours: num('growth3')!, yield: need(range('yield3'), 'yield3') });
  if (g.growth4 !== undefined) {
    const hours = num('growth4')!;
    const percent = need(num('drain4'), 'drain4');
    rows.push({ versionGroups: ['diamond-pearl', 'platinum', 'heartgold-soulsilver'], hours, yield: need(range('yield4'), 'yield4'), soilDrying: { percent, everyHours: 1 } });
    // Dream World soil dries by the same share every 3 hours, and a Berry takes 1.5 times as long (the BerryGrowth template).
    rows.push({ versionGroups: ['black-white', 'black-2-white-2'], place: 'dream-world', hours: num('growth5') ?? hours * 1.5, yield: range('yield5') ?? marker('no-source'), soilDrying: { percent, everyHours: 3 } });
  }
  if (g.growthXY !== undefined) {
    rows.push({
      versionGroups: ['x-y'], hours: num('growthXY')!, yield: need(range('yieldXY'), 'yieldXY'),
      perWatering: need(num('waterXY'), 'waterXY'), perWeeding: need(num('weedXY'), 'weedXY'), perPest: need(num('pestXY'), 'pestXY'),
      pest: toId(need(page.pest, 'pestXY_species')),
      ...(mutatesFrom ? { mutatesFrom: [...mutatesFrom] } : {}),
    });
  }
  if (g.growthORAS !== undefined) rows.push({ versionGroups: ['omega-ruby-alpha-sapphire'], hours: num('growthORAS')!, yield: need(range('yieldORAS'), 'yieldORAS') });
  if (g.growth7 !== undefined) {
    rows.push({ versionGroups: ['sun-moon', 'ultra-sun-ultra-moon'], hours: num('growth7')!, yieldByPhase: [1, 2, 3].map(n => need(num(`yield7-${n}`), `yield7-${n}`)) });
  }
  const bdsp = correction ? { min: correction.min, max: correction.max } : range('yield8');
  // Every Berry X and Y grow is also in Brilliant Diamond and Shining Pearl, so one with no number there holds markers.
  if (g.growth8 !== undefined || g.growthXY !== undefined) {
    rows.push({ versionGroups: ['brilliant-diamond-shining-pearl'], hours: num('growth8') ?? marker('no-source'), yield: bdsp ?? marker('no-source') });
  }
  return rows;
}

function tasteRows({ id, page, curryRarity }: BerryInput): BerryTasteRow[] {
  const flavorsOf = (values: number[]) => Object.fromEntries(FLAVORS.flatMap((flavor, i) => (values[i]! > 0 ? [[flavor, values[i]!]] : [])));
  const byGames = new Map(page.flavorRows.map(r => [r.games, r]));
  for (const games of byGames.keys()) if (!['III', 'IV/VIII', 'VIII'].includes(games)) throw new Error(`berries: ${id} has a flavor row for ${games}`);
  const rows: BerryTasteRow[] = [];
  const row = (versionGroups: string[], source: BerryPage['flavorRows'][number]) =>
    rows.push({ versionGroups, flavors: flavorsOf(source.flavors), ...(source.smoothness === undefined ? {} : { smoothness: source.smoothness }) });

  const [third, fourth, eighth] = [byGames.get('III'), byGames.get('IV/VIII'), byGames.get('VIII')];
  if (third) row(['ruby-sapphire', 'emerald', 'firered-leafgreen'], third);
  if (fourth) row(['diamond-pearl', 'platinum', 'heartgold-soulsilver', 'brilliant-diamond-shining-pearl'], fourth);
  // Roseli is not a Generation 4 Berry, so its `VIII` row is Brilliant Diamond and Shining Pearl's. Every other such row is Sword and Shield's alone.
  if (eighth && !fourth && id === 'roseli-berry') row(['brilliant-diamond-shining-pearl'], eighth);
  else if (eighth && !fourth) rows.push({ versionGroups: ['brilliant-diamond-shining-pearl'], flavors: marker('no-source'), smoothness: marker('no-source') });
  const curry = curryRarity === undefined ? undefined : fourth ?? eighth;
  if (curry) rows.push({ versionGroups: ['sword-shield'], flavors: flavorsOf(curry.flavors) });
  return rows;
}

/** The `berry` object of one item from its page, without the fields PokeAPI gives. */
export function buildBerry(input: BerryInput) {
  const growth = growthRows(input);
  const taste = tasteRows(input);
  const { donut } = input.page;
  return {
    ...(growth.length > 0 ? { growth } : {}),
    ...(taste.length > 0 ? { taste } : {}),
    ...(input.curryRarity === undefined ? {} : { curry: { versionGroups: ['sword-shield'], rarity: input.curryRarity } }),
    ...(donut ? {
      donut: {
        versionGroups: ['mega-dimension'],
        flavors: Object.fromEntries((['sweet', 'spicy', 'sour', 'bitter', 'fresh'] as const).flatMap((f, i) => (donut.flavors[i]! > 0 ? [[f, donut.flavors[i]!]] : []))),
        levelBoost: donut.levelBoost,
        calories: donut.calories,
      },
    } : {}),
  };
}

/** PokeAPI's growth time of these two is Generation 7's total; of every other Berry it is the hours per stage, of which there are four. */
const PER_TOTAL: Readonly<Record<string, number>> = { 'kee-berry': 72, 'maranga-berry': 72 };

/**
 * PokeAPI's `growth_time` names no game and supplies nothing. It checks the wiki's Generation 4 hours, and the build fails when the relation between the two changes.
 */
export function checkGrowthTimes(rows: readonly RawBerry[], pages: Readonly<Record<string, BerryPage>>): void {
  const errors: string[] = [];
  let compared = 0;
  for (const id of Object.keys(PER_TOTAL)) if (!rows.some(r => r.id === id)) errors.push(`${id}: no growth_time row`);
  for (const { id, growthTime } of rows) {
    const total = PER_TOTAL[id];
    if (total !== undefined) {
      if (growthTime !== total) errors.push(`${id}: growth_time ${growthTime}, not ${total}`);
      continue;
    }
    const hours = pages[id]?.growth?.growth4;
    compared++;
    if (hours !== growthTime * 4) errors.push(`${id}: growth_time ${growthTime} times 4 is not the ${String(hours)} Generation 4 hours`);
  }
  if (compared !== 64) errors.push(`${compared} Berries compared, not 64`);
  if (errors.length > 0) throw new Error(`berries: ${errors.join('; ')}`);
}

/** The two PokeAPI rows with no English name, by item id. They have no page to check against. */
const UNNAMED_ROWS: ReadonlySet<number> = new Set([2278, 2279]);

const E_READER_EFFECTS: Readonly<Record<string, { kind: 'cure'; status: string } | { kind: 'restore-lowered-stat' }>> = {
  Pumkin: { kind: 'cure', status: 'freeze' }, Drash: { kind: 'cure', status: 'poison' }, Eggant: { kind: 'cure', status: 'infatuation' },
  Yago: { kind: 'cure', status: 'burn' }, Touga: { kind: 'cure', status: 'confusion' }, Ginema: { kind: 'restore-lowered-stat' },
};

/** Ruby and Sapphire's twelve e-Reader Berries. The game has one item for them, `enigma-berry`. */
function eReader(byTitle: ReadonlyMap<string, BerryPageExtract>) {
  return Object.entries(E_READER_BERRIES).map(([name, title]) => {
    const page = byTitle.get(title);
    if (!page) throw new Error(`berries: no page ${title}`);
    const { growth, taste } = buildBerry({ id: `${toId(name)}-berry`, page });
    const third = <T extends { versionGroups: string[] }>(rows: T[] | undefined) => {
      const row = rows?.find(r => r.versionGroups.includes('ruby-sapphire'));
      if (!row) throw new Error(`berries: ${title} has no Ruby and Sapphire values`);
      return [{ ...row, versionGroups: ['ruby-sapphire'] }];
    };
    const heldEffect = E_READER_EFFECTS[name];
    return { name: `${name} Berry`, growth: third(growth), taste: third(taste), ...(heldEffect ? { heldEffect } : {}) };
  });
}

export interface BerriesInput {
  /** Item records, of which only the two ids are read. */
  items: readonly { id: string; sourceIds: { pokeapi?: string } }[];
  rows: readonly RawBerryRow[];
  pages: readonly BerryPageExtract[];
  curry: Readonly<Record<string, number>>;
  corrections: readonly YieldCorrection[];
}

/** The `berry` object of every item that has one, by item id. */
export function buildBerries({ items, rows, pages, curry, corrections }: BerriesInput) {
  const byTitle = new Map(pages.map(p => [p.title, p]));
  const eReaderTitles = new Set(Object.values(E_READER_BERRIES));
  // Every page but the e-Reader ones is one item, its Hyper form included.
  const byItem = Object.fromEntries(pages.filter(p => !eReaderTitles.has(p.title)).map(p => [toId(p.title), p]));
  const known = new Set(items.map(i => i.id));
  const byPokeapi = new Map(items.flatMap(i => (i.sourceIds.pokeapi ? [[i.sourceIds.pokeapi, i.id] as const] : [])));
  const facts = new Map(rows.flatMap(r => {
    const id = byPokeapi.get(r.item.name);
    return id && !UNNAMED_ROWS.has(r.item.id) ? [[id, r] as const] : [];
  }));
  const parents = mutations(byItem);
  const stray = Object.keys(parents).filter(id => !byItem[id]);
  if (stray.length > 0) throw new Error(`berries: mutations name no Berry: ${stray.join(', ')}`);
  for (const id of UNNAMED_ROWS) if (!rows.some(r => r.item.id === id)) throw new Error(`berries: PokeAPI item ${id} has no Berry row to leave out`);
  checkGrowthTimes(rows.filter(r => !UNNAMED_ROWS.has(r.item.id)).map(r => ({ id: byPokeapi.get(r.item.name) ?? r.item.name, growthTime: r.growth_time })), byItem);

  const corrected = new Map(corrections.map(c => [c.id, c]));
  const curried = new Map(Object.entries(curry).map(([name, rarity]) => [berryId(name), rarity]));
  const missing = [...Object.keys(byItem), ...curried.keys(), ...corrected.keys(), ...BERRY_NAMES.map(berryId)].filter(id => !known.has(id) || !byItem[id]);
  if (missing.length > 0) throw new Error(`berries: no item or page for ${[...new Set(missing)].join(', ')}`);

  const out: Record<string, ReturnType<typeof buildBerry> & { size?: number; firmness?: string; eReader?: ReturnType<typeof eReader> }> = {};
  for (const id of [...new Set([...Object.keys(byItem), ...facts.keys()])].sort()) {
    const fact = facts.get(id);
    const page = byItem[id];
    out[id] = {
      ...(fact?.size == null ? {} : { size: fact.size }),
      ...(fact?.berryfirmness ? { firmness: fact.berryfirmness.name } : {}),
      ...(page ? buildBerry({ id, page, curryRarity: curried.get(id), mutatesFrom: parents[id], correction: corrected.get(id) }) : {}),
      ...(id === 'enigma-berry' ? { eReader: eReader(byTitle) } : {}),
    };
  }
  return out;
}

/** The harvests of the Legends: Arceus farm, by id. A crop of `Mint` is any one of the Mints. */
export function buildFarmHarvests(rows: readonly FarmHarvestRow[], items: readonly { id: string; category: string }[]) {
  const known = new Set(items.map(i => i.id));
  const mints = items.filter(i => i.category === 'nature-mints').map(i => i.id).sort();
  const crops = (list: readonly FarmCrop[]) => list.map(({ item, min, max }) => {
    const ids = item === 'Mint' ? mints : [toId(item)];
    const unknown = ids.filter(id => !known.has(id));
    if (ids.length === 0 || unknown.length > 0) throw new Error(`farm: ${item} is not an item`);
    return { items: ids, min, max };
  });
  return Object.fromEntries(rows.map(r => [toId(r.name), {
    id: toId(r.name), name: r.name, versionGroup: 'legends-arceus', cost: r.cost, pokemonToCatch: r.pokemonToCatch,
    ...(r.request === undefined ? {} : { unlockedByRequest: r.request }),
    crops: crops(r.crops),
    ...(r.bumperCrops ? { bumperCrops: crops(r.bumperCrops) } : {}),
  }]));
}
