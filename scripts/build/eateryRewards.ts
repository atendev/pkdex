/**
 * The rewards of the Battle Café, Battle Buffet and Mauville Food Court (decision ticket 039). The reward, dish and tier tables are
 * extracted from Bulbapedia; the rules are read by hand from the same pages (revisions 4664546, 4680296, 4671769). The buffet's dish
 * names and game lines ship only where Serebii has the same words, and no trainer is read: they are Trainer records.
 */
import { toId } from '../ids/toId.ts';
import { comparable } from './lib/secondSource.ts';
import type { BuffetExtract, CafeRewardRow, FoodCourtRewardRow } from '../history/bulbapediaEateryRewards.ts';
import type { EateryChecks } from '../history/eateryChecksSource.ts';
import type { Finding } from '../pipeline/report.ts';
import type { EateryFiles } from '../schema/eateries.ts';

const CAFE_TOWNS = ['motostoke', 'hammerlocke', 'wyndon'];
const COVERS = ['gold', 'silver', 'bronze'];
const ALOLA = ['sun-moon', 'ultra-sun-ultra-moon'];
const GAMES: Readonly<Record<string, string>> = { OR: 'omega-ruby', AS: 'alpha-sapphire' };

type Meal = EateryFiles['mauville-food-court']['meals'][number];
const MEALS: Omit<Meal, 'rewards'>[] = [
  { id: 'village-sub-combo', name: 'Village Sub Combo', price: 1000, turns: 5, trainers: 5, battleType: 'single' },
  { id: 'magnemite-croquette', name: 'Magnemite Croquette', price: 5000, turns: 6, trainers: 6, battleType: 'double', condition: { badge: 'rain' } },
  { id: 'mauville-ramen-bowl', name: 'Mauville Ramen Bowl', price: 10000, turns: 8, trainers: 8, battleType: 'triple', condition: { story: 'delta-episode' } },
];

const EXPECTED = { cafeRewards: 23, rewardsPerTown: 21, dishes: 9, covers: 3, servingLines: 5, rewardTiers: 4, meals: 3 };

type Ids = Pick<ReadonlySet<string>, 'has'>;

export interface EateryRewardInput {
  items: Ids;
  /** Every location ID, pkdex's own included. */
  locations: Ids;
  cafeRewards: readonly CafeRewardRow[];
  buffet: BuffetExtract;
  foodCourt: readonly FoodCourtRewardRow[];
  checks: EateryChecks;
  excused(key: string): boolean;
}

const unsourced = (note: string) => ({ missing: 'no-source' as const, note });
const ODDS = unsourced('random, odds unknown');

export type EateryRewardFiles = Pick<EateryFiles, 'battle-cafe' | 'battle-buffet' | 'mauville-food-court'>;

export function buildEateryRewards(input: EateryRewardInput): { files: EateryRewardFiles; findings: Finding[] } {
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
  const conflict = (key: string, ours: unknown, theirs: unknown) => {
    if (!input.excused(key)) throw new Error(`eateries: ${key} is ${JSON.stringify(ours)}, and Serebii gives ${JSON.stringify(theirs)}; record it in exceptions/history-conflicts.json`);
  };

  const rewards = input.cafeRewards.map(r => ({ item: item(r.item), ...(r.towns ? { locations: r.towns.map(location) } : {}) }));
  count('cafeRewards', rewards.length);
  const omitted: string[] = [];
  for (const town of CAFE_TOWNS) {
    const ours = new Set(rewards.filter(r => !r.locations || r.locations.includes(town)).map(r => r.item));
    count('rewardsPerTown', ours.size);
    const page = input.checks.cafeRewards.find(c => c.location === town);
    if (!page) throw new Error(`eateries: Serebii has no café in ${town}`);
    const theirs = new Set(page.items.map(toId));
    for (const id of theirs) {
      if (!ours.has(id)) conflict(`eatery:battle-cafe:rewards.${town}.${id.replace(/-/g, '')}:sword-shield`, 'not a reward', 'a reward');
    }
    omitted.push(`${town} ${[...ours].filter(id => !theirs.has(id)).length}`);
  }
  report('eatery-cafe-rewards', `battle-cafe: rewards Serebii's town pages do not list: ${omitted.join(', ')}`);

  const left: string[] = [];
  /** The line where Serebii has the same words. */
  const confirmed = (line: string): string | undefined => {
    if (` ${input.checks.buffet} `.includes(` ${comparable(line)} `)) return line;
    left.push(line);
    return undefined;
  };
  const shipped = <K extends string>(key: K, line: string) => {
    const text = confirmed(line);
    return (text ? { [key]: text } : {}) as Partial<Record<K, string>>;
  };

  const covers = COVERS.map(id => {
    const [first, ...others] = input.buffet.dishes.filter(d => d.cover === id);
    if (!first) throw new Error(`eateries: no dish has a ${id} cover`);
    if (others.some(d => d.multiplier !== first.multiplier || d.servings !== first.servings || d.everyTurns !== first.everyTurns)) throw new Error(`eateries: the ${id} dishes differ`);
    return { id, multiplier: first.multiplier, depletion: { servings: first.servings, everyTurns: first.everyTurns } };
  });
  count('covers', new Set(input.buffet.dishes.map(d => d.cover)).size);
  const dishes = input.buffet.dishes.map(d => ({
    id: toId(d.name),
    name: confirmed(d.name) ?? unsourced(`Bulbapedia writes "${d.name}", and no second source confirms the name.`),
    cover: d.cover,
  }));
  count('dishes', dishes.length);
  const servings = input.buffet.servings.map(s => ({ count: s.count, ...shipped('text', s.text) })).sort((a, b) => a.count - b.count);
  count('servingLines', servings.length);
  const tiers = input.buffet.rewards.map(r => ({ minScore: r.minScore, item: item(r.item), ...shipped('text', r.text), ...shipped('queenText', r.queenText) }));
  count('rewardTiers', tiers.length);
  if (left.length > 0) report('second-source-text', `battle-buffet: names and lines left out, no second source: ${left.join(' | ')}`);

  const meals: Meal[] = MEALS.map(meal => {
    const rows = input.foodCourt.filter(r => toId(r.meal) === meal.id);
    if (rows.some(r => r.turns !== meal.turns)) throw new Error(`eateries: ${meal.id} has another turn count on Bulbapedia`);
    const theirs = input.checks.foodCourt.find(m => toId(m.name) === meal.id);
    if (theirs && theirs.price !== meal.price) conflict(`eatery:${meal.id}:price:omega-ruby-alpha-sapphire`, meal.price, theirs.price);
    if (theirs && theirs.turns !== meal.turns) conflict(`eatery:${meal.id}:turns:omega-ruby-alpha-sapphire`, meal.turns, theirs.turns);
    const prizes = (allTrainersBeaten: boolean): Meal['rewards']['exactTurns'] => {
      const found = rows.filter(r => r.allTrainersBeaten === allTrainersBeaten);
      const random = found.filter(r => r.random);
      return [
        ...found.filter(r => !r.random).map(r => ({ item: item(r.item), count: r.count, ...(r.games.length < 2 ? { games: r.games.map(g => GAMES[g]!) } : {}) })),
        ...(random.length > 0 ? [{ oneOf: random.map(r => item(r.item)), count: random[0]!.count, odds: ODDS }] : []),
      ];
    };
    return {
      ...meal,
      name: theirs ? meal.name : unsourced(`Bulbapedia writes "${meal.name}", and no second source confirms the name.`),
      rewards: { exactTurns: prizes(false), allTrainersBeaten: prizes(true) },
    };
  });
  count('meals', new Set(input.foodCourt.map(r => r.meal)).size);

  return {
    findings,
    files: {
      'battle-cafe': { versionGroups: ['sword-shield'], locations: CAFE_TOWNS.map(location), winsPerDay: 1, retryAfterLoss: true, rewards, odds: ODDS },
      'battle-buffet': {
        versionGroups: ALOLA,
        location: known('location', input.locations, 'hauoli-city-shopping-district'),
        fee: 1200,
        turns: 10,
        mealsPerDay: [{ versionGroups: ['sun-moon'], count: 1 }, { versionGroups: ['ultra-sun-ultra-moon'], count: null }],
        itemsPerDay: 1,
        covers,
        dishes,
        servings,
        line: {
          startingDishes: 4,
          startingServings: { min: 1, max: 5, odds: ODDS },
          newDishServings: 5,
          takenPlaceRefills: 'after-next-dish-taken',
          emptyDishRefills: 'at-once',
          depletionOrder: 'left-to-right',
          queueFixedAt: 'payment',
          hintWhenNextCoverIs: 'gold',
          dishOdds: ODDS,
          trainerPerDish: { pick: 'random', when: 'dish-appears', odds: ODDS },
        },
        rewards: tiers,
        queen: { condition: { champion: true, mealsEaten: 5 }, fee: 0, givesItem: false, winScore: 50, leavesWhenBeaten: true },
      },
      'mauville-food-court': {
        versionGroups: ['omega-ruby-alpha-sapphire'],
        location: known('location', input.locations, 'mauville-city'),
        timesPerDay: 1,
        healsAfterBattle: true,
        meals,
      },
    },
  };
}
