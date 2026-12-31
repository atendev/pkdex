/**
 * The restaurant, café and stall food (ticket 037). The dishes, café menus, Juice Shoppe Berries and Alola drink tables are extracted from
 * Bulbapedia; the restaurants, juices and malasadas are numbers read by hand from the same pages. A dish description ships only where
 * Serebii has the same words.
 *
 * Bulbapedia revisions: Restaurant Le Nah 4671807, Restaurant Le Yeah 4671808, Restaurant Le Wow 4675313, Sushi High Roller (Lumiose City)
 * 4671809, Juice Shoppe 4664396, Malasada 4690937.
 */
import { toId } from '../ids/toId.ts';
import { buildEateryRewards, type EateryRewardInput } from './eateryRewards.ts';
import { checkSecondSource, comparable } from './lib/secondSource.ts';
import type { AlolaCafeExtract, CafeItemRow, CafeRow, JuiceBerryRow, PaldeaDishRow, PaldeaEateryRow } from '../history/bulbapediaEateries.ts';
import type { EateryChecks, SerebiiMeal } from '../history/eateryChecksSource.ts';
import { marker } from '../history/markers.ts';
import type { Finding } from '../pipeline/report.ts';
import { EateriesSchema, type EateryFiles } from '../schema/eateries.ts';

const SV = ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk'];
const ALOLA = ['sun-moon', 'ultra-sun-ultra-moon'];
const LUMIOSE = 'lumiose-city';

/** Page titles that are not the chain's name. */
const EATERY_NAMES: Readonly<Record<string, string>> = { 'Sushi High Roller (Paldea)': 'Sushi High Roller', 'Kitakami Hall': 'Fried Noodle Stand' };
const EATERY_IDS: Readonly<Record<string, string>> = { 'Sushi High Roller (Paldea)': 'sushi-high-roller-paldea' };
/** Eateries whose page has no location table: one branch each. */
const SINGLE_BRANCH: Readonly<Record<string, string>> = { 'Treasure Eatery': 'medali', 'Blueberry Academy Cafeteria': 'blueberry-academy', 'Kitakami Hall': 'kitakami-hall' };
const DLC: Readonly<Record<string, string>> = {
  'Candy Fruit Stand': 'the-teal-mask', 'Shaved Ice Stand': 'the-teal-mask', 'Ice Cream Stand': 'the-teal-mask', 'Kitakami Hall': 'the-teal-mask',
  'Blueberry Academy Cafeteria': 'the-indigo-disk',
};
/** Dish names that Serebii's page writes differently. */
const SEREBII_DISHES: Readonly<Record<string, string>> = { 'Fizzy Ice Cream': 'Fizzy-Pop Ice Cream', 'Candy Rawst Berry': 'Candy Rawst Berries' };
/** Two Bulbapedia pages have a typo that Serebii and the other pages do not. */
const MENU_SPELLINGS: Readonly<Record<string, string>> = { 'Robstaryu Coffee': 'Robustaryu Coffee' };
const SIDE_MISSION_DRINKS: Readonly<Record<string, number>> = { 'Pantrio Tea': 18 };

type Restaurant = EateryFiles['lumiose-restaurants']['restaurants'][number];
type Format = Restaurant['xy']['meals'][number]['format'];
const meals = (...rows: [Format, number[]][]) => rows.map(([format, turns]) => ({ format, turns }));
const reward = (item: string, count: number) => ({ item, count });

const RESTAURANTS: Omit<Restaurant, 'location'>[] = [
  {
    id: 'restaurant-le-nah', name: 'Restaurant Le Nah',
    xy: { price: 3000, meals: meals(['double', [2, 2, 2]]), perfectReward: reward('tiny-mushroom', 15), discountStyle: 25 },
    legendsZa: { price: 3000, courses: 3, rewards: [reward('tiny-mushroom', 5), reward('exp-candy-s', 3)], condition: { sideMission: 29 } },
  },
  {
    id: 'restaurant-le-yeah', name: 'Restaurant Le Yeah',
    xy: { price: 15000, meals: meals(['triple', [3, 4, 3, 3]], ['rotation', [6, 6, 6, 6]]), perfectReward: reward('big-mushroom', 20), discountStyle: 90 },
    legendsZa: { price: 15000, courses: 5, rewards: [reward('tiny-mushroom', 30), reward('exp-candy-m', 4)], condition: { sideMission: 60 } },
  },
  {
    id: 'restaurant-le-wow', name: 'Restaurant Le Wow',
    xy: {
      price: 100000, meals: meals(['double', [2, 2, 3, 2, 2]], ['triple', [4, 3, 3, 3, 3]], ['rotation', [6, 6, 6, 6, 4]]),
      perfectReward: reward('balm-mushroom', 25), discountStyle: 190, access: { champion: true },
    },
    legendsZa: { price: 100000, courses: 10, rewards: [reward('pearl-string', 10), reward('exp-candy-l', 10)], condition: { sideMission: 94 } },
  },
  {
    id: 'sushi-high-roller-lumiose', name: 'Sushi High Roller',
    xy: {
      price: 500000, meals: meals(['double', [3, 3, 3, 3, 3]], ['triple', [3, 3, 3, 3, 5]], ['rotation', [6, 6, 6, 6, 7]]),
      perfectReward: reward('big-nugget', 25), discountStyle: 255, access: { champion: true, style: 90 },
    },
    legendsZa: {
      price: 30000, courses: 5, rewards: [reward('big-nugget', 2), reward('seed-of-mastery', 1)], condition: { sideMission: 73 },
      opponentsAtOnce: 3, countsForMablesResearch: false,
    },
  },
];

type Juice = EateryFiles['juice-shoppe']['juices'][number];
const effortJuice = (name: string, stat: NonNullable<Juice['stat']>, color: string): Omit<Juice, 'id'> =>
  ({ name, effect: 'effort-values', stat, unitPrice: 100, premade: { min: 4, max: 32, style: 25 }, mix: { kind: 'one-color', color } });
const soda = (name: string, min: number, max: number, style: number, levels: number, items: string[]): Omit<Juice, 'id'> =>
  ({ name, effect: 'level', unitPrice: 10000, premade: { min, max, style }, mix: { kind: 'pair', items, levels } });

const JUICES: Omit<Juice, 'id'>[] = [
  { name: 'Colorful Shake', effect: 'friendship', unitPrice: 100, premade: { min: 10, max: 100, style: 0 }, mix: { kind: 'two-colors' } },
  effortJuice('Purple Juice', 'hp', 'purple'), effortJuice('Red Juice', 'atk', 'red'), effortJuice('Yellow Juice', 'def', 'yellow'),
  effortJuice('Blue Juice', 'spa', 'blue'), effortJuice('Green Juice', 'spd', 'green'), effortJuice('Pink Juice', 'spe', 'pink'),
  soda('Rare Soda', 1, 3, 90, 3, ['lansat-berry', 'starf-berry']),
  soda('Ultra Rare Soda', 4, 5, 255, 5, ['enigma-berry', 'roseli-berry']),
  { name: 'Perilous Soup', effect: 'reset-effort-values', mix: { kind: 'pair', items: ['kee-berry', 'maranga-berry'] } },
];

/** Group pairs in the order (1,1), (1,2), (1,3), (2,2), (2,3), (3,3). */
const GROUP_PAIRS = [[1, 1], [1, 2], [1, 3], [2, 2], [2, 3], [3, 3]];
const byPair = (amounts: number[]) => GROUP_PAIRS.map((groups, i) => ({ groups, amount: amounts[i]! }));

const MALASADAS: { name: string; flavor?: 'spicy' | 'dry' | 'sweet' | 'bitter' | 'sour'; locations: string[] }[] = [
  { name: 'Sweet Malasada', flavor: 'sweet', locations: ['hauoli-city'] },
  { name: 'Sour Malasada', flavor: 'sour', locations: ['royal-avenue'] },
  { name: 'Dry Malasada', flavor: 'dry', locations: ['royal-avenue'] },
  { name: 'Spicy Malasada', flavor: 'spicy', locations: ['malie-city'] },
  { name: 'Bitter Malasada', flavor: 'bitter', locations: ['malie-city'] },
  { name: 'Mythic Malasada', locations: ['hauoli-city', 'royal-avenue', 'malie-city'] },
];

const EXPECTED = { eateries: 19, dishes: 87, cafes: 17, cafeRows: 126, juiceBerries: 67 };

type Ids = Pick<ReadonlySet<string>, 'has'>;

export interface EateryInput extends EateryRewardInput {
  items: Ids;
  /** Every location ID, pkdex's own included. */
  locations: Ids;
  types: Ids;
  /** The Meal Power IDs of `cooking/sandwiches.json`, which says what each does. */
  mealPowers: Ids;
  /** The Berry colors of `cooking/pokeblocks.json`, to compare with the Juice Shoppe's. */
  pokeblockColors: readonly { item: string; color: string }[];
  paldea: readonly PaldeaEateryRow[];
  cafes: readonly CafeRow[];
  juiceBerries: readonly JuiceBerryRow[];
  alola: AlolaCafeExtract;
  cafeItems: readonly CafeItemRow[];
  checks: EateryChecks;
  excused(key: string): boolean;
}

export function buildEateries(input: EateryInput): { eateries: EateryFiles; findings: Finding[] } {
  const findings: Finding[] = [];
  const report = (check: string, message: string) => findings.push({ severity: 'report', check, message });
  const known = (kind: string, ids: Ids, id: string): string => {
    if (!ids.has(id)) throw new Error(`eateries: no ${kind} ${id}`);
    return id;
  };
  const item = (name: string) => known('item', input.items, toId(name));
  const location = (name: string) => known('location', input.locations, toId(name));
  const count = (what: keyof typeof EXPECTED, found: number) => {
    if (found !== EXPECTED[what]) throw new Error(`eateries: found ${found} ${what}, not ${EXPECTED[what]}`);
  };
  /** A number two sources give differently ships as Bulbapedia has it, once `exceptions/history-conflicts.json` records it. */
  const conflict = (key: string, ours: unknown, theirs: unknown) => {
    if (!input.excused(key)) throw new Error(`eateries: ${key} is ${JSON.stringify(ours)}, and Serebii gives ${JSON.stringify(theirs)}; record it in exceptions/history-conflicts.json`);
  };

  const serebii = new Map(input.checks.meals.map(m => [comparable(m.name), m]));
  const secondDish = (name: string): SerebiiMeal => {
    const found = serebii.get(comparable(SEREBII_DISHES[name] ?? name));
    if (!found) throw new Error(`eateries: Serebii has no dish ${name}`);
    return found;
  };
  const textOf = new Map(input.paldea.flatMap(e => e.dishes).map(d => [d.name, secondDish(d.name).text]));
  const { left } = checkSecondSource(input.paldea.flatMap(e => e.dishes), d => d.name, d => d.text, textOf);
  if (left.length > 0) report('second-source-text', `paldea-meals: ${left.length} descriptions left out, no second source: ${left.join(', ')}`);
  const unchecked = new Set(left);

  const mealPowers = (dish: PaldeaDishRow, id: string) => {
    const theirs = secondDish(dish.name).mealPowers;
    const key = (power: string, type?: string) => `${toId(power)}:${type ? toId(type) : ''}`;
    // Serebii writes no type for the cafeteria's `All Types` powers, so those dishes are compared by power alone.
    const typed = !dish.mealPowers.some(p => p.type === 'all');
    const match = (power: string, type?: string) => (typed ? key(power, type) : key(power));
    const levels = new Map(theirs.map(p => [match(p.power, p.type), p.level]));
    const rows = dish.mealPowers.map(p => ({
      power: known('Meal Power', input.mealPowers, toId(p.power)),
      // `all` is a special value and not a type ID.
      ...(p.type ? { type: p.type === 'all' ? 'all' : known('type', input.types, toId(p.type)) } : {}),
      level: p.level ?? levels.get(match(p.power, p.type)) ?? marker('no-source'),
    }));
    const ours = dish.mealPowers.map(p => match(p.power, p.type)).sort();
    const other = theirs.map(p => match(p.power, p.type)).sort();
    if (ours.join() !== other.join()) conflict(`eatery:${id}:mealPowers:scarlet-violet`, ours, other);
    for (const p of dish.mealPowers) {
      const level = levels.get(match(p.power, p.type));
      if (p.level !== undefined && level !== undefined && level !== p.level) conflict(`eatery:${id}:mealPowerLevels:scarlet-violet`, p.level, level);
    }
    return rows;
  };

  const eateries: EateryFiles['paldea-meals']['eateries'] = input.paldea.map(e => {
    const single = SINGLE_BRANCH[e.title];
    if (single && e.branches.length > 0) throw new Error(`eateries: ${e.title} now has a location table`);
    const branches = single ? [{ location: known('location', input.locations, single), count: 1 }] : e.branches.map(b => ({ location: location(b.town), count: b.count }));
    const towns = new Set(branches.map(b => b.location));
    const byTown = e.dishes.some(d => d.towns);
    const [first] = e.dishes;
    if (e.dishes.some(d => d.currency !== first!.currency)) throw new Error(`eateries: ${e.title} has two currencies`);
    return {
      id: EATERY_IDS[e.title] ?? toId(EATERY_NAMES[e.title] ?? e.title),
      name: EATERY_NAMES[e.title] ?? e.title,
      versionGroups: [DLC[e.title] ?? 'scarlet-violet'],
      currency: first!.currency,
      branches,
      dishes: e.dishes.map(d => {
        if (byTown && !d.towns) throw new Error(`eateries: ${e.title} has menus by town, and ${d.name} is under none`);
        const id = toId(d.name);
        const locations = d.towns?.map(town => known('branch', towns, location(town)));
        return { id, name: d.name, price: d.price, mealPowers: mealPowers(d, id), ...(unchecked.has(d.name) ? {} : { text: d.text }), ...(locations ? { locations } : {}) };
      }),
    };
  });
  count('eateries', eateries.length);
  count('dishes', eateries.reduce((n, e) => n + e.dishes.length, 0));
  const prices = input.paldea.flatMap(e => e.dishes).filter(d => secondDish(d.name).price !== d.price).map(d => d.name);
  if (prices.length > 0) throw new Error(`eateries: Serebii gives another price for ${prices.join(', ')}`);

  const serebiiCafes = new Map(input.checks.cafes.map(c => [c.name, c.menu]));
  const unmatched: string[] = [];
  const cafes: EateryFiles['lumiose-cafes']['cafes'] = input.cafes.map(c => {
    const id = toId(c.title);
    const theirs = serebiiCafes.get(c.title);
    if (!theirs) throw new Error(`eateries: Serebii has no café ${c.title}`);
    const second = new Map(theirs.map(r => [comparable(r.name).replace(/\bgray\b/, 'grey').replace(/^debutante/, 'dabutante'), r.price]));
    const menus: EateryFiles['lumiose-cafes']['cafes'][number]['menus'] = {};
    for (const row of c.rows) {
      const name = MENU_SPELLINGS[row.name] ?? row.name;
      const price = second.get(comparable(name));
      if (price === undefined) unmatched.push(`${c.title}: ${name}`);
      else if (price !== row.price) conflict(`eatery:${id}:price.${toId(name).replace(/-/g, '')}:legends-za`, row.price, price);
      const sideMission = SIDE_MISSION_DRINKS[name];
      (menus[row.menu] ??= []).push({ name, price: row.price, ...(sideMission ? { condition: { sideMission } } : {}) });
    }
    const extra = theirs.length - c.rows.filter(r => second.has(comparable(MENU_SPELLINGS[r.name] ?? r.name))).length;
    if (extra > 0) unmatched.push(`${c.title}: ${extra} rows only on Serebii`);
    return { id, name: c.title, location: LUMIOSE, menus };
  });
  if (unmatched.length > 0) report('eatery-cafe-menus', `lumiose-cafes: menus differ from Serebii's: ${unmatched.join('; ')}`);
  count('cafes', cafes.length);
  count('cafeRows', input.cafes.reduce((n, c) => n + c.rows.length, 0));

  // Serebii's X and Y restaurant page gives the Looker quest as the access to Sushi High Roller, not style.
  if (!input.excused('eatery:sushi-high-roller-lumiose:access:x-y')) throw new Error('eateries: record the access of Sushi High Roller in exceptions/history-conflicts.json');
  const restaurants = RESTAURANTS.map(r => {
    for (const { item: id } of [r.xy.perfectReward, ...r.legendsZa.rewards]) known('item', input.items, id);
    return { id: r.id, name: r.name, location: LUMIOSE, xy: r.xy, legendsZa: r.legendsZa };
  });

  const berries = input.juiceBerries.map(b => ({ item: item(b.name), color: b.color, group: b.group }));
  count('juiceBerries', berries.length);
  const colors = new Map(berries.map(b => [b.item, b.color]));
  const mismatched = input.pokeblockColors.filter(b => colors.has(b.item) && colors.get(b.item) !== b.color);
  if (mismatched.length > 0) report('eatery-berry-colors', `juice-shoppe: colors differ from pokeblocks': ${mismatched.map(b => `${b.item} ${colors.get(b.item)} / ${b.color}`).join(', ')}`);

  const drinkNames = [...new Set(input.alola.cafes.flatMap(c => c.drinks))];
  const confirmed = new Set(input.cafeItems.filter(r => r.soldAtCafeInAlola).map(r => toId(r.item)));
  const namedOn = (items: readonly string[]) => (items.every(id => confirmed.has(id)) ? ALOLA : marker('no-source'));
  const days = input.alola.dailyBonus.map(b => ({ day: b.day, item: item(b.item) }));
  const rewards = input.alola.beanRewards.map(r => ({ beansFed: r.beansFed, item: item(r.item) }));

  const rewardFiles = buildEateryRewards(input);
  findings.push(...rewardFiles.findings);

  const files: EateryFiles = {
    ...rewardFiles.files,
    'paldea-meals': { versionGroups: SV, eateries },
    'lumiose-cafes': { versionGroups: ['legends-za'], effect: { healsParty: true, raisesFriendshipOf: 'lead', friendship: marker('no-source') }, cafes },
    'lumiose-restaurants': {
      versionGroups: ['x-y', 'legends-za'],
      restaurants,
      xyRules: { rewardLostPerFaint: 1, rewardLostPerTurnOff: 1, discountPercent: 10, tip: 10000, healsBetweenCourses: true },
      legendsZaRules: { healsBetweenCourses: false },
    },
    'juice-shoppe': {
      versionGroups: ['x-y'],
      juices: JUICES.map(j => {
        if (j.mix.kind === 'pair') for (const id of j.mix.items) known('item', input.items, id);
        return { id: toId(j.name), ...j };
      }),
      berries,
      strengths: {
        twoColors: byPair([12, 16, 24, 24, 32, 32]),
        sameBerry: [4, 8, 12].map((amount, i) => ({ group: i + 1, amount })),
        differentBerries: byPair([8, 12, 16, 16, 32, 32]),
      },
      rules: {
        friendshipFromEffortJuice: 4, premadePerDay: 1, mixesPerDay: 1,
        choices: [{ style: 0, count: 1 }, { style: 25, count: 2 }, { style: 90, count: 3 }],
        sodaEvolves: false, sodaTeachesMoves: false,
      },
    },
    'alola-food': {
      versionGroups: ALOLA,
      malasadas: MALASADAS.map(m => ({
        id: toId(m.name), ...m, price: 200, locations: m.locations.map(l => known('location', input.locations, l)),
        ...(m.flavor ? {} : { schedule: { daysOnSale: 7, daysOffSale: 31, startsAt: 'off-sale' as const } }),
      })),
      maxFullnessLevel: 3,
      drinks: drinkNames.map(name => ({ id: toId(name), name })),
      drinkPrice: 198,
      cafes: input.alola.cafes.map(c => ({ location: location(c.location), drinks: c.drinks.map(toId) })),
      dailyBonus: { versionGroups: namedOn(days.map(d => d.item)), days },
      beanRewards: { versionGroups: namedOn(rewards.map(r => r.item)), rewards },
    },
  };

  return { eateries: EateriesSchema.parse(files), findings };
}
