/**
 * The cooking data (ticket 027). This file builds sandwiches, curries and donuts, and puts in the other foods from `contestFoods.ts` and
 * `petFoods.ts`. The recipe, ingredient, curry and Flavor Power rows are extracted from Bulbapedia;
 * the rules are numbers and join keys read by hand from the same pages. A description ships only where Serebii has the same words.
 *
 * Bulbapedia revisions: Sandwich 4668725, Curry 4671300, Donut 4546081, the six butter pages 4501028 to 4566361.
 */
import { toId } from '../ids/toId.ts';
import { checkSecondSource, comparable } from './lib/secondSource.ts';
import { POFFINS, pokeblocks, type BerryTastes } from './contestFoods.ts';
import { petFoods } from './petFoods.ts';
import type { CurryExtract, DonutPowerRow, SandwichIngredientRow, SandwichRecipeRow, PokeblockNpcRow } from '../history/bulbapediaCooking.ts';
import type { CookingChecks, PkhexDonutBerry } from '../history/cookingChecksSource.ts';
import type { BerryPage } from '../history/bulbapediaBerries.ts';
import type { Finding } from '../pipeline/report.ts';
import { CookingSchema, COOKING_FLAVORS, type CookingFiles } from '../schema/cooking.ts';

const SV = ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk'];
const SWSH = ['sword-shield', 'the-isle-of-armor', 'the-crown-tundra'];
const MEGA_DIMENSION = ['mega-dimension'];

type Flavor = (typeof COOKING_FLAVORS)[number];
/** The wiki calls the spicy flavor Hot on the sandwich pages. */
const flavorId = (name: string): Flavor => {
  const id = name === 'Hot' ? 'spicy' : name.toLowerCase();
  const flavor = COOKING_FLAVORS.find(f => f === id);
  if (!flavor) throw new Error(`cooking: ${name} is not a flavor`);
  return flavor;
};

const fill = <T>(levels: T[]) => levels.map((values, i) => ({ level: i + 1, values: values as Record<string, number> }));
const times = (a: number, b: number, c: number) => fill([{ multiplier: a }, { multiplier: b }, { multiplier: c }]);
const scales = (rows: [number, number][]) => fill(rows.map(([minScale, maxScale]) => ({ minScale, maxScale })));
const each = <K extends string>(key: K, a: number, b: number, c: number) => fill([a, b, c].map(v => ({ [key]: v })));

/** Meal Power names as the ingredient table shortens them, in the order of the page. */
const MEAL_POWERS: { short: string; name: string; effects: { level: number; values: Record<string, number> }[] }[] = [
  { short: 'Egg', name: 'Egg Power', effects: fill([{ eggRate: 5, eggCycleDivisor: 1.25 }, { eggRate: 7, eggCycleDivisor: 1.5 }, { eggRate: 10, eggCycleDivisor: 2 }]) },
  { short: 'Catching', name: 'Catching Power', effects: times(1.1, 1.25, 2) },
  { short: 'Encounter', name: 'Encounter Power', effects: each('spawnChance', 0.5, 0.75, 1) },
  { short: 'Exp', name: 'Exp. Point Power', effects: times(1.1, 1.3, 1.5) },
  { short: 'Item Drop', name: 'Item Drop Power', effects: each('chanceIncrease', 0.25, 0.5, 1) },
  { short: 'Raid', name: 'Raid Power', effects: each('extraItems', 1, 2, 3) },
  { short: 'Humungo', name: 'Humungo Power', effects: scales([[128, 255], [160, 255], [192, 255]]) },
  { short: 'Teensy', name: 'Teensy Power', effects: scales([[0, 127], [0, 95], [0, 63]]) },
  { short: 'Sparkling', name: 'Sparkling Power', effects: each('extraShinyRolls', 1, 2, 3) },
  { short: 'Title', name: 'Title Power', effects: each('extraMarkRolls', 1, 2, 3) },
];

const FLAVOR_BONUSES: [Flavor, Flavor, string][] = [
  ['sweet', 'salty', 'Egg'], ['sweet', 'sour', 'Catching'], ['sweet', 'bitter', 'Egg'], ['sweet', 'spicy', 'Raid'],
  ['salty', 'sweet', 'Encounter'], ['salty', 'sour', 'Encounter'], ['salty', 'bitter', 'Exp'], ['salty', 'spicy', 'Encounter'],
  ['sour', 'sweet', 'Catching'], ['sour', 'salty', 'Teensy'], ['sour', 'bitter', 'Teensy'], ['sour', 'spicy', 'Teensy'],
  ['bitter', 'sweet', 'Item Drop'], ['bitter', 'salty', 'Exp'], ['bitter', 'sour', 'Item Drop'], ['bitter', 'spicy', 'Item Drop'],
  ['spicy', 'sweet', 'Raid'], ['spicy', 'salty', 'Humungo'], ['spicy', 'sour', 'Humungo'], ['spicy', 'bitter', 'Humungo'],
];
const TYPE_TIE_ORDER = 'normal fighting flying poison ground rock bug ghost steel fire water grass electric psychic ice dragon dark fairy'.split(' ');

/** Key ingredients by curry rarity, from the `Curry` page's table. Berry rarities come from the `Berry` page. */
const INGREDIENT_RARITY: [number, string][] = [
  [1, 'Bread, Pasta, Fried Food, Instant Noodles, Precooked Burger'],
  [2, 'Sausages, Tin of Beans, Mixed Mushrooms, Pack of Potatoes, Salad Mix, Spice Mix'],
  [3, "Bob's Food Tin, Bach's Food Tin, Brittle Bones, Pungent Root, Fresh Cream, Packaged Curry, Coconut Milk"],
  [4, 'Smoke-Poke Tail, Large Leek, Fancy Apple, Boiled Egg, Fruit Bunch, Moomoo Cheese'],
  [10, 'Gigantamix'],
];

// The base experience is Serebii's (`swordshield/currydex.shtml`), which gives none for the lowest and highest rating.
const RATINGS = [
  { name: 'Koffing Class', hpShare: 0.25, sociability: 5, spawnPercent: 1 },
  { name: 'Wobbuffet Class', hpShare: 0.5, baseExperience: 480, sociability: 7, spawnPercent: 5 },
  { name: 'Milcery Class', hpShare: 1, baseExperience: 1050, curesStatus: true, sociability: 10, spawnPercent: 15 },
  { name: 'Copperajah Class', hpShare: 1, baseExperience: 1890, restoresPp: true, curesStatus: true, sociability: 15, spawnPercent: 20 },
  { name: 'Charizard Class', hpShare: 1, restoresPp: true, curesStatus: true, sociability: 20, spawnPercent: 25 },
];

interface Gift { items: string; weight: number; locations?: string[] }
const gift = (items: string, weight: number, ...locations: string[]): Gift => ({ items, weight, ...(locations.length ? { locations } : {}) });

const WILD_AREA_EAST = ['Dusty Bowl', 'Lake of Outrage', "Giant's Mirror", "Giant's Cap", 'Hammerlocke Hills'];
const R8_STEAMDRIFT = ['Route 8 (Steamdrift Way)', 'Route 9'];
const R7_R8 = ['Route 7', 'Route 8'];
const GLIMWOOD = 'Glimwood Tangle';
/** The `Item gifts` section: each item, its weight and where it can be given. A gift without places holds in most of them. */
const GIFTS: Gift[] = [
  gift('Cheri Berry, Chesto Berry, Pecha Berry, Rawst Berry, Aspear Berry, Leppa Berry, Oran Berry, Persim Berry', 10),
  gift('Lum Berry, Sitrus Berry, Figy Berry, Wiki Berry, Mago Berry, Aguav Berry, Iapapa Berry', 10, 'Route 7', 'Route 8', 'Route 9', 'Route 10', GLIMWOOD),
  gift('Potion, Poké Ball', 10),
  gift('Potion, Poké Ball', 10, 'Route 6'), gift('Great Ball', 5, 'Route 6'),
  gift('Super Potion, Great Ball', 10, ...WILD_AREA_EAST),
  gift('Super Potion, Hyper Potion, Great Ball, Ultra Ball', 10, ...R8_STEAMDRIFT),
  gift('Super Potion, Great Ball', 10, ...R7_R8), gift('Hyper Potion, Poké Ball, Ultra Ball', 5, ...R7_R8),
  gift('Super Potion, Poké Ball, Great Ball', 10, GLIMWOOD), gift('Hyper Potion', 5, GLIMWOOD),
  gift('Tiny Mushroom', 10), gift('Big Mushroom', 5),
  gift('Tiny Mushroom', 5, 'Route 8', GLIMWOOD), gift('Big Mushroom', 10, 'Route 8', GLIMWOOD),
  gift('Tiny Mushroom, Big Mushroom', 10, 'Slumbering Weald'), gift('Balm Mushroom', 5, 'Slumbering Weald', GLIMWOOD, 'Route 7'),
  gift('Big Mushroom', 5, 'Route 9'),
  gift('Pearl', 5, 'Motostoke Outskirts', 'Route 9 (Outer Spikemuth)'), gift('Big Pearl', 2, 'Motostoke Outskirts'), gift('Big Pearl', 10, 'Route 9 (Outer Spikemuth)'),
  gift('Stardust, Star Piece', 10, 'Route 9 (Circhester Bay)'),
  gift('Rare Bone', 2, 'Route 6'),
  gift('Sausages', 10, 'Route 6'),
  gift('Tin of Beans', 10, ...R8_STEAMDRIFT, 'Stony Wilderness', GLIMWOOD), gift('Tin of Beans', 5, 'Motostoke Riverbank'),
  gift('Bread, Pasta', 10),
  gift('Mixed Mushrooms', 5, 'Route 5', 'Motostoke Outskirts', 'Motostoke Riverbank'), gift('Mixed Mushrooms', 10, 'Stony Wilderness'),
  gift('Large Leek', 1, 'Slumbering Weald'),
  gift('Brittle Bones', 5, 'Route 8', 'Route 10', 'Lake of Outrage'),
  gift('Pack of Potatoes', 10, 'Route 6', 'Dusty Bowl'),
  gift('Pungent Root', 10, 'Route 9 (Outer Spikemuth)', 'Galar Mine No. 2'),
  gift('Salad Mix', 10, 'Route 8', "Giant's Cap"), gift('Salad Mix', 5, 'Bridge Field'),
  gift('Fried Food', 10, 'Watchtower Ruins', 'South Lake Miloch', "Giant's Cap"),
  gift('Spice Mix', 10, 'Route 7', 'Dusty Bowl', 'Galar Mine'), gift('Spice Mix', 5, 'Bridge Field'),
  gift('Fresh Cream', 5, ...R8_STEAMDRIFT, 'Route 10'),
  gift('Packaged Curry', 5, 'Route 7', 'Lake of Outrage'),
  gift('Coconut Milk', 10, 'Route 9 (Circhester Bay)'),
  gift('Instant Noodles', 10, 'Route 3', 'Route 4', 'East Lake Axewell', "Giant's Seat", 'Hammerlocke Hills'),
  gift('Precooked Burger', 10, 'Route 3', 'Route 4', 'West Lake Axewell', "Giant's Mirror", 'North Lake Miloch'),
];
const FRIENDSHIP_CHANCES = [80, 130, 180, 220, 255].map((minFriendship, i) => ({ minFriendship, percent: i + 1 }));

const EACH_STAT = { 'Attack Power': 'attack', 'Sp. Atk Power': 'specialAttack', 'Speed Power': 'speed', 'Defense Power': 'defense', 'Sp. Def Power': 'specialDefense' };
const DONUT_EFFECTS: Record<string, { level: number; values: Record<string, number> }[]> = {
  'Alpha Power': each('spawnPercent', 11, 21, 51),
  'Humungo Power': scales([[128, 255], [160, 255], [224, 255]]),
  'Teensy Power': scales([[0, 127], [0, 95], [0, 31]]),
  'Sparkling Power': each('extraShinyRolls', 1, 2, 3),
  ...Object.fromEntries(Object.keys(EACH_STAT).map(power => [power, times(1.1, 1.25, 1.5)])),
  'Move Power': times(1.1, 1.25, 1.5),
  'Item Power': each('dropWeight', 1, 2, 1000),
  'Big Haul Power': fill([[4, 5, 6, 7, 8], [5, 6, 7, 8, 9], [7, 8, 9, 10, 11]].map(([smallMin, smallMax, largeMin, largeMax, bonusBall]) => ({ smallMin, smallMax, largeMin, largeMax, bonusBall }) as Record<string, number>)),
  'Mega Power Charging': times(1.1, 1.25, 1.5),
  'Mega Power Conservation': each('consumptionDivisor', 1.3, 1.5, 2),
  'Resistance Power': each('defenseDivisor', 0.9, 0.8, 0.65),
  'Encounter Power': each('respawnTimeShare', 0.7, 0.5, 0.3),
  'Catching Power': each('catchChanceBonus', 0.1, 0.2, 0.3),
};

const KINDS: [string, Flavor?][] = [
  ['Meringue Donut', 'sweet'], ['Curry Donut', 'spicy'], ['Jam Donut', 'sour'], ['Chocolate Donut', 'bitter'], ['Cream Donut', 'fresh'], ['Rainbow Donut'],
  ['Bad Dreams Cruller'], ['Omega Old-Fashioned Donut'], ['Alpha Old-Fashioned Donut'], ['Delta Old-Fashioned Donut'], ['Plasma-Glazed Donut'],
];
/** Sweet, spicy, sour, bitter and fresh flavor needed, the ingredient, and the distortion it opens. */
const SPECIAL: [string, number[], string, string][] = [
  ['Bad Dreams Cruller', [310, 100, 310, 40, 40], 'Épice Noire', 'Hyperspace Newmoon Nightmare'],
  ['Omega Old-Fashioned Donut', [260, 160, 160, 20, 260], 'Hoennian Salt', 'Hyperspace Desolate Land'],
  ['Alpha Old-Fashioned Donut', [50, 50, 210, 180, 370], 'Hoennian Salt', 'Hyperspace Primordial Sea'],
  ['Delta Old-Fashioned Donut', [120, 40, 340, 40, 390], 'Arboliva Oil', 'Hyperspace Sky Pillar'],
  ['Plasma-Glazed Donut', [40, 200, 400, 280, 40], 'Popping Candy', 'Hyperspace Rogue Mega Arena'],
];
export const STARS = [120, 240, 350, 700, 960].map((flavorScore, i) => ({ stars: i + 1, flavorScore, multiplier: (11 + i) / 10 }));
const BUTTERS = ['Lumiosian', 'Nice', 'Great', 'Amazing', 'Supreme', 'Hyperspace'].map((name, i) => ({ item: `${name} Butter`, maxBerries: i + 3 }));

export interface CookingInput {
  items: ReadonlySet<string>;
  /** The default forme of a species, or a forme ID itself. */
  forme(id: string): string | undefined;
  recipes: readonly SandwichRecipeRow[];
  ingredients: readonly SandwichIngredientRow[];
  curry: CurryExtract;
  berryRarity: Readonly<Record<string, number>>;
  donutPowers: readonly DonutPowerRow[];
  checks: CookingChecks;
  npcRows: readonly PokeblockNpcRow[];
  berries: Readonly<Record<string, BerryTastes>>;
  excused(key: string): boolean;
}

export function buildCooking(input: CookingInput): { cooking: CookingFiles; findings: Finding[] } {
  const findings: Finding[] = [];
  const item = (name: string): string => {
    const id = toId(name);
    if (!input.items.has(id)) throw new Error(`cooking: no item ${id} for ${name}`);
    return id;
  };
  const forme = ({ name, galarian }: { name: string; galarian: boolean }): string => {
    const id = `${toId(name)}${galarian ? '-galar' : ''}`;
    const found = input.forme(id);
    if (!found) throw new Error(`cooking: no forme ${id} for the portion list`);
    return found;
  };
  /** Leaves out the description of a row that the second source does not have in the same words. */
  const checked = <T extends { name: string; text: string }>(file: string, rows: readonly T[], second: [string, string][]) => {
    const { left } = checkSecondSource(rows, r => comparable(r.name), r => r.text, new Map(second));
    const without = new Set(left);
    if (without.size > 0) findings.push({ severity: 'report', check: 'second-source-text', message: `${file}: ${without.size} descriptions left out, no second source: ${[...without].join(', ')}` });
    return rows.map(({ text, ...row }) => ({ ...row, ...(without.has(comparable(row.name)) ? {} : { text }) }));
  };

  const power = (short: string) => {
    const found = MEAL_POWERS.find(p => p.short === short || p.name === short);
    if (!found) throw new Error(`cooking: ${short} is not a Meal Power`);
    return toId(found.name);
  };
  const keyed = <T extends string>(values: Record<string, number>, key: (name: string) => T) =>
    Object.fromEntries(Object.entries(values).map(([name, value]) => [key(name), value])) as Record<T, number>;

  /** `Tofu (×2)` is two of them. */
  const ingredientList = (names: readonly string[]) => names.flatMap(line => {
    const m = /^(.*?)(?: \(×(\d)\))?$/.exec(line)!;
    return Array<string>(Number(m[2] ?? 1)).fill(item(m[1]!));
  });

  const sandwiches: CookingFiles['sandwiches'] = {
    versionGroups: SV,
    recipes: checked('sandwiches', input.recipes, input.checks.sandwichTexts).map(r => ({
      ...r, ingredients: ingredientList(r.ingredients),
      mealPowers: r.mealPowers.map(m => ({ power: power(m.power), ...(m.type ? { type: toId(m.type) } : {}), level: m.level })),
    })),
    ingredients: input.ingredients.map(r => ({ item: item(r.name), flavors: keyed(r.flavors, flavorId), powers: keyed(r.powers, power), types: keyed(r.types, toId) })),
    rules: {
      flavorBonus: 100,
      flavorBonuses: FLAVOR_BONUSES.map(([highest, second, short]) => ({ highest, second, power: power(short) })),
      flavorTieOrder: ['sweet', 'salty', 'sour', 'bitter', 'spicy'],
      typeTieOrder: TYPE_TIE_ORDER,
      // The first power takes the first type, the second the third, the third the second.
      typeSlots: [1, 3, 2],
      levels: [
        { level: 1, minPowerValue: 0, minTypeValue: 0, minHerbaMystica: 0 },
        { level: 2, minPowerValue: 100, minTypeValue: 180, minHerbaMystica: 0 },
        { level: 3, minPowerValue: 2000, minTypeValue: 500, minHerbaMystica: 1 },
      ],
      herbaMystica: { sparklingPower: 2, singleType: 2 },
      durationMinutes: 30, maxIngredients: 10,
    },
    powers: MEAL_POWERS.map(({ name, effects }) => ({ id: toId(name), name, effects })),
  };

  const taste = (name: string) => COOKING_FLAVORS.find(f => name.startsWith(`${f[0]!.toUpperCase()}${f.slice(1)} `));
  const curries: CookingFiles['curries'] = {
    versionGroups: SWSH,
    curries: checked('curries', input.curry.curries, input.checks.curryTexts).map(({ keyIngredient, ...c }) => {
      const flavor = taste(c.name);
      return { ...c, ...(keyIngredient ? { keyIngredient: item(keyIngredient) } : {}), ...(flavor ? { taste: flavor } : {}) };
    }),
    ingredients: [
      ...INGREDIENT_RARITY.flatMap(([rarity, names]) => names.split(', ').map(name => ({ item: item(name), rarity }))),
      ...Object.entries(input.berryRarity).map(([name, rarity]) => ({ item: item(`${name} Berry`), rarity })),
    ],
    experience: { ingredientRarityMultiplier: 6, max: 50 },
    friendship: { berryRarityDivisor: 2 },
    ratings: RATINGS.map((r, i) => ({ id: toId(r.name), ...r, experienceRank: i + 1 })),
    portions: { small: input.curry.portions.small.map(forme), large: input.curry.portions.large.map(forme) },
    gifts: {
      items: GIFTS.flatMap(({ items, weight, locations }) => items.split(', ').map(name => ({ item: item(name), weight, ...(locations ? { locations } : {}) }))),
      friendshipChances: FRIENDSHIP_CHANCES,
    },
  };

  // Flavor Power and kind descriptions have no second source: Serebii words them itself.
  findings.push({ severity: 'report', check: 'second-source-text', message: `donuts: ${input.donutPowers.length} Flavor Power and ${KINDS.length} kind descriptions left out, no second source` });
  const effects = [...new Set(input.donutPowers.map(p => p.power))].flatMap(name => {
    if (name.endsWith('-Black Power') || name.endsWith('-Red Power') || name.endsWith('-Blue Power') || name.endsWith('-Green Power') || name === 'Thunderclap Power') return [];
    const levels = DONUT_EFFECTS[name];
    if (!levels) throw new Error(`cooking: no effect numbers for ${name}`);
    return levels.map(l => ({ power: name, ...l }));
  });
  const donuts: CookingFiles['donuts'] = {
    versionGroups: MEGA_DIMENSION,
    powers: input.donutPowers.map(({ text: _, flavor, adjective, ...p }) => ({ ...p, ...(flavor ? { flavor: flavorId(flavor) } : {}), ...(adjective ? { adjective } : {}) })),
    effects,
    kinds: KINDS.map(([name, primaryFlavor]) => ({ name, ...(primaryFlavor ? { primaryFlavor } : {}) })),
    special: SPECIAL.map(([name, needed, ingredient, opens]) => ({
      name, flavors: Object.fromEntries((['sweet', 'spicy', 'sour', 'bitter', 'fresh'] as const).map((f, i) => [f, needed[i]!])), ingredient: item(ingredient), opens,
    })),
    stars: STARS,
    butters: BUTTERS.map(b => ({ ...b, item: item(b.item) })),
    powerRules: input.checks.donutRules,
  };

  findings.push({ severity: 'report', check: 'second-source-text', message: 'aprijuice: the taste messages left out, no second source' });
  // The two constants where pret's number ships instead of Bulbapedia's are recorded like every other difference.
  for (const key of ['cooking:pokeblocks:colors.goldAbove:ruby-sapphire', 'cooking:poffins:smoothness.floor:platinum']) {
    if (!input.excused(key)) throw new Error(`cooking: ${key} is pret's number; record it in exceptions/history-conflicts.json`);
  }
  const species = (name: string) => forme({ name, galarian: false }) && toId(name);
  const foods = { sandwiches, curries, donuts, poffins: POFFINS, pokeblocks: pokeblocks(item, input.npcRows, input.berries), ...petFoods(item, species) };

  return { cooking: CookingSchema.parse(foods), findings };
}

type DonutValues = NonNullable<BerryPage['donut']>;
const DONUT_FLAVORS = ['sweet', 'spicy', 'sour', 'bitter', 'fresh'] as const;

/**
 * Checks Bulbapedia's donut Berry values against PKHeX's donut Berry table (ticket 027), before the Berry records are built. A difference
 * fails the build until `exceptions/history-conflicts.json` records it, and then PKHeX's number ships. Hyper Berries are no items and no
 * source here names their item numbers, so their rows are only matched as a set against the Hyper pages.
 */
export function checkPkhexDonutBerries<P extends { title: string; donut?: DonutValues }>(
  pages: readonly P[], rows: readonly PkhexDonutBerry[], items: ReadonlyMap<number, string>, excused: (key: string) => boolean,
): P[] {
  const ours = (d: DonutValues) => [...d.flavors, d.levelBoost, d.calories];
  const theirs = (row: PkhexDonutBerry) => [...DONUT_FLAVORS.map(f => row[f]), row.levelBoost, row.calories];
  const byId = new Map(pages.map(p => [toId(p.title), p]));
  const shipped = new Map<string, P>();
  const hyper = pages.flatMap(p => (p.title.startsWith('Hyper ') && p.donut ? [ours(p.donut).join()] : []));
  for (const row of rows) {
    const id = items.get(row.item);
    if (!id) {
      const at = hyper.indexOf(theirs(row).join());
      if (at >= 0) hyper.splice(at, 1);
      else if (!excused(`item:${row.item}:donut:mega-dimension`)) throw new Error(`cooking: PKHeX item ${row.item} matches no Hyper Berry page: ${theirs(row).join()}`);
      continue;
    }
    const page = byId.get(id);
    if (!page?.donut) throw new Error(`cooking: PKHeX gives ${id} donut values and its Bulbapedia page does not`);
    if (ours(page.donut).join() === theirs(row).join()) continue;
    const key = `item:${id}:donut:mega-dimension`;
    if (!excused(key)) throw new Error(`cooking: ${key} is ${ours(page.donut).join()}, and PKHeX gives ${theirs(row).join()}; record it in exceptions/history-conflicts.json`);
    shipped.set(page.title, { ...page, donut: { flavors: DONUT_FLAVORS.map(f => row[f]), levelBoost: row.levelBoost, calories: row.calories } });
  }
  return pages.map(p => shipped.get(p.title) ?? p);
}
