/**
 * The stat and training rules (tickets 013 and 016), read by hand from Bulbapedia and, for the rounding of Let's Go and the standard formula of
 * Colosseum and XD, from PKHeX `cd20cbed` (`PKM.LoadStats`, `PB7.LoadStats`, `PB7.CalcCP`). Numbers and join keys only. A rule names the version groups
 * a source covers: a statement about a generation covers its main games, and a side game or DLC group is named only where a source names it. `NS` is a
 * value the games have and no source states.
 *
 * Bulbapedia revisions: Stat 4649474, Effort values 4685904, Individual values 4687272, Go Power 4642511, Nature 4631441, Hyper Training 4671853,
 * Candy 4471031, Vitamin 4519065, Pokérus 4643397, Power item 4472941, Macho Brace 4657504, Feather 4605029, Mochi 4646799, Stat point 4565742,
 * Pokémon Champions 4693396, Level 4683173, Pomeg Berry 4692614.
 *
 * The formulas are written out in the schema docs. `ticket 013`'s research notes hold the disagreements between the sources.
 */
import { marker } from '../history/markers.ts';
import { StatRulesSchema, type CandyCost, type StatRule, type StatRulesFile, type TrainingItem, type TrainingModifier } from '../schema/statRules.ts';

const NS = marker('no-source');

const G1 = ['red-green-japan', 'blue-japan', 'yellow', 'red-blue'];
const G2 = ['gold-silver', 'crystal'];
const RS = ['ruby-sapphire'];
const FRLG = ['firered-leafgreen'];
const EMERALD = ['emerald'];
const G3 = [...RS, ...EMERALD, ...FRLG];
const GAMECUBE = ['colosseum', 'xd'];
const G4 = ['diamond-pearl', 'platinum', 'heartgold-soulsilver'];
const G5 = ['black-white', 'black-2-white-2'];
const G6 = ['x-y', 'omega-ruby-alpha-sapphire'];
const G7 = ['sun-moon', 'ultra-sun-ultra-moon'];
const SWSH = ['sword-shield', 'the-isle-of-armor', 'the-crown-tundra'];
const BDSP = ['brilliant-diamond-shining-pearl'];
const SV = ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk'];
const LGPE = ['lets-go-pikachu-lets-go-eevee'];
const LA = ['legends-arceus'];
const ZA = ['legends-za', 'mega-dimension'];
const CHAMPIONS = ['champions'];

const natureMultipliers = { raised: 1.1, neutral: 1, lowered: 0.9 };
const level = { max: 100 };
const iv = { kind: 'iv', min: 0, max: 31 } as const;
const standardConstants = { baseMultiplier: 2, effortDivisor: 4, levelDivisor: 100, hpLevelBonus: 10, otherBonus: 5 };
const effortValues = (perStatMax: number | typeof NS, totalMax: number | typeof NS) =>
  ({ kind: 'effort-values', perStatMax, totalMax, pointsPerStat: 4, yieldFrom: 'effort-yield' }) as const;
const hyper = (minLevel: number) => ({ minLevel, countsAsIv: 31 });
const standard = (versionGroups: string[], training: StatRule['training'], hyperTraining?: StatRule['hyperTraining']): StatRule => ({
  versionGroups, formula: 'standard', constants: standardConstants, level, individualValues: iv, training, natureMultipliers,
  ...(hyperTraining ? { hyperTraining } : {}), oneHpBaseStat: 1,
});

const rules: StatRule[] = [
  {
    versionGroups: [...G1, ...G2], formula: 'generation-1',
    constants: { dvMultiplier: 2, statExperienceDivisor: 4, statExperienceRootMax: 255, levelDivisor: 100, hpLevelBonus: 10, otherBonus: 5 },
    level, individualValues: { kind: 'dv', min: 0, max: 15 },
    training: { kind: 'stat-experience', perStatMax: 65535, yieldFrom: 'base-stats' },
  },
  standard([...G3, ...G4, ...G5], effortValues(255, 510)),
  standard(GAMECUBE, effortValues(NS, NS)),
  standard(G6, effortValues(252, 510)),
  standard(G7, effortValues(252, 510), hyper(100)),
  standard([...SWSH, ...BDSP], effortValues(252, 510), hyper(100)),
  standard(SV, effortValues(252, 510), hyper(50)),
  standard(ZA, effortValues(NS, NS), NS),
  {
    versionGroups: LGPE, formula: 'lets-go',
    constants: { baseMultiplier: 2, levelDivisor: 100, hpLevelBonus: 10, otherBonus: 5 },
    level, individualValues: iv,
    training: { kind: 'awakening-values', perStatMax: 200, totalMax: 1200, pointsPerStat: 1 },
    natureMultipliers, friendshipBonus: { maxFriendship: 255, steps: 10, percentPerStep: 1 }, hyperTraining: NS,
    combatPower: { max: 10000, levelMultiplier: 6, levelDivisor: 100, awakeningLevelMultiplier: 4, awakeningLevelDivisor: 100, awakeningBonus: 2 },
    oneHpBaseStat: 1,
  },
  {
    versionGroups: LA, formula: 'legends-arceus',
    constants: { hpLevelDivisor: 100, otherLevelDivisor: 50, otherDivisor: 1.5, effortBonusDivisor: 2.5 },
    level, training: { kind: 'effort-levels', perStatMax: 10 }, natureMultipliers, hyperTraining: { minLevel: 1, minEffortLevel: 3 },
  },
  {
    versionGroups: CHAMPIONS, formula: 'champions',
    constants: { hpBonus: 75, otherBonus: 20 },
    level: { max: 50, fixed: 50 },
    training: { kind: 'stat-points', perStatMax: 32, totalMax: 66, pointsPerStat: 1, effortValueConversion: { firstPoint: 4, nextPoint: 8 } },
    natureMultipliers,
  },
];

const item = (versionGroups: string[], id: string, values: Omit<TrainingItem, 'versionGroups' | 'item'>): TrainingItem => ({ versionGroups, item: id, ...values });
type Stat = NonNullable<TrainingItem['stats']>[number];

/** Zinc is Generation 3 on: in Generations 1 and 2 Calcium raises both Special stats. */
const VITAMINS: [string, Stat][] = [['hp-up', 'hp'], ['protein', 'atk'], ['iron', 'def'], ['calcium', 'spa'], ['zinc', 'spd'], ['carbos', 'spe']];
const vitaminItems = [
  ...VITAMINS.filter(([id]) => id !== 'zinc').map(([id, stat]) => item([...G1, ...G2], id, { stats: id === 'calcium' ? ['spa', 'spd'] : [stat], amount: 2560, upTo: 25600, atCap: 'refuses' })),
  ...VITAMINS.flatMap(([id, stat]) => [
    item([...G3, ...G4, ...G5, ...G6, ...G7], id, { stats: [stat], amount: 10, upTo: 100, atCap: 'refuses' }),
    item([...SWSH, ...BDSP, ...SV], id, { stats: [stat], amount: 10, atCap: NS }),
  ]),
];

const WINGS: [string, Stat][] = [['health-wing', 'hp'], ['muscle-wing', 'atk'], ['resist-wing', 'def'], ['genius-wing', 'spa'], ['clever-wing', 'spd'], ['swift-wing', 'spe']];
const wingItems = WINGS.map(([id, stat]) => item([...G5, ...G6, ...G7, ...SWSH, ...BDSP, ...SV], id, { stats: [stat], amount: 1, atCap: NS }));

const MOCHI: [string, Stat][] = [['health-mochi', 'hp'], ['muscle-mochi', 'atk'], ['resist-mochi', 'def'], ['genius-mochi', 'spa'], ['clever-mochi', 'spd'], ['swift-mochi', 'spe']];
const mochiItems = MOCHI.map(([id, stat]) => item(SV, id, { stats: [stat], amount: 10, atCap: NS }));

const BERRIES: [string, Stat][] = [['pomeg-berry', 'hp'], ['kelpsy-berry', 'atk'], ['qualot-berry', 'def'], ['hondew-berry', 'spa'], ['grepa-berry', 'spd'], ['tamato-berry', 'spe']];
const berryItems = BERRIES.flatMap(([id, stat]) => [
  item([...EMERALD, ...G5, ...G6, ...G7, ...SWSH, ...BDSP, ...SV], id, { stats: [stat], amount: -10, atCap: NS }),
  item(G4, id, { stats: [stat], amount: -10, atCap: NS, dropsTo: { above: 110, to: 100 } }),
]);

const CANDY_STATS: [string, Stat][] = [['health', 'hp'], ['mighty', 'atk'], ['tough', 'def'], ['smart', 'spa'], ['courage', 'spd'], ['quick', 'spe']];
const statCandies = CANDY_STATS.flatMap(([name, stat]) => [
  item(LGPE, `${name}-candy`, { stats: [stat], amount: 1, upTo: 50, atCap: NS }),
  item(LGPE, `${name}-candy-l`, { stats: [stat], amount: 1, upTo: 100, atCap: NS, minLevel: 30 }),
  item(LGPE, `${name}-candy-xl`, { stats: [stat], amount: 1, upTo: 200, atCap: NS, minLevel: 60 }),
]);
const SPECIES_CANDY = [
  'abra', 'aerodactyl', 'articuno', 'bellsprout', 'bulbasaur', 'caterpie', 'chansey', 'charmander', 'clefairy', 'cubone', 'diglett', 'ditto', 'doduo', 'dratini', 'drowzee',
  'eevee', 'ekans', 'electabuzz', 'exeggcute', 'farfetchd', 'gastly', 'geodude', 'goldeen', 'grimer', 'growlithe', 'hitmonchan', 'hitmonlee', 'horsea', 'jigglypuff',
  'jynx', 'kabuto', 'kangaskhan', 'koffing', 'krabby', 'lapras', 'lickitung', 'machop', 'magikarp', 'magmar', 'magnemite', 'mankey', 'meltan', 'meowth', 'mew',
  'mewtwo', 'moltres', 'mr-mime', 'nidoran-f', 'nidoran-m', 'oddish', 'omanyte', 'onix', 'paras', 'pidgey', 'pikachu', 'pinsir', 'poliwag', 'ponyta', 'porygon',
  'psyduck', 'rattata', 'rhyhorn', 'sandshrew', 'scyther', 'seel', 'shellder', 'slowpoke', 'snorlax', 'spearow', 'squirtle', 'staryu', 'tangela', 'tauros',
  'tentacool', 'venonat', 'voltorb', 'vulpix', 'weedle', 'zapdos', 'zubat',
];
const speciesCandies = SPECIES_CANDY.map(name => item(LGPE, `${name}-candy`, { stats: ['hp', 'atk', 'def', 'spa', 'spd', 'spe'], amount: 1, upTo: 200, atCap: NS }));

/** The candy cost of one more awakening value, by the value being reached: `[from, to, cost]`. */
const COSTS: Record<'regular' | 'l' | 'xl' | 'species', [number, number, number][]> = {
  regular: [[1, 10, 1], [11, 14, 2], [15, 17, 3], [18, 20, 4], [21, 22, 5], [23, 24, 6], [25, 26, 7], [27, 28, 8], [29, 30, 9], [31, 31, 10], [32, 33, 11], [34, 34, 12],
    [35, 36, 13], [37, 37, 14], [38, 38, 15], [39, 40, 16], [41, 42, 17], [43, 45, 18], [46, 47, 19], [48, 50, 20]],
  l: [[1, 50, 1], [51, 57, 2], [58, 75, 3], [76, 100, 4]],
  xl: [[1, 100, 1], [101, 153, 2], [154, 158, 3], [159, 164, 4], [165, 169, 5], [170, 174, 6], [175, 179, 7], [180, 183, 8], [184, 187, 9], [188, 192, 10], [193, 196, 11], [197, 200, 12]],
  species: [[1, 200, 1]],
};
const candyCosts: CandyCost[] = (['regular', 'l', 'xl', 'species'] as const).flatMap(size => COSTS[size].map(([from, to, cost]) => ({ versionGroups: LGPE, size, from, to, cost })));

const POWER_ITEMS: [string, Stat][] = [['power-weight', 'hp'], ['power-bracer', 'atk'], ['power-belt', 'def'], ['power-lens', 'spa'], ['power-band', 'spd'], ['power-anklet', 'spe']];
const modifiers: TrainingModifier[] = [
  { versionGroups: [...G2, ...G3, ...G4, ...G5, ...G6, ...G7, ...SWSH, ...BDSP], source: 'pokerus', multiply: 2 },
  { versionGroups: [...G3, ...G4, ...G5, ...G6, ...SWSH, ...BDSP], source: 'macho-brace', multiply: 2, speed: 0.5 },
  ...POWER_ITEMS.flatMap(([source, stat]) => [
    { versionGroups: [...G4, ...G5, ...G6], source, add: { stat, amount: 4 }, speed: 0.5 },
    { versionGroups: [...G7, ...SWSH, ...BDSP, ...SV], source, add: { stat, amount: 8 }, speed: 0.5 },
  ]),
];

/** `stat-rules.json`. Every version group a row names must exist. */
export function buildStatRules(versionGroups: Readonly<Record<string, unknown>>): StatRulesFile {
  const file = StatRulesSchema.parse({ rules, items: [...vitaminItems, ...wingItems, ...mochiItems, ...berryItems, ...statCandies, ...speciesCandies], modifiers, candyCosts });
  const named = new Set(Object.values(file).flatMap(rows => rows.flatMap(row => row.versionGroups)));
  const unknown = [...named].filter(vg => !versionGroups[vg]);
  if (unknown.length > 0) throw new Error(`stat rules: unknown version group ${unknown.join(', ')}`);
  return file;
}
