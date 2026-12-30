/**
 * Poffins and Pokéblocks (ticket 027): numbers and official names, read by hand from Bulbapedia's `Poffin` (revision 4629830) and `Pokéblock`
 * (revision 4695083) pages and checked against pret, whose number ships where the two differ.
 */
import { toId } from '../ids/toId.ts';
import type { PokeblockNpcRow } from '../history/bulbapediaCooking.ts';
import type { CookingFiles } from '../schema/cooking.ts';

const FLAVORS = ['spicy', 'dry', 'sweet', 'bitter', 'sour'] as const;
type Flavor = (typeof FLAVORS)[number];

const WEAKENED_BY: Record<Flavor, Flavor> = { spicy: 'dry', sour: 'spicy', bitter: 'sour', sweet: 'bitter', dry: 'sweet' };
const WEAKENING = FLAVORS.map(flavor => ({ flavor, weakenedBy: WEAKENED_BY[flavor] }));
const CONDITIONS = (['cool', 'beauty', 'cute', 'smart', 'tough'] as const).map((condition, i) => ({ flavor: FLAVORS[i]!, condition }));

const FLAVOR_NAMES: Record<Flavor, string> = { spicy: 'Spicy', dry: 'Dry', sweet: 'Sweet', bitter: 'Bitter', sour: 'Sour' };
const pairs = FLAVORS.flatMap((a, i) => FLAVORS.slice(i + 1).map(b => [a, b] as const));

const DPPT = ['diamond-pearl', 'platinum'];
const BDSP = ['brilliant-diamond-shining-pearl'];

export const POFFINS: CookingFiles['poffins'] = {
  versionGroups: [...DPPT, ...BDSP],
  flavorWeakening: WEAKENING,
  tieOrder: [...FLAVORS],
  cookTimeBase: 60,
  levelCaps: [{ versionGroups: DPPT, max: 99 }, { versionGroups: BDSP, max: 100 }],
  // In order: a Poffin is the first kind it fits.
  kinds: [
    { name: 'Foul Poffin', foul: true },
    { name: 'Super Mild Poffin', minLevel: 95, noMistakes: true, versionGroups: BDSP },
    { name: 'Mild Poffin', minLevel: 50 },
    { name: 'Overripe Poffin', flavorCount: 4 },
    { name: 'Rich Poffin', flavorCount: 3 },
    // With two flavors the stronger is named first, and `tieOrder` settles equal ones.
    ...FLAVORS.flatMap(a => FLAVORS.filter(b => b !== a).map(b => ({ name: `${FLAVOR_NAMES[a]}-${FLAVOR_NAMES[b]} Poffin`, flavors: [a, b] }))),
    ...FLAVORS.map(a => ({ name: `${FLAVOR_NAMES[a]} Poffin`, flavors: [a] })),
  ],
  foul: { randomFlavors: 3, strength: 2, negativeFlavors: { count: 4, versionGroups: ['platinum'] } },
  smoothness: {
    sheenCap: 255,
    floor: { min: 15, versionGroups: ['platinum'] },
    stirringBonus: { min: 1, max: 10, versionGroups: DPPT },
    amitySquareBonus: { max: 9, versionGroups: BDSP },
  },
  likedMultiplier: 1.1,
  dislikedMultiplier: 0.9,
  conditions: CONDITIONS,
  gift: { name: 'Mild Poffin', versionGroups: DPPT, level: 60, smoothness: 40, flavors: { spicy: 60, dry: 30, sweet: 30, bitter: 30, sour: 30 } },
  shop: {
    versionGroups: ['platinum'],
    poffins: pairs.map(([a, b]) => ({ level: 32, flavors: { [a]: 32, [b]: 32 }, smoothness: 20, price: 6400 })),
  },
};

const RSE = ['ruby-sapphire', 'emerald'];
const ORAS = ['omega-ruby-alpha-sapphire'];

const SINGLE_COLORS: Record<Flavor, string> = { spicy: 'red', dry: 'blue', sweet: 'pink', bitter: 'green', sour: 'yellow' };
const DOUBLE_COLORS: Record<Flavor, string> = { spicy: 'purple', dry: 'indigo', sweet: 'brown', bitter: 'liteblue', sour: 'olive' };
const SPEED_BASE = 333;
const GOLD_ABOVE = 50;
const BLACK_NEGATIVES = 4;

const berry = (name: string) => toId(`${name} Berry`);
const NPC_BERRIES = ['Cheri', 'Chesto', 'Pecha', 'Rawst', 'Aspear'];
const BLEND_MASTER_BERRIES = ['Spelon', 'Pamtre', 'Watmel', 'Durin', 'Belue'];
/** What the NPCs add when the player adds one of their own five Berries, and then by the player's Berry number for every other. */
const OWN_SETS = [[4, 3, 2], [0, 4, 3], [1, 0, 4], [2, 1, 0], [3, 2, 1]];
const OTHER_SETS = [[0, 2, 3], [1, 3, 4], [2, 4, 0], [3, 0, 1], [4, 1, 2]];
const BLEND_MASTER_OWN = ['Tamato', 'Cornn', 'Magost', 'Rabuta', 'Nomel'];
const named = (sets: number[][]) => sets.map(set => set.map(i => berry(NPC_BERRIES[i]!)));

type PlusChance = CookingFiles['pokeblocks']['remake']['berries'][number]['plusChance'];
const PLUS: Record<PlusChance, [string, string, string, string, string]> = {
  'very-low': ['Cheri Figy Leppa Razz', 'Bluk Chesto Oran Wiki', 'Mago Nanab Pecha Persim', 'Aguav Rawst Wepear', 'Aspear Iapapa Pinap'],
  low: ['Pomeg Tamato', 'Belue Cornn Kelpsy Pamtre', 'Magost Qualot Spelon', 'Durin Hondew Lum Rabuta Watmel', 'Grepa Nomel Sitrus'],
  medium: ['Chople Haban Occa Payapa Roseli', 'Coba Passho Yache', 'Colbur Kasib', 'Babiri Kebia Rindo Tanga', 'Charti Chilan Shuca Wacan'],
  'medium-high': ['', 'Apicot Ganlon', 'Kee Petaya', 'Salac', 'Liechi Maranga'],
  high: ['Custap', 'Rowap', '', 'Micle', 'Enigma Jaboca'],
  guaranteed: ['', '', 'Lansat', 'Starf', ''],
};
const PLUS_COLORS = ['red', 'blue', 'pink', 'green', 'yellow'];

/** RPM rows of the NPC accuracy table: percent chances of each press, and the speed one press adds. */
const accuracy = (npc: string, rows: [number, number, number, number, number, number][]) =>
  rows.map(([minRpm, perfect, good, miss, ignore, rpm]) => ({ npc, minRpm, perfect, good, miss, ignore, rpm }));
const NPC_ACCURACY = [
  ...accuracy('first', [[0, 25, 75, 0, 0, 15.82], [27.46, 20, 60, 10, 10, 11.25], [82.39, 10, 20, 30, 40, -3.52]]),
  ...accuracy('second', [[0, 33, 67, 0, 0, 16.38], [27.46, 35, 25, 10, 30, 9.49], [82.39, 35, 25, 10, 30, 1.05]]),
  ...accuracy('third', [[0, 11, 89, 0, 0, 14.83], [27.46, 40, 5, 5, 50, 8.44], [82.39, 40, 5, 5, 50, 2.11]]),
  ...accuracy('blend-master', [[0, 100, 0, 0, 0, 21.09], [82.39, 100, 0, 0, 0, 7.03]]),
];

interface Taste { versionGroups: string[]; flavors: Partial<Record<Flavor, number>> | { missing: unknown } }
/** What the NPC table check reads of a Berry record. */
export interface BerryTastes { taste?: Taste[]; eReader?: { name: string; taste: Taste[] }[] }

type NpcResult = NonNullable<CookingFiles['pokeblocks']['npcResults']>[number];
const BLENDERS = ['one-npc', 'two-npcs', 'three-npcs', 'blend-master'] as const;
type Flavors = Partial<Record<Flavor, number>>;

/** The color and level of a block of the named Berries at 100 RPM, from the constants that ship. */
function blend(berries: readonly Flavors[]): { color: string; level: number } {
  const summed = Object.fromEntries(FLAVORS.map(f => [f, berries.reduce((sum, b) => sum + (b[f] ?? 0), 0)])) as Record<Flavor, number>;
  const weakened = FLAVORS.map(f => summed[f] - summed[WEAKENED_BY[f]]);
  const negatives = weakened.filter(v => v < 0).length;
  // The game works in hundredths and rounds half up.
  const multiplier = Math.floor(10000 / SPEED_BASE) + 100;
  const values = weakened.map(v => Math.floor((Math.floor((Math.max(v - negatives, 0) * multiplier) / 10) + 5) / 10));
  const level = Math.max(...values);
  const present = values.filter(v => v > 0).length;
  const strongest = FLAVORS[values.indexOf(level)]!;
  const color = present === 0 || negatives >= BLACK_NEGATIVES ? 'black'
    : present >= 4 ? 'white'
    : present === 3 ? 'gray'
    : level > GOLD_ABOVE ? 'gold'
    : (present === 1 ? SINGLE_COLORS : DOUBLE_COLORS)[strongest];
  return { color, level };
}

/** The rows of the page's table of blocks made with NPCs that the shipped constants do not give. Only those ship. */
export function unreproducedNpcRows(rows: readonly PokeblockNpcRow[], berries: Readonly<Record<string, BerryTastes>>): NpcResult[] {
  const gen3 = (name: string, taste: Taste[] | undefined): Flavors => {
    const flavors = taste?.find(t => t.versionGroups.includes('ruby-sapphire'))?.flavors;
    if (!flavors || 'missing' in flavors) throw new Error(`cooking: the NPC table Berry ${name} has no Ruby, Sapphire and Emerald flavors`);
    return flavors;
  };
  const eReader = new Map(Object.values(berries).flatMap(b => b.eReader ?? []).map(b => [b.name, b]));
  const item = (id: string): Flavors => gen3(id, berries[id]?.taste);
  return rows.flatMap(({ berry: name, blocks }, index) => {
    const extra = eReader.get(name);
    const own = extra ? gen3(name, extra.taste) : item(toId(name));
    // The table is in Berry number order, and every e-Reader Berry has the number of the Enigma Berry.
    const number = extra ? undefined : index + 1;
    const weakest = () => FLAVORS.map(f => own[f] ?? 0).reduce((low, v, i, all) => (v < all[low]! ? i : low), 0);
    const byWeakest = number === undefined || toId(name) === 'enigma-berry';
    const set = byWeakest ? OTHER_SETS[weakest()]! : number <= 5 ? OWN_SETS[number - 1]! : OTHER_SETS[(number - 1) % 5]!;
    const slot = byWeakest ? weakest() : (number - 1) % 5;
    const master = !byWeakest && BLEND_MASTER_BERRIES.includes(name.replace(' Berry', '')) ? BLEND_MASTER_OWN[slot]! : BLEND_MASTER_BERRIES[slot]!;
    return blocks.flatMap((block, i) => {
      const npcs = i === 3 ? [item(berry(master))] : set.slice(0, i + 1).map(n => item(berry(NPC_BERRIES[n]!)));
      const ours = blend([own, ...npcs]);
      return ours.color === block.color && ours.level === block.level ? [] : [{ berry: name, blender: BLENDERS[i]!, ...block }];
    });
  });
}

export function pokeblocks(item: (name: string) => string, npcRows: readonly PokeblockNpcRow[], berries: Readonly<Record<string, BerryTastes>>): CookingFiles['pokeblocks'] {
  const npcResults = unreproducedNpcRows(npcRows, berries);
  return {
    versionGroups: [...RSE, ...ORAS],
    blending: {
      versionGroups: RSE,
      flavorWeakening: WEAKENING,
      tieOrder: [...FLAVORS],
      speedBase: SPEED_BASE,
      colors: { one: SINGLE_COLORS, two: DOUBLE_COLORS, goldAbove: GOLD_ABOVE, grayFlavors: 3, whiteFlavors: 4 },
      black: { sameBerry: true, negativeFlavors: BLACK_NEGATIVES, randomFlavors: 3, strength: 2 },
      feel: { subtractPerBerry: 1, sheenCap: 255 },
      likedMultiplier: 1.1,
      dislikedMultiplier: 0.9,
      conditions: CONDITIONS,
      npcs: {
        ownBerries: NPC_BERRIES.map(berry), ownSets: named(OWN_SETS), otherSets: named(OTHER_SETS),
        blendMaster: BLEND_MASTER_BERRIES.map(berry), blendMasterWhenOwn: BLEND_MASTER_OWN.map(berry),
        accuracy: NPC_ACCURACY,
      },
    },
    remake: {
      versionGroups: ORAS,
      points: { regular: 8, plus: 16 },
      regularPointsByConditionTotal: [{ minTotal: 256, points: 6 }, { minTotal: 512, points: 4 }, { minTotal: 768, points: 3 }, { minTotal: 1024, points: 2 }],
      affectionBonus: [{ minHearts: 2, points: 1 }, { minHearts: 4, points: 2 }, { minHearts: 5, points: 4 }],
      conditionCap: 255,
      rainbowBerryColors: 4,
      berries: (Object.keys(PLUS) as PlusChance[]).flatMap(plusChance => PLUS[plusChance].flatMap((names, i) =>
        names.split(' ').filter(Boolean).map(name => ({ item: item(`${name} Berry`), color: PLUS_COLORS[i]!, plusChance })))),
    },
    ...(npcResults.length ? { npcResults } : {}),
  };
}
