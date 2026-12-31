/**
 * The battle, catch, experience and friendship constants (tickets 013, 016 and 023), read by hand. Numbers and join keys only. A statement about a
 * generation covers its main games; a side game or DLC group is named only where a page or table names it. `NS` is a value the games have and no source states.
 *
 * Bulbapedia revisions: Damage 4695985, Critical hit 4695594, Catch rate 4694755, Experience 4668254, Friendship 4675949, Affection 4556952,
 * Stat modifier 4687649, Terrain 4636196, Weather 4690762, Aurora Veil 4687016, Reflect 4693599, Light Screen 4693598, Same-type attack bonus 4360901,
 * Exp. Share 4639783, Exp. Charm 4625571, Lucky Egg 4668525, Cooldown 4682827, Plus Move 4663448.
 *
 * pret, compared by hand for Generations 1 to 4: pokered, pokecrystal, pokeemerald and pokeplatinum at the commits in `PRET_PINS`, pokeheartgold
 * `8b64f1e27998b3fd16611f1b8a2c31e0fc5796fa`. The catch constants, ball multipliers, experience multipliers, critical hit tables and screen and
 * spread factors that were compared agree with Bulbapedia; one number replaces a Bulbapedia one: Generation 2 sandstorm takes 1/8 of maximum HP (pokecrystal
 * `GetEighthMaxHP`), where the Weather page says 1/16. pokeheartgold's Heavy Ball tests the catch rate
 * where it means the weight, which gives the -20 Bulbapedia states. pokeemerald boosts stats by 1.1 for some badges; 023 lists no such row, so it is left out.
 *
 * The status condition capture bonus and damage factors ship in the status conditions and are not repeated.
 */
import { marker } from '../history/markers.ts';
import { BattleRulesSchema, type ActiveAbility, type AffectionRule, type BallRule, type BattleFactor, type BattleRulesFile, type CooldownRule, type FriendshipRule } from '../schema/battleRules.ts';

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

const G8 = [...SWSH, ...BDSP];
const G12 = [...G1, ...G2];
const G34 = [...G3, ...G4];
const G6ON = [...G6, ...G7, ...G8, ...SV];
const G5ON = [...G5, ...G6ON];
const G7ON = [...G7, ...G8, ...SV];

type Extra = Pick<BattleFactor, 'when' | 'range' | 'values'>;
const f = (versionGroups: string[], id: string, value?: BattleFactor['value'], extra: Extra = {}): BattleFactor =>
  ({ versionGroups, id, ...(value === undefined ? {} : { value }), ...extra });
const w = (...when: string[]) => ({ when });
const q = (n: number): [number, number] => [n, 4096];

const damage: BattleFactor[] = [
  f([...G12, ...G34, ...G5ON, ...ZA], 'level-multiplier', [2, 5]),
  f([...G12, ...G34, ...G5ON, ...ZA], 'level-bonus', 2), f([...G12, ...G34, ...G5ON, ...ZA], 'divisor', 50), f([...G12, ...G34, ...G5ON, ...ZA], 'base-bonus', 2),
  f(LA, 'attack-bonus', 100), f(LA, 'level-multiplier', 15), f(LA, 'defense-bonus', 50), f(LA, 'divisor', 5),
  f(ZA, 'final', 0.7),
  f(G12, 'random-factor', undefined, { range: [217, 255], values: [255] }),
  f([...G34, ...G5ON, ...LA, ...ZA], 'random-factor', undefined, { range: [85, 100], values: [100] }),
  f([...GAMECUBE, ...LGPE, ...CHAMPIONS], 'formula', NS),
];

/** Gen V on `other` factors: `[id, value, ...conditions]`. */
const OTHER: [string, BattleFactor['value'], ...string[]][] = [
  ['behemoth-blade', 2, 'target-dynamaxed'], ['behemoth-bash', 2, 'target-dynamaxed'], ['dynamax-cannon', 2, 'target-dynamaxed'],
  ['minimize', 2, 'target-minimized', 'move-hits-minimize'], ['earthquake', 2, 'target-digging'], ['magnitude', 2, 'target-digging'],
  ['surf', 2, 'target-diving'], ['whirlpool', 2, 'target-diving'], ['collision-course', q(5461), 'super-effective'], ['electro-drift', q(5461), 'super-effective'],
  ['multiscale', 0.5, 'target-full-hp'], ['shadow-shield', 0.5, 'target-full-hp'], ['fluffy', 0.5, 'contact'], ['punk-rock', 0.5, 'sound'],
  ['ice-scales', 0.5, 'special'], ['friend-guard', 0.75, 'ally-of-target'], ['filter', 0.75, 'super-effective'], ['prism-armor', 0.75, 'super-effective'],
  ['solid-rock', 0.75, 'super-effective'], ['neuroforce', 1.25, 'super-effective'], ['sniper', 1.5, 'critical'], ['tinted-lens', 2, 'not-very-effective'],
  ['fluffy', 2, 'fire-move'], ['resist-berry', 0.5, 'super-effective'], ['resist-berry', 0.25, 'super-effective', 'ripen'], ['chilan-berry', 0.5, 'normal-move'],
  ['chilan-berry', 0.25, 'normal-move', 'ripen'], ['expert-belt', q(4915), 'super-effective'], ['life-orb', q(5324)],
];
/** The factors of a move or ability that not every group from Generation V on has. */
const OTHER_GROUPS: Readonly<Record<string, string[]>> = {
  'behemoth-blade': SWSH, 'behemoth-bash': SWSH, 'dynamax-cannon': SWSH, 'collision-course': SV, 'electro-drift': SV,
  'punk-rock': [...SWSH, ...SV], 'ice-scales': [...SWSH, ...SV], fluffy: [...G7, ...SWSH, ...SV], 'shadow-shield': [...G7, ...SWSH, ...SV],
  'prism-armor': [...G7, ...SWSH, ...SV], neuroforce: [...G7, ...SWSH, ...SV], 'friend-guard': G5ON,
};
const METRONOME = [4096, 4915, 5734, 6553, 7372, 8192].map(q);

const multipliers: BattleFactor[] = [
  f([...G12, ...G34, ...G5ON, ...ZA], 'same-type', 1.5), f(LA, 'same-type', 1.25), f([...G4, ...G5ON], 'same-type', 2, w('adaptability')),
  f(SV, 'same-type', 2, w('tera-matches-original-type')), f(SV, 'same-type', 2.25, w('tera-matches-original-type', 'adaptability')),
  f([...G12, ...G34, ...G5], 'critical', 2), f([...G6ON, ...LA, ...ZA], 'critical', 1.5),
  f(G4, 'critical', 3, w('sniper')),
  f(G3, 'spread', 0.5), f([...G4, ...G5ON], 'spread', 0.75), f(G7, 'spread', 0.5, w('battle-royal')),
  f([...G34, ...G5ON, ...ZA], 'burn', 0.5, w('physical')), f(LA, 'burn', 0.5, w('physical')), f(LA, 'frostbite', 0.5, w('special')),
  f([...G2, ...G34, ...G5ON], 'weather', 1.5, w('rain', 'water-move')), f([...G2, ...G34, ...G5ON], 'weather', 1.5, w('harsh-sunlight', 'fire-move')),
  f([...G2, ...G34, ...G5ON], 'weather', 0.5, w('rain', 'fire-move')), f([...G2, ...G34, ...G5ON], 'weather', 0.5, w('harsh-sunlight', 'water-move')),
  f(LA, 'weather', 0.75, w('rain', 'fire-move')), f(ZA, 'weather', 1.2, w('rain', 'water-move')), f(ZA, 'weather', 0.8, w('rain', 'fire-move')),
  f(G12, 'screen-defense', 2), f(G34, 'screen', 0.5, w('single')), f(G34, 'screen', [2, 3], w('double')),
  f(G5ON, 'screen', 0.5, w('single')), f(G5, 'screen', q(2703), w('double')), f(G6ON, 'screen', q(2732), w('double')), f(ZA, 'screen', 0.66),
  f([...G6, ...G7], 'terrain', 1.5, w('grounded', 'own-type')), f([...G8, ...SV], 'terrain', 1.3, w('grounded', 'own-type')),
  f(G6ON, 'terrain', 0.5, w('misty-terrain', 'dragon-move')), f(G6ON, 'terrain', 0.5, w('grassy-terrain', 'earthquake-move')),
  f([...G4, ...G5ON], 'weather-special-defense', 1.5, w('sandstorm', 'rock-type')), f(SV, 'weather-defense', 1.5, w('snow', 'ice-type')),
  f(G2, 'weather-damage', [1, 8], w('sandstorm')), f([...G34, ...G5ON], 'weather-damage', [1, 16], w('sandstorm')), f([...G34, ...G5, ...G6, ...G7, ...G8], 'weather-damage', [1, 16], w('hail')),
  f(['xd'], 'weather-damage', [1, 16], w('shadow-sky')),
  f(LA, 'weather-speed', 1.33, w('harsh-sunlight', 'grass-type')), f(LA, 'weather-speed', 1.33, w('snow', 'ice-type')),
  f(G2, 'type-item', 1.1), f(G2, 'badge', 1.125), f(G4, 'life-orb', 1.3), f(G4, 'metronome', undefined, { values: [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2] }),
  f(G4, 'solid-rock', 0.75, w('super-effective')), f(G4, 'filter', 0.75, w('super-effective')), f(G4, 'expert-belt', 1.2, w('super-effective')),
  f(G4, 'tinted-lens', 2, w('not-very-effective')), f(G4, 'resist-berry', 0.5, w('super-effective')), f(G4, 'chilan-berry', 0.5, w('normal-move')),
  ...OTHER.map(([id, value, ...when]) => f(when.includes('ripen') ? [...SWSH, ...SV] : OTHER_GROUPS[id] ?? G5ON, id, value, when.length > 0 ? { when } : {})),
  f(G5ON, 'metronome', undefined, { values: METRONOME }),
  f(G6, 'parental-bond', 0.5, w('second-strike')), f([...G7, ...SV], 'parental-bond', 0.25, w('second-strike')),
  f(SV, 'glaive-rush', 2, w('target-used-last-turn')),
  f(CHAMPIONS, 'unseen-fist', 0.25, w('through-protection')), f(CHAMPIONS, 'piercing-drill', 0.25, w('through-protection')),
  f([...G7, ...SWSH], 'z-or-max-move', 0.25, w('through-protection')),
  f(SV, 'tera-shield', 0.2, w('not-terastallized')), f(SV, 'tera-shield', 0.35, w('terastallized', 'other-type-move')), f(SV, 'tera-shield', 0.75, w('terastallized', 'tera-type-move')),
  f(ZA, 'stat-boosted', 1.5), f(ZA, 'stat-dropped', 0.67), f(ZA, 'alpha-stat', 2, w('wild')), f(ZA, 'x-item-stat', 2, w('battle-club')),
  ...[1.1, 1.25, 1.5].flatMap((value, i) => ['attack-power', 'defense-power', 'move-power'].map(id => f(ZA, id, value, w(`donut-level-${i + 1}`)))),
  ...([[10, 9], [10, 8], [100, 65]] as [number, number][]).map((value, i) => f(ZA, 'resistance-power', value, w(`donut-level-${i + 1}`))),
  f(ZA, 'protect', 0.25, w('plus-move')), f(ZA, 'resist-berry', 0.5, w('super-effective')), f(ZA, 'expert-belt', 1.2, w('super-effective')), f(ZA, 'life-orb', 1.3), f(ZA, 'chilan-berry', 0.5, w('normal-move')),
  ...([['8x', 8, 10.4, 1.512, 6.552], ['4x', 4, 5.2, 0.756, 3.276], ['2x', 2, 2.6, 0.6, 2.6], ['1x', 1, 1.2, 0.3, 1.2], ['half', 0.6, 0.72, 0.18, 0.72],
    ['quarter', 0.3, 0.36, 0.09, 0.36], ['eighth', 0.15, 0.18, 0.045, 0.18]] as const).map(([step, ...values]) => f(ZA, `effectiveness-${step}`, undefined, { values: [...values] })),
  f(ZA, 'boss-attacker-on-immune', 0.3),
  f(LA, 'wild-might-stat', 1.5),
];

const atk = [[2, 8], [2, 7], [2, 6], [2, 5], [2, 4], [2, 3], 1, [3, 2], [4, 2], [5, 2], [6, 2], [7, 2], [8, 2]] as [number, number][];
const hundredths = (...values: number[]) => values.map((n): [number, number] => [n, 100]);
const early = hundredths(25, 28, 33, 40, 50, 66, 100, 150, 200, 250, 300, 350, 400);
const stageRow = (versionGroups: string[], id: string, values: NonNullable<BattleFactor['values']>) => f(versionGroups, id, undefined, { values, range: [-6, 6] });

const stages: BattleFactor[] = [
  stageRow(G12, 'stats', early), stageRow([...G34, ...G5ON], 'stats', atk),
  stageRow(G1, 'accuracy', early), stageRow([...G2, ...G34], 'accuracy', hundredths(33, 36, 43, 50, 60, 75, 100, 133, 166, 200, 233, 266, 300)),
  stageRow(G5ON, 'accuracy', [[3, 9], [3, 8], [3, 7], [3, 6], [3, 5], [3, 4], 1, [4, 3], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3]]),
  f(LA, 'raised', [3, 2]), f(LA, 'lowered', [2, 3]),
  f([...ZA, ...CHAMPIONS, ...GAMECUBE, ...LGPE], 'stats', NS),
];

/** Generation 1: the threshold out of 256 is `min(floor(baseSpeed / values[0]) * values[1], 255)`. */
const speedRow = (id: string, divisor: number, multiplier: number) => f(G1, id, undefined, { values: [divisor, multiplier] });
const critRow = (versionGroups: string[], chances: [number, number][]) =>
  chances.map((chance, stage) => f(versionGroups, 'chance', chance, { range: [stage, stage === chances.length - 1 ? null : stage] }));

const criticalHits: BattleFactor[] = [
  speedRow('normal', 2, 1), speedRow('high-ratio', 2, 8), speedRow('focus-energy', 8, 1), speedRow('focus-energy-high-ratio', 4, 4),
  ...critRow(G2, [[17, 256], [1, 8], [1, 4], [85, 256], [1, 2]]),
  ...critRow([...G34, ...G5], [[1, 16], [1, 8], [1, 4], [1, 3], [1, 2]]),
  ...critRow(G6, [[1, 16], [1, 8], [1, 2], [1, 1]]),
  ...critRow(G7ON, [[1, 24], [1, 8], [1, 2], [1, 1]]),
  f([...G6, ...G7], 'max-affection', 2), f([...LGPE, ...G8, ...SV], 'max-friendship', 2),
  f([...ZA, ...CHAMPIONS, ...LA, ...GAMECUBE], 'chance', NS),
];

const darkGrass = ([[0, 29, q(1229)], [30, 150, q(2048)], [151, 300, q(2867)], [301, 450, q(3277)], [451, 600, q(3686)], [601, null, 1]] as const)
  .map(([from, to, value]) => f(G5, 'dark-grass', value, { range: [from, to] }));
const CRITICAL_CAPTURE = [[0, 30, 0], [31, 150, 0.5], [151, 300, 1], [301, 450, 1.5], [451, 600, 2], [601, null, 2.5]] as const;
const GIGANTAMAX: [string, number][] = [['melmetal', 4354], ['urshifu', 4354], ['snorlax', 524], ['other', 291], ['kingler', 217], ['garbodor', 217], ['drednaw', 176],
  ['centiskorch', 176], ['copperajah', 143], ['alcremie', 131], ['sandaconda', 111], ['pikachu', 70], ['meowth', 53]];
const LA_BEHAVIOR: [string, number][] = [['default', 2], ['docile', 2], ['timid', 1], ['aggressive', 1], ['caution', 2], ['eating', 2.5], ['eating-berry', 2.5],
  ['eating-cake', 4], ['sleeping', 4], ['stunned', 3], ['resting', 2.5], ['escaping', 1]];
/** Legends: Z-A rank penalty for the level spans 0-15, 16-20, 21-25, 26-30, 31-40, 41-45, 46-50, 51-65, 66-100. */
const ZA_LEVELS = [0, 16, 21, 26, 31, 41, 46, 51, 66, 101];
const ZA_RANKS: [string, number[]][] = [['z', [1, 0.7, 0.5, 0.3, 0.1, 0.1, 0.1, 0.1, 0.1]], ['y', [1, 0.7, 0.5, 0.3, 0.1, 0.1, 0.1, 0.1, 0.1]],
  ['x', [1, 1, 0.7, 0.5, 0.3, 0.1, 0.1, 0.1, 0.1]], ['w', [1, 1, 1, 0.7, 0.5, 0.3, 0.1, 0.1, 0.1]], ['v', [1, 1, 1, 1, 0.7, 0.5, 0.3, 0.1, 0.1]],
  ['f', [1, 1, 1, 1, 0.7, 0.5, 0.3, 0.1, 0.1]], ['e', [1, 1, 1, 1, 1, 0.7, 0.5, 0.3, 0.1]], ['d', [1, 1, 1, 1, 1, 1, 0.7, 0.5, 0.3]],
  ['c', [1, 1, 1, 1, 1, 1, 1, 0.7, 0.5]], ['b', [1, 1, 1, 1, 1, 1, 1, 1, 0.7]], ['a', [1, 1, 1, 1, 1, 1, 1, 1, 1]]];

const catchRules: BattleFactor[] = [
  f(G1, 'ball-random-max', 255, w('poke-ball')), f(G1, 'ball-random-max', 200, w('great-ball')), f(G1, 'ball-random-max', 150, w('other-ball')),
  f(G1, 'status-threshold', 25, w('sleep-or-freeze')), f(G1, 'status-threshold', 12, w('poison-burn-paralysis')),
  f(G1, 'hp-factor', 12), f(G1, 'hp-factor', 8, w('great-ball')),
  f(G1, 'shake-divisor', 255, w('poke-ball')), f(G1, 'shake-divisor', 200, w('great-ball')), f(G1, 'shake-divisor', 150, w('other-ball')),
  f(G1, 'shake-status-bonus', 10, w('sleep-or-freeze')), f(G1, 'shake-status-bonus', 5, w('poison-burn-paralysis')),
  f(G1, 'shake-thresholds', undefined, { values: [10, 30, 70] }),
  f(G1, 'safari-bait', 0.5), f(G1, 'safari-rock', 2),
  f(G2, 'shake-checks', 3), f(G34, 'shake-checks', 4), f(G34, 'shake-numerator', 1048560), f(G34, 'shake-radicand', 16711680),
  f(GAMECUBE, 'shake-checks', 4),
  f(G5, 'shake-checks', 3), f(G5, 'shake-exponent', 0.25), f(G6ON, 'shake-checks', 4), f(G6ON, 'shake-exponent', 0.1875),
  f([...G5, ...G6ON], 'modified-rate-max', 1044480),
  ...darkGrass,
  ...[1.1, 1.2, 1.3].map((value, i) => f(G5, 'capture-power', value, w(`level-${i + 1}`))),
  ...[1.5, 2, 2.5].map((value, i) => f(G6, 'capture-power', value, w(`level-${i + 1}`))),
  f(['ultra-sun-ultra-moon'], 'roto-catch', 2),
  f(G8, 'level-bonus', undefined, { values: [30, 10, 1] }),
  f(G8, 'badge-penalty', q(410), w('no-final-badge', 'target-outlevels')),
  ...GIGANTAMAX.map(([species, n]) => f(SWSH, `gigantamax-${species}`, q(n), w('max-raid-guest'))),
  f(SWSH, 'max-raid-guest', 2, w('not-gigantamax')),
  ...[2, 1.5, 1, 0.5, 0.25].map((value, i) => f(SWSH, 'event-raid', value, w(`difficulty-${i + 1}`))),
  f(SV, 'level-bonus', undefined, { values: [36, 2, 10, 1], range: [1, 12] }),
  f(SV, 'badge-penalty', 0.8, w('per-missing-badge')),
  ...[1.1, 1.25, 2].map((value, i) => f(SV, 'capture-power', value, w(`level-${i + 1}`))),
  f(SV, 'back-strike', 2),
  ...CRITICAL_CAPTURE.map(([from, to, value]) => f(G5ON, 'critical-capture', value, { range: [from, to] })),
  f(G5ON, 'catching-charm', 2), f(G5ON, 'critical-capture-divisor', 6),
  f(G3, 'safari-catch-factor-divisor', 12.75), f(RS, 'safari-approach', undefined, { values: [4, 3, 2, 1] }), f(EMERALD, 'safari-approach', undefined, { values: [4, 3, 2, 1] }),
  f(FRLG, 'safari-bait', 0.5, { range: [3, null] }), f(FRLG, 'safari-rock', 2, { range: [0, 20] }),
  stageRow([...G4, ...BDSP], 'great-marsh-stage', atk), f([...G4, ...BDSP], 'great-marsh-mud-chance', 0.9),
  f(LGPE, 'base', 1.25), f(LGPE, 'rate-root', 1.85), f(LGPE, 'early-bonus', 1.5, w('before-viridian-forest')),
  f(LGPE, 'throw', 1.5, w('nice')), f(LGPE, 'throw', 2, w('great')), f(LGPE, 'throw', 2.5, w('excellent')),
  f(LGPE, 'berry', 1.5, w('razz-berry')), f(LGPE, 'berry', 2.25, w('silver-razz-berry')), f(LGPE, 'berry', 4, w('golden-razz-berry')),
  f(LGPE, 'shake-numerator', 65535), f(LGPE, 'shake-exponent', [5, 16]), f(LGPE, 'shake-checks', 4),
  f(LA, 'rate-multiplier', 0.75), f(LA, 'outbreak-bonus', 10), f(LA, 'rank-step', 30, { range: [-5, 0] }), f(LA, 'status', 2),
  f(LA, 'back-strike', 1.75), f(LA, 'berry', 1.3, w('razz-berry')), f(LA, 'shake-checks', 2),
  ...LA_BEHAVIOR.map(([behavior, value]) => f(LA, 'behavior', value, w(behavior))),
  f(ZA, 'catch-window', 1.2, w('not-alpha')), f(ZA, 'catch-window', 3, w('alpha')), f(ZA, 'shiny', 3), f(ZA, 'unaware', 1.5), f(ZA, 'back-strike', 2),
  f(ZA, 'alpha', 0.5), f(ZA, 'full-rate-multiplier', 3, { range: [255, 255] }), f(ZA, 'shake-checks', 3),
  ...[1.1, 1.2, 1.35].map((value, i) => f(ZA, 'plush', value, w(`level-${i + 1}`))),
  f(ZA, 'donut-penalty', 0.9, w('one-star-lower')), f(ZA, 'donut-penalty', 0.3, w('two-stars-lower')),
  ...[10, 20, 30].map((value, i) => f(ZA, 'catching-power', value, w(`donut-level-${i + 1}`))),
  ...ZA_RANKS.flatMap(([rank, row]) => row.map((value, i) => f(ZA, 'rank-penalty', value, { when: [`rank-${rank}`], range: [ZA_LEVELS[i]!, ZA_LEVELS[i + 1]! - 1] }))),
  f(CHAMPIONS, 'formula', NS),
];

const b = (versionGroups: string[], ball: string, value: BallRule['value'], extra: Extra & { id?: string } = {}): BallRule =>
  ({ versionGroups, ball, id: 'multiplier', ...(value === undefined ? {} : { value }), ...extra });
const G234 = [...G2, ...G34];
const G3ON = [...G34, ...G5ON];
const HGSS = ['heartgold-soulsilver'];
const APRICORN = [...G2, ...HGSS];
const NO_CONDITION = ['premier-ball', 'luxury-ball', 'heal-ball', 'cherish-ball', 'friend-ball'];

const balls: BallRule[] = [
  b([...G12, ...G34, ...G5ON], 'poke-ball', 1),
  b([...G12, ...G34, ...G5ON], 'great-ball', 1.5), b([...G12, ...G34, ...G5ON], 'ultra-ball', 2),
  b([...G12, ...G34, ...G5ON], 'master-ball', undefined, { id: 'always-catches' }),
  b(G1, 'safari-ball', 2), b([...G2, ...G34, ...G5, ...G6, ...G7, ...BDSP], 'safari-ball', 1.5), b([...SWSH, ...SV], 'safari-ball', 1),
  ...NO_CONDITION.map(ball => b(ball === 'friend-ball' ? [...APRICORN, ...G7ON] : G3ON, ball, 1)),
  b([...APRICORN, ...G7ON], 'level-ball', 2, w('higher-level')), b([...APRICORN, ...G7ON], 'level-ball', 4, w('more-than-double-level')),
  b([...APRICORN, ...G7ON], 'level-ball', 8, w('four-times-level')),
  b(APRICORN, 'lure-ball', 3, w('fishing')), b(G7, 'lure-ball', 5, w('fishing')), b([...G8, ...SV], 'lure-ball', 4, w('fishing')), b(SV, 'lure-ball', 4, w('in-or-on-water')),
  b(G2, 'moon-ball', 1),
  b(HGSS, 'moon-ball', 4, w('nidoran-f-nidoran-m-clefairy-jigglypuff-skitty-family')),
  b(G7ON, 'moon-ball', 4, w('nidorina-nidorino-clefairy-jigglypuff-skitty-munna')),
  b(G2, 'love-ball', 8, w('same-species', 'same-gender')), b([...HGSS, ...G7, ...SWSH, ...SV], 'love-ball', 8, w('same-species', 'opposite-gender')),
  b(G2, 'fast-ball', 4, w('magnemite-grimer-tangela')), b([...HGSS, ...G7, ...SWSH, ...SV], 'fast-ball', 4, w('base-speed-100-or-more')),
  ...([[HGSS, [[0, 204.7, -20], [204.8, 307.1, 20], [307.2, 409.5, 30], [409.6, null, 40]]],
    [G7ON, [[0, 99.9, -20], [100, 199.9, 0], [200, 299.9, 20], [300, null, 30]]]] as [string[], [number, number | null, number][]][]).flatMap(([groups, rows]) =>
    rows.map(([from, to, add]) => b(groups, 'heavy-ball', add, { id: 'catch-rate-add', when: ['weight-kg'], range: [from, to] }))),
  b(G2, 'heavy-ball', -20, { id: 'catch-rate-add', when: ['weight-kg'], range: [0, 102.3] }), b(G2, 'heavy-ball', 0, { id: 'catch-rate-add', when: ['weight-kg'], range: [102.4, 204.7] }),
  b(G2, 'heavy-ball', 20, { id: 'catch-rate-add', when: ['weight-kg'], range: [204.8, 307.1] }), b(G2, 'heavy-ball', 30, { id: 'catch-rate-add', when: ['weight-kg'], range: [307.2, 409.5] }),
  b(G2, 'heavy-ball', 40, { id: 'catch-rate-add', when: ['weight-kg'], range: [409.6, null] }), b(['crystal'], 'heavy-ball', 40, { id: 'catch-rate-add', when: ['tauros-kadabra-sunflora'] }),
  b(APRICORN, 'sport-ball', 1.5), b([...G8, ...SV], 'sport-ball', 1),
  b([...G3, ...G4, ...G5, ...G6], 'net-ball', 3, w('bug-or-water-type')), b(G7ON, 'net-ball', 3.5, w('bug-or-water-type')),
  b([...G3, ...G4, ...G5, ...G6], 'repeat-ball', 3, w('already-caught')), b(G7ON, 'repeat-ball', 3.5, w('already-caught')),
  b(G34, 'nest-ball', undefined, { id: 'level-formula', values: [40, 10, 1] }), b(G5, 'nest-ball', undefined, { id: 'floored-level-formula', values: [41, 10, 1] }),
  b(G6ON, 'nest-ball', undefined, { id: 'floored-level-formula', values: [41, 10, 1], range: [1, 29] }),
  b(G34, 'timer-ball', [1, 10], { id: 'per-turn', range: [1, 4] }), b(G5ON, 'timer-ball', q(1229), { id: 'per-turn', range: [1, 4] }),
  b([...RS, ...EMERALD, 'omega-ruby-alpha-sapphire'], 'dive-ball', 3.5, w('underwater')), b([...G4, ...G5, ...G6, ...G7, ...G8], 'dive-ball', 3.5, w('surfing-or-fishing')), b(SV, 'dive-ball', 3.5, w('in-or-on-water')),
  b([...G4, ...G5, ...G6], 'dusk-ball', 3.5, w('cave-or-night')), b(G7ON, 'dusk-ball', 3, w('cave-or-night')),
  b(SWSH, 'dusk-ball', 3, w('isle-of-armor-or-darkest-day')),
  b(G4, 'quick-ball', 4, w('first-turn')), b(G5ON, 'quick-ball', 5, w('first-turn')),
  b(G5, 'dream-ball', undefined, { id: 'always-catches', when: ['entree-forest'] }), b([...G8, ...SV], 'dream-ball', 4, w('asleep')),
  b(G4, 'park-ball', undefined, { id: 'always-catches', when: ['pal-park'] }),
  b(G7ON, 'beast-ball', 5, w('ultra-beast')), b(G7ON, 'beast-ball', q(410), w('not-ultra-beast')),
  ...([['poke-ball', 0.75, 0.75], ['great-ball', 1.5, 1.5], ['ultra-ball', 2.25, 2.25], ['heavy-ball', 1, 1.25], ['leaden-ball', 1.75, 2], ['gigaton-ball', 2.5, 2.75],
    ['feather-ball', 1, 1.25], ['wing-ball', 1.25, 2], ['jet-ball', 2, 2.75]] as const).flatMap(([ball, base, boosted]) => [b(LA, `la${ball}`, base), b(LA, `la${ball}`, boosted, w('boosted'))]),
  b([...LGPE, ...ZA, ...GAMECUBE, ...CHAMPIONS], 'poke-ball', NS),
];

const experience: BattleFactor[] = [
  f([...G12, ...G34, ...G6], 'flat-divisor', 7), f([...G5, ...G7ON], 'scaled-divisor', 5), f(G7ON, 'level-ratio-exponent', 2.5), f(G5, 'level-ratio-exponent', 2.5),
  f([...G12, ...G34, ...G5, ...G6], 'trainer-battle', 1.5), f([...G2, ...G34, ...G5ON], 'lucky-egg', 1.5),
  f([...G12, ...G34, ...G5ON, ...LGPE], 'traded', 1.5), f(G4, 'traded-other-language', 1.7), f(G5ON, 'traded-other-language', q(6963)),
  f(G6ON, 'past-evolution-level', q(4915)),
  f(G6, 'affection', 1.2, { when: ['affection-hearts'], range: [2, null] }), f(G7, 'affection', q(4915), { when: ['affection-hearts'], range: [2, null] }),
  f(LGPE, 'friendship', q(4915), { range: [100, null] }), f([...G8, ...SV], 'friendship', q(4915), { range: [220, null] }),
  ...[0.5, 0.66, 0.8, 1.2, 1.5, 2].map((value, i) => f(value < 1 ? G5 : [...G5, ...G6], 'exp-point-power', value, w(`step-${i + 1}`))),
  f(['ultra-sun-ultra-moon'], 'roto-exp-points', 1.5), f([...SWSH, 'the-teal-mask'], 'exp-charm', 1.5),
  f(G1, 'share-divisor', undefined, w('per-unfainted-participant')), f(G1, 'share-divisor-multiplier', 2, w('exp-all')), f(G1, 'exp-all-party-divisor', undefined, w('times-party-size')),
  f([...G2, ...G34, ...G5], 'share-divisor-multiplier', 2, w('exp-share-held')), f(G6ON, 'share-divisor', 1, w('participant')), f(G6ON, 'share-divisor', 2, w('not-participant', 'exp-share-on')),
  f(LGPE, 'catch-new-species', 1.1),
  f(LGPE, 'catch-throw', 1.1, w('nice')), f(LGPE, 'catch-throw', 1.5, w('great')), f(LGPE, 'catch-throw', 2, w('excellent')), f(LGPE, 'catch-first-throw', 1.5),
  f(LGPE, 'catch-synchronized', 2), f(LGPE, 'catch-technique', 1.1, w('motion-controller')),
  ...([[1, 10, 1.1], [11, 20, 1.5], [21, 30, 2], [31, 40, 2.5], [41, null, 3]] as const).map(([from, to, value]) => f(LGPE, 'catch-combo', value, { range: [from, to] })),
  f(LGPE, 'catch-size', 1.5, w('s-or-l')), f(LGPE, 'catch-size', 4, w('xs-or-xl')),
  f([...LA, ...ZA, ...LGPE, ...CHAMPIONS, ...GAMECUBE], 'formula', NS),
];

/** `[action, low, middle, high]`; a `null` cell is one the page leaves empty. Actions with the same id and groups are alternative outcomes. */
type Gain = [string, number, number, number | null];
const gains = (versionGroups: string[], middle: number, high: number, rows: Gain[]): FriendshipRule[] =>
  rows.map(([action, ...changes]) => ({ versionGroups, action, bands: [0, middle, high], changes: changes.map(c => c ?? NS) }));
const flat = (action: string, value: number): Gain => [action, value, value, value];
const faint: Gain[] = [['faint', -1, -1, -1], ['faint-higher-level', -5, -5, -10]];
const herbs: Gain[] = [['energy-powder', -5, -5, -10], ['heal-powder', -5, -5, -10], ['energy-root', -10, -10, -15], ['revival-herb', -15, -15, -20]];
const leaders = (a: number, c: number, d: number): Gain => ['major-battle', a, c, d];
const cafe: Gain[] = [flat('friendly-combo', 20), flat('friendly-lunch', 10), flat('friendly-drink', 5)];
const berry: Gain = ['friendship-berry', 10, 5, 2];
const usualVitamin: Gain = ['vitamin', 5, 3, 2];
const wing: Gain = ['wing', 3, 2, 1];
const tmAndItem: Gain[] = [['learn-tm', 1, 1, 0], ['battle-item', 1, 1, 0]];
const massage = (...values: number[]) => values.map(v => flat('massage', v));

const friendship: FriendshipRule[] = [
  ...gains(['yellow'], 100, 200, [['level-up', 5, 3, 2], ['medicine', 5, 3, 2], ['gym-leader', 3, 2, 1], ['walk-255-steps-half-chance', 2, 1, 1], ...tmAndItem,
    ['faint', -1, -1, -1], ['faint-higher-level', -5, -5, -10], ['deposit', -3, -3, -5], ['trade-away', -10, -10, -20]]),
  ...gains(G2, 100, 200, [['haircut', 10, 10, 4], ['haircut', 5, 5, 2], ['haircut', 3, 3, 1], flat('haircut', 1), ['level-up', 5, 3, 2], usualVitamin, leaders(3, 2, 1),
    ['daisy-grooming', 3, 3, 1], flat('walk-512-steps', 1), ...tmAndItem, ['stadium-2-mini-game', 1, 1, 0], ...faint, ...herbs]),
  ...gains(['crystal'], 100, 200, [['level-up-at-met-location', 10, 6, 4]]),
  ...gains(G3, 100, 200, [['level-up', 5, 3, 2], usualVitamin, leaders(3, 2, 1), flat('walk-128-steps-half-chance', 1), ...tmAndItem, ...faint, ...herbs]),
  ...gains(EMERALD, 100, 200, [berry]), ...gains(FRLG, 100, 200, [flat('daisy-grooming', 3)]),
  ...gains(GAMECUBE, 100, 200, [flat('purification', 70)]),
  ...gains(G4, 100, 200, [berry, ['level-up', 5, 3, 2], usualVitamin, leaders(3, 2, 1), flat('walk-128-steps-half-chance', 1), ...tmAndItem, ...faint,
    ['survive-poison', -5, -5, -10], ...herbs]),
  ...gains(['diamond-pearl', 'platinum'], 100, 200, [...[30, 10, 5].map(v => flat('ribbon-massage', v)), flat('veilstone-massage', 3), ['super-contest', 3, 2, 1]]),
  ...gains(HGSS, 100, 200, [...[10, 5, 1].map(v => flat('haircut', v)), flat('daisy-grooming', 10), flat('pokewalker-stroll', 1)]),
  ...gains(G5, 100, 200, [berry, ['level-up', 5, 4, 3], leaders(5, 4, 3), usualVitamin, wing, ['walk-255-steps-half-chance', 2, 2, 1], ...tmAndItem, ...faint, ...herbs, ...massage(30, 10, 5)]),
  ...gains(['black-2-white-2'], 100, 200, [...[60, 50, 40, 30, 20, 10].map(v => flat('beauty-salon', v)), ...cafe]),
  ...gains(G6, 100, 200, [flat('soothing-bag', 20), berry, ['level-up', 5, 4, 3], leaders(5, 4, 3), usualVitamin, wing, ['walk-128-steps-sometimes', 2, 2, 1],
    ['battle-item', 1, 1, 0], ...faint, ...herbs, ...massage(30, 10, 5)]),
  ...gains(['x-y'], 100, 200, [flat('juice-shoppe-soda-or-soup', 4)]), ...gains(['omega-ruby-alpha-sapphire'], 100, 200, [flat('secret-pal-massage', 30)]),
  ...gains(G7, 100, 200, [...massage(40, 20, 10), ...cafe, berry, flat('isle-avue-hot-spring', 5), ['level-up', 5, 4, 3], leaders(5, 4, 3), usualVitamin, wing,
    ['walk-128-steps-sometimes', 2, 2, 1], ['battle-item', 1, 1, 0], ...faint, ...herbs]),
  ...gains(LGPE, 100, 200, [['level-up', 2, 1, 1], ...faint, leaders(4, 3, 2), flat('cerulean-fountain-500', 20), flat('cerulean-fountain-50', 2),
    ['walk-255-steps-half-chance', 2, 2, 1], usualVitamin, ['battle-item', 1, 1, 0]]),
  ...gains(SWSH, 100, 160, [['friendship-berry', 10, 5, 1], ['major-battle', 5, 3, 0], ['vitamin', 4, 2, 0], ['sweet-heart', 3, 3, 0], ['level-up', 3, 2, 0],
    ['feather', 2, 1, 0], ['battle-item', 1, 1, 0], ['walk-128-steps-half-chance', 1, 1, 0], ['walk-255-steps-with-walking-pokemon', 1, 1, 0], ...faint, ...herbs]),
  ...gains(BDSP, 100, 200, [['level-up', 3, 2, 1], ...faint, ['major-battle', 5, 3, 0], flat('walk-128-steps-half-chance', 1), flat('veilstone-massage', 3),
    flat('poffin', 1), ['friendship-berry', 10, 5, 1], ['vitamin', 4, 2, 0], ['battle-item', 1, 1, 0], ...herbs]),
  ...gains(SV, 100, 160, [['level-up', 3, 2, 0], ['friendship-berry', 10, 5, 1], ...faint, ['walk-128-steps-half-chance', 1, 1, 0], ['vitamin', 4, 2, 0],
    ['battle-item', 1, 1, 0], ['feather', 2, 1, 0], ...['energy-powder', 'heal-powder', 'energy-root', 'revival-herb'].map((id): Gain => [id, -5, -5, -10])]),
  ...gains(ZA, 100, 160, [flat('cafe-drink', 30), flat('bench-rest', 10), ['level-up', 5, 3, null], ['friendship-berry', 10, 5, 1], ...faint, ['vitamin', 4, 2, 0],
    ['feather', 2, 1, 0], ['exp-candy-xs-or-s', 1, 1, 0], ['exp-candy-m', 2, 1, 0], ['exp-candy-l', 3, 2, 0], ['exp-candy-xl', 4, 2, 0]]),
  { versionGroups: LA, action: 'experience-gain', changes: [1] },
  ...['level-up', 'faint', 'energy-powder', 'energy-root', 'revival-herb'].map(action => ({ versionGroups: LA, action, changes: NS })),
  { versionGroups: CHAMPIONS, action: 'level-up', changes: NS },
  { versionGroups: [...G3, ...G4, ...G5, ...G6, ...G7, ...G8, ...SV], action: 'luxury-ball-bonus', changes: [1] },
  { versionGroups: [...G3, ...G4, ...G5, ...G6, ...G7, ...G8, ...SV], action: 'met-location-bonus', changes: [1] },
  { versionGroups: [...G3, ...G4, ...G5, ...G6, ...G7, ...G8, ...SV], action: 'soothe-bell-bonus-percent', changes: [50] },
];

const c = (id: string, value: number): CooldownRule => ({ versionGroups: ZA, id, value, evidence: 'community' });
const cooldown: CooldownRule[] = [c('speed-threshold', 25), c('speed-step', 100), c('seconds-less-per-step', 3), c('minimum-seconds', 3), c('maximum-seconds', 60)];

const plusMove: BattleFactor[] = [
  f(ZA, 'damage', 1.2), f(ZA, 'super-effective-damage', 1.3), f(ZA, 'through-protection', 0.25), f(ZA, 'non-plus-damage-reduction', 0.7, w('rogue-mega-target')),
];

const activeAbilities: ActiveAbility[] = [
  ...['flower-gift', 'slow-start'].map(ability => ({ versionGroups: LA, ability })),
  ...['stance-change', 'disguise', 'hunger-switch'].map(ability => ({ versionGroups: ZA, ability })),
];

const frameRate = [f(ZA, 'frames-per-second', 30, w('switch')), f(ZA, 'frames-per-second', 60, w('switch-2'))];
const hyperMode = [f(['colosseum'], 'shadow-rush-critical-chance', 0.90625, w('hyper-mode'))];

const affection: AffectionRule[] = ([[G6, 1.2], [G7, q(4915)]] as const).map(([versionGroups, multiplier]) => ({
  versionGroups: [...versionGroups],
  levels: [0, 1, 50, 100, 150, 255].map((minPoints, level) => ({ level, minPoints })),
  benefits: [
    { effect: 'experience', minPoints: 50, multiplier },
    ...([[100, 10], [150, 15], [200, 20], [255, 25]] as const).map(([minPoints, chance]) => ({ effect: 'endure', minPoints, chance })),
    { effect: 'cure-status', minPoints: 150, chance: 20 },
    { effect: 'evade', minPoints: 200, accuracyReduction: 10 },
    { effect: 'critical-hit', minPoints: 255, chanceMultiplier: 2 },
  ],
  disabledIn: ['mega-evolved', 'link-battle', 'battle-facility'],
}));

/** `battle-rules.json`. Every version group a row names must exist. */
export function buildBattleRules(versionGroups: Readonly<Record<string, unknown>>): BattleRulesFile {
  const file = BattleRulesSchema.parse({ affection, damage, multipliers, stages, criticalHits, catch: catchRules, balls, experience, friendship, cooldown, plusMove, activeAbilities, frameRate, hyperMode });
  const named = new Set(Object.values(file).flatMap(rows => rows.flatMap(row => row.versionGroups)));
  const unknown = [...named].filter(vg => !versionGroups[vg]);
  if (unknown.length > 0) throw new Error(`battle rules: unknown version group ${unknown.join(', ')}`);
  return file;
}
