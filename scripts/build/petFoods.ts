/**
 * Poké Puffs, Aprijuice and Poké Beans (ticket 027): numbers and official names, read by hand from Bulbapedia's `Poké Puff` (revision 4522035),
 * `Apriblender` (4482308), `Poké Bean` (4604661), `Pokémon Refresh` (4475268) and `Poké Pelago` (4678821) pages. The Aprijuice stand is from
 * pret (`pokeheartgold` at `8b64f1e`): its default drinks are the eight-byte rows at `_020F6902` in `asm/unk_02031B0C.s`, and its price is
 * worked out in `ScrCmd_741`.
 */
import { toId } from '../ids/toId.ts';
import type { CookingFiles } from '../schema/cooking.ts';

const PUFF_FLAVORS = ['Sweet', 'Mint', 'Citrus', 'Mocha', 'Spice'];
const CANNOT_EAT_PUFFS = ['Metapod', 'Kakuna', 'Pineco', 'Silcoon', 'Cascoon', 'Shedinja', 'Spewpa'];
const CANNOT_EAT_BEANS = [...CANNOT_EAT_PUFFS, 'Cosmoem'];

const APRIJUICE_FLAVORS = ['spicy', 'sour', 'dry', 'bitter', 'sweet'] as const;
const STATS = ['power', 'stamina', 'skill', 'jump', 'speed'] as const;
const strongWeak = (strong: number, weak: number) => APRIJUICE_FLAVORS.map((_, i) => (i === strong ? 4 : i === weak ? -2 : 0));
const APRICORNS: [string, number[]][] = [
  ['Red', strongWeak(0, 1)], ['Yellow', strongWeak(1, 2)], ['Blue', strongWeak(2, 3)], ['Green', strongWeak(3, 4)], ['Pink', strongWeak(4, 0)],
  ['White', [-2, -2, -2, -2, -2]], ['Black', [2, 2, 2, 2, 2]],
];
const TASTE_RANGES: [rank: number, min: number, max: number][] = [
  [1, 1, 20], [1, 21, 30], [1, 31, 40], [1, 41, 50], [1, 51, 62], [1, 63, 63],
  [2, 1, 20], [2, 21, 30], [2, 31, 40], [2, 41, 63],
  [3, 1, 10], [3, 11, 20], [3, 21, 63],
];
/** pret's eight-byte rows: the price base, the mildness and the five flavors. */
const STAND_DRINKS: [number, number, number[]][] = [
  [0, 116, [22, 10, 0, 0, 0]], [150, 120, [0, 20, 14, 0, 0]], [540, 125, [0, 0, 28, 20, 0]], [200, 136, [0, 0, 0, 24, 14]], [150, 104, [12, 0, 0, 0, 20]],
];
const flavorValues = (values: number[]) => Object.fromEntries(APRIJUICE_FLAVORS.flatMap((f, i) => (values[i] ? [[f, values[i]!]] : [])));

const PUFF_LEVELS = ['Basic', 'Frosted', 'Fancy', 'Deluxe'];
const SUPREME_PUFFS = [
  ...['Spring', 'Summer', 'Autumn', 'Winter'].map(n => ({ name: `Supreme ${n}`, affection: 6 })),
  ...['Wish', 'Honor'].map(n => ({ name: `Supreme ${n}`, affection: 10 })),
];
const PUFFS = [...PUFF_LEVELS.flatMap(level => PUFF_FLAVORS.map(flavor => toId(`${level} ${flavor}`))), ...SUPREME_PUFFS.map(p => toId(p.name))];

export function petFoods(item: (name: string) => string, species: (name: string) => string): Pick<CookingFiles, 'poke-puffs' | 'aprijuice' | 'poke-beans'> {
  return {
    'poke-puffs': {
      versionGroups: ['x-y', 'omega-ruby-alpha-sapphire'],
      flavors: PUFF_FLAVORS,
      levels: PUFF_LEVELS.map((name, i) => ({ id: toId(name), name, affection: i + 2 })),
      supreme: SUPREME_PUFFS.map(p => ({ id: toId(p.name), ...p })),
      puffs: PUFFS,
      fullness: { perPuff: 50, perBite: [{ bites: 5, fullness: 10 }, { bites: 3, fullness: 16 }, { bites: 2, fullness: 24 }], max: 255 },
      limit: 100,
      cannotEat: CANNOT_EAT_PUFFS.map(species),
    },
    aprijuice: {
      versionGroups: ['heartgold-soulsilver'],
      apricorns: APRICORNS.map(([color, values]) => ({ item: item(`${color} Apricorn`), flavors: flavorValues(values) })),
      stats: APRIJUICE_FLAVORS.map((flavor, i) => ({ flavor, stat: STATS[i]! })),
      tieOrder: [...APRIJUICE_FLAVORS],
      blending: { maxApricorns: 5, drinksPerBatch: 3, stepsToMix: 100, flavorMax: 63, totalFlavorMax: 100, mildnessMax: 255, stepsPerMildness: 100, offFlavorMildnessLoss: 10 },
      boosts: {
        flavorMultiplier: 1.5, strongestBonus: 10,
        // The weakest flavor's stat falls by this share of the two strongest flavors.
        penalty: [
          ...[100, 90, 80, 70, 60, 50, 40, 30].map((percent, i) => ({ minMildness: i * 25, percent })),
          { minMildness: 200, percent: 20 }, { minMildness: 255, percent: 10 },
        ],
      },
      tastes: TASTE_RANGES.map(([rank, min, max]) => ({ rank, min, max })),
      stand: {
        drinks: STAND_DRINKS.map(([priceBase, mildness, values]) => ({ flavors: flavorValues(values), mildness, priceBase })),
        price: { priceBaseDivisor: 10, perFlavor: 2, min: 100, max: 5000 },
        places: 3,
        // The drink of a place with no stored drink is number `(weekday + placeStep × place) % drinks`.
        placeStep: 2,
      },
    },
    'poke-beans': {
      versionGroups: ['sun-moon', 'ultra-sun-ultra-moon'],
      varieties: ([['Plain Bean', 7, 3, 1, 20], ['Patterned Bean', 7, 5, 3, 60], ['Rainbow Bean', 1, 125, 7, 120]] as const).map(
        ([name, colors, affection, plainBeansExchange, crateMinutes]) => ({ id: toId(name), name, colors, affection, plainBeansExchange, crateMinutes })),
      fullness: { upToThreeBites: 102, fiveBites: 100, max: 255 },
      limits: { perKind: 255, crate: [20, 30, 50], cafeDaily: 12, bottle: 7, exchangeStopsAtPlainBeans: 300 },
      cannotEat: CANNOT_EAT_BEANS.map(species),
    },
  };
}
