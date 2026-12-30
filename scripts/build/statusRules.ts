/**
 * The status rules (ticket 015), read by hand from Bulbapedia (ticket 013's research, revisions below) and, where the sources differ, from pret.
 * Numbers and join keys only. A rule names the version groups a source covers: a statement about a generation covers its main games, and a side game or DLC
 * group is named only where a page names it. `NS` is a value the games have and no source states.
 *
 * Bulbapedia revisions: Status condition 4680223, Burn 4693411, Freeze 4693415, Paralysis 4693408, Poison 4693422, Sleep 4694577, Confusion 4691247,
 * Infatuation 4684676, Catch rate 4694755.
 *
 * pret (commits in `PRET_PINS`) decides three values of Generations 1 and 2: full paralysis is `25 percent`, which is 63 of 256 (pokered `core.asm`,
 * pokecrystal `effect_commands.asm`); Generation 2 sleep rolls a counter of 2 to 7 (`BattleCommand_SleepTarget`); Generation 2 thaw is `10 percent`, 25 of 256
 * (`HandleDefrost`). Bulbapedia says 25%, a counter up to 8 and 10%.
 */
import { marker } from '../history/markers.ts';
import type { StatusConditionId, StatusRule } from '../schema/statusCondition.ts';

const NS = marker('no-source');

const G1 = ['red-green-japan', 'blue-japan', 'yellow', 'red-blue'];
const G2 = ['gold-silver', 'crystal'];
const RS = ['ruby-sapphire'];
const FRE = ['firered-leafgreen', 'emerald'];
const G3 = [...RS, ...FRE];
const G4 = ['diamond-pearl', 'platinum', 'heartgold-soulsilver'];
const G5 = ['black-white', 'black-2-white-2'];
const G6 = ['x-y', 'omega-ruby-alpha-sapphire'];
const G7 = ['sun-moon', 'ultra-sun-ultra-moon'];
const G8 = ['sword-shield', 'the-isle-of-armor', 'the-crown-tundra', 'brilliant-diamond-shining-pearl'];
const G9 = ['scarlet-violet', 'the-teal-mask', 'the-indigo-disk'];
const LA = ['legends-arceus'];
const ZA = ['legends-za', 'mega-dimension'];
const CHAMPIONS = ['champions'];

const rule = (versionGroups: string[], values: Omit<StatusRule, 'versionGroups'>): StatusRule => ({ versionGroups, ...values });
/** Every Legends: Arceus status ends after battle. */
const arceus = (values: Omit<StatusRule, 'versionGroups'>): StatusRule => rule(LA, { onSwitch: NS, afterBattle: 'ends', ...values });
const unstated = { onSwitch: NS, afterBattle: NS } as const;
const bonus = (multiply: number) => ({ captureBonus: { multiply } });

const fire = { types: ['fire'], moveType: 'fire' };
const ice = { types: ['ice'], moveType: 'ice' };
const steelPoison = { types: ['steel'], moveType: 'poison', exceptMoves: ['twineedle'] };
const triAttack = ['tri-attack'];
const outOfBattle = { damage: 1, steps: 4 };
const thawedByFire = (...moves: string[]) => ({ types: ['fire'], ...(moves.length > 0 ? { moves } : {}) });
const laTurns = { minTurns: NS, maxTurns: NS };

/** The capture bonus of poison, paralysis and burn, by generation. */
const WEAK = { g1: { captureBonus: { threshold: 12, shake: 5 } }, g2: { captureBonus: { add: 0 } } };
const STRONG = { g1: { captureBonus: { threshold: 25, shake: 10 } }, g2: { captureBonus: { add: 10 } } };

export const STATUS_RULES: Readonly<Record<StatusConditionId, { replaces?: 'freeze' | 'sleep'; rules: StatusRule[] }>> = {
  burn: {
    rules: [
      rule(G1, { residualDamage: [1, 16], attack: 0.5, immuneToMoves: [fire], ...unstated, ...WEAK.g1 }),
      rule(G2, { residualDamage: [1, 8], attack: 0.5, immuneToMoves: [{ ...fire, exceptMoves: triAttack }], ...unstated, ...WEAK.g2 }),
      rule([...G3, ...G4, ...G5], { residualDamage: [1, 8], physicalDamageDealt: 0.5, immuneTypes: ['fire'], ...unstated, ...bonus(1.5) }),
      rule(G6, { residualDamage: [1, 8], physicalDamageDealt: 0.5, immuneTypes: ['fire'], ...unstated, captureBonus: NS }),
      rule([...G7, ...G8, ...G9], { residualDamage: [1, 16], physicalDamageDealt: 0.5, immuneTypes: ['fire'], ...unstated, captureBonus: NS }),
      arceus({ residualDamage: [1, 12], physicalDamageDealt: 0.5, immuneTypes: NS, ...laTurns, ...bonus(2) }),
      rule(ZA, { residualDamage: NS, physicalDamageDealt: 0.5, immuneTypes: NS, ...unstated, ...bonus(1.2) }),
    ],
  },
  freeze: {
    rules: [
      rule(G1, { failChance: [1, 1], thawedBy: { types: ['fire'], moves: ['haze'], exceptMoves: ['fire-spin'] }, immuneToMoves: [ice], ...unstated, ...STRONG.g1 }),
      rule(G2, { failChance: [1, 1], thawChance: [25, 256], thawedBy: { types: ['fire'], exceptMoves: ['fire-spin', 'hidden-power'], triAttackChance: [1, 3] }, immuneToMoves: [{ ...ice, exceptMoves: triAttack }], blockedByWeather: ['harsh-sunlight'], ...unstated, ...STRONG.g2 }),
      rule(G3, { failChance: [1, 1], thawChance: [1, 5], thawedBy: { types: ['fire'], exceptMoves: ['hidden-power'] }, immuneTypes: ['ice'], blockedByWeather: ['harsh-sunlight'], ...unstated, ...bonus(2) }),
      rule(G4, { failChance: [1, 1], thawChance: [1, 5], thawedBy: thawedByFire(), immuneTypes: ['ice'], blockedByWeather: ['harsh-sunlight'], ...unstated, ...bonus(2) }),
      rule(G5, { failChance: [1, 1], thawChance: [1, 5], thawedBy: thawedByFire(), immuneTypes: ['ice'], blockedByWeather: ['harsh-sunlight'], ...unstated, ...bonus(2.5) }),
      rule([...G6, ...G7], { failChance: [1, 1], thawChance: [1, 5], thawedBy: thawedByFire('scald', 'steam-eruption'), immuneTypes: ['ice'], blockedByWeather: ['harsh-sunlight'], ...unstated, captureBonus: NS }),
      rule(G8, { failChance: [1, 1], thawChance: [1, 5], thawedBy: thawedByFire('scald', 'steam-eruption', 'scorching-sands'), immuneTypes: ['ice'], blockedByWeather: ['harsh-sunlight'], ...unstated, captureBonus: NS }),
      rule(G9, { failChance: [1, 1], thawChance: [1, 5], thawedBy: thawedByFire('scald', 'steam-eruption', 'scorching-sands', 'matcha-gotcha'), immuneTypes: ['ice'], blockedByWeather: ['harsh-sunlight'], ...unstated, captureBonus: NS }),
      rule(CHAMPIONS, { failChance: [1, 1], thawChance: [1, 4], thawsOnTurn: 3, thawedBy: NS, immuneTypes: NS, ...unstated, captureBonus: NS }),
      rule(ZA, { failChance: NS, thawChance: NS, thawedBy: NS, immuneTypes: NS, minTurns: NS, maxTurns: NS, ...unstated, ...bonus(1.5) }),
    ],
  },
  frostbite: {
    replaces: 'freeze',
    rules: [arceus({ residualDamage: [1, 12], specialDamageDealt: 0.5, immuneTypes: ['ice'], inflictedMoreIn: ['snow'], ...laTurns, ...bonus(2) })],
  },
  paralysis: {
    rules: [
      rule(G1, { speed: 0.25, failChance: [63, 256], immuneToMoves: [{ moveType: 'own' }], ...unstated, ...WEAK.g1 }),
      rule(G2, { speed: 0.25, failChance: [63, 256], ...unstated, ...WEAK.g2 }),
      rule([...G3, ...G4, ...G5], { speed: 0.25, failChance: [1, 4], ...unstated, ...bonus(1.5) }),
      rule(G6, { speed: 0.25, failChance: [1, 4], immuneTypes: ['electric'], ...unstated, captureBonus: NS }),
      rule([...G7, ...G8, ...G9], { speed: 0.5, failChance: [1, 4], immuneTypes: ['electric'], ...unstated, captureBonus: NS }),
      rule(CHAMPIONS, { speed: NS, failChance: [1, 8], immuneTypes: NS, ...unstated, captureBonus: NS }),
      arceus({ speed: NS, failChance: NS, immuneTypes: NS, ...laTurns, ...bonus(2) }),
      rule(ZA, { speed: NS, failChance: NS, immuneTypes: NS, ...unstated, ...bonus(1.2) }),
    ],
  },
  poison: {
    rules: [
      rule(G1, { residualDamage: [1, 16], immuneTypes: ['poison'], outOfBattle, ...unstated, ...WEAK.g1 }),
      rule(G2, { residualDamage: [1, 8], immuneTypes: ['poison'], immuneToMoves: [steelPoison], outOfBattle, ...unstated, ...WEAK.g2 }),
      rule(G3, { residualDamage: [1, 8], immuneTypes: ['poison', 'steel'], outOfBattle, ...unstated, ...bonus(1.5) }),
      rule(G4, { residualDamage: [1, 8], immuneTypes: ['poison', 'steel'], outOfBattle: { ...outOfBattle, stopsAtOneHp: true }, ...unstated, ...bonus(1.5) }),
      rule(G5, { residualDamage: [1, 8], immuneTypes: ['poison', 'steel'], ...unstated, ...bonus(1.5) }),
      rule([...G6, ...G7, ...G8, ...G9], { residualDamage: [1, 8], immuneTypes: ['poison', 'steel'], ...unstated, captureBonus: NS }),
      arceus({ residualDamage: [1, 6], immuneTypes: NS, ...laTurns, ...bonus(2) }),
      rule(ZA, { residualDamage: NS, immuneTypes: NS, outOfBattle: { damage: 1, seconds: 3 }, ...unstated, ...bonus(1.2) }),
    ],
  },
  'bad-poison': {
    rules: [
      rule(G1, { residualDamage: [1, 16], residualGrows: true, residualMaxSteps: 15, immuneTypes: ['poison'], outOfBattle, ...unstated, ...WEAK.g1 }),
      rule(G2, { residualDamage: [1, 16], residualGrows: true, immuneTypes: ['poison'], immuneToMoves: [steelPoison], outOfBattle, onSwitch: 'becomes-poison', afterBattle: 'becomes-poison', ...WEAK.g2 }),
      rule(RS, { residualDamage: [1, 16], residualGrows: true, immuneTypes: ['poison', 'steel'], outOfBattle, onSwitch: 'counter-resets', afterBattle: 'stays', ...bonus(1) }),
      rule(FRE, { residualDamage: [1, 16], residualGrows: true, immuneTypes: ['poison', 'steel'], outOfBattle, onSwitch: 'counter-resets', afterBattle: 'stays', ...bonus(1.5) }),
      rule(G4, { residualDamage: [1, 16], residualGrows: true, immuneTypes: ['poison', 'steel'], outOfBattle: { ...outOfBattle, stopsAtOneHp: true }, onSwitch: 'counter-resets', afterBattle: 'stays', ...bonus(1.5) }),
      rule(G5, { residualDamage: [1, 16], residualGrows: true, immuneTypes: ['poison', 'steel'], onSwitch: 'counter-resets', afterBattle: 'becomes-poison', ...bonus(1.5) }),
      rule([...G6, ...G7, ...G8, ...G9], { residualDamage: [1, 16], residualGrows: true, immuneTypes: ['poison', 'steel'], onSwitch: 'counter-resets', afterBattle: 'becomes-poison', captureBonus: NS }),
      arceus({ residualDamage: NS, residualGrows: NS, immuneTypes: NS, ...laTurns, ...bonus(2) }),
      rule(ZA, { residualDamage: NS, residualGrows: NS, immuneTypes: NS, outOfBattle: NS, onSwitch: 'stays', afterBattle: 'stays', ...bonus(1.2) }),
    ],
  },
  sleep: {
    rules: [
      rule(G1, { minTurns: 1, maxTurns: 7, ...unstated, ...STRONG.g1 }),
      rule(G2, { minTurns: 1, maxTurns: 6, ...unstated, ...STRONG.g2 }),
      rule([...G3, ...G4], { minTurns: 1, maxTurns: 4, ...unstated, ...bonus(2) }),
      rule(G5, { minTurns: 1, maxTurns: 3, onSwitch: 'counter-resets', afterBattle: NS, ...bonus(2.5) }),
      rule([...G6, ...G7, ...G8, ...G9], { minTurns: 1, maxTurns: 3, ...unstated, captureBonus: NS }),
      rule(CHAMPIONS, { minTurns: 1, maxTurns: 2, turnWeights: [1, 2], ...unstated, captureBonus: NS }),
    ],
  },
  drowsy: {
    replaces: 'sleep',
    rules: [
      arceus({ damageTaken: 1.33, mayFailToAct: true, failChance: NS, failsMoreIn: ['snow'], ...laTurns, ...bonus(2) }),
      rule(ZA, { cooldownMultiplier: 2, minTurns: NS, maxTurns: NS, ...unstated, ...bonus(1.5) }),
    ],
  },
  confusion: {
    rules: [
      rule([...G1, ...G2, ...G3, ...G4, ...G5, ...G6], { selfHit: { chance: [1, 2], power: 40 }, minTurns: 2, maxTurns: 5, ...unstated }),
      rule([...G7, ...G8, ...G9], { selfHit: { chance: [33, 100], power: 40 }, minTurns: 2, maxTurns: 5, ...unstated }),
      rule(ZA, { selfHit: NS, minTurns: NS, maxTurns: NS, ...unstated }),
    ],
  },
  infatuation: {
    rules: [rule([...G2, ...G3, ...G4, ...G5, ...G6, ...G7, ...G8, ...G9], { failChance: [1, 2], onSwitch: 'ends', afterBattle: NS })],
  },
  obscured: { rules: [arceus(laTurns)] },
  primed: { rules: [arceus({ damageDealt: 1.5, ...laTurns })] },
  fixated: { rules: [arceus({ damageDealt: 1.5, damageTaken: 1.33, ...laTurns })] },
  splinters: { rules: [arceus({ hitPower: 25, minTurns: 2, maxTurns: 4 })] },
};
