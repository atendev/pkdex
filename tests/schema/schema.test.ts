import { describe, expect, test } from 'bun:test';
import { ENTITY_SCHEMAS, EvolutionChainSchema, FormeSchema, SpeciesSchema, toJsonSchemas, type EntityName } from '../../scripts/schema/index.ts';
import { POFFINS, pokeblocks } from '../../scripts/build/contestFoods.ts';
import { petFoods } from '../../scripts/build/petFoods.ts';
import { marker } from '../../scripts/history/markers.ts';

const stats = { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 };
const ids = (showdown: string, pokeapi?: string) => ({ showdown, ...(pokeapi ? { pokeapi } : {}) });

const forme = (over: Record<string, unknown> = {}) => ({
  id: 'bulbasaur', name: 'Bulbasaur', sourceIds: ids('bulbasaur', 'bulbasaur'), introducedIn: 1,
  species: 'bulbasaur', formeName: '', kind: 'default', types: ['grass', 'poison'], baseStats: stats,
  abilities: { '0': 'overgrow', H: 'chlorophyll' }, height: 0.7, evYield: { spa: 1 }, baseExperience: 64, availability: 'standard', ...over,
});
const species = (over: Record<string, unknown> = {}) => ({
  id: 'bulbasaur', name: 'Bulbasaur', sourceIds: ids('bulbasaur', 'bulbasaur'), introducedIn: 1, num: 1,
  category: 'Seed Pokémon', catchRate: 45, baseFriendship: 50, growthRate: 'medium-slow', eggGroups: ['monster', 'grass'],
  hatchCycles: 20, genderRatio: { female: 1 }, color: 'green', shape: 'quadruped', formes: ['bulbasaur'], ...over,
});
const base = { sourceIds: ids('x'), introducedIn: 1 };

const samples: Record<EntityName, unknown> = {
  species: species(),
  forme: forme(),
  speciesFile: { species: species(), formes: [forme()] },
  move: { id: 'tackle', name: 'Tackle', ...base, num: 33, availability: 'standard', type: 'normal', category: 'physical', power: 40, accuracy: 100, pp: 35, priority: 0, target: 'normal', flags: ['contact'] },
  ability: { id: 'overgrow', name: 'Overgrow', ...base, num: 65, availability: 'standard', flags: [] },
  type: { id: 'fire', name: 'Fire', ...base, damageTaken: { water: 2, grass: 0.5 } },
  nature: { id: 'adamant', name: 'Adamant', ...base, increased: 'atk', decreased: 'spa' },
  item: { id: 'potion', name: 'Potion', ...base, category: 'healing', pocket: 'medicine' },
  eggGroup: { id: 'monster', name: 'Monster', sourceIds: ids('monster') },
  growthRate: { id: 'medium-slow', name: 'Medium Slow', sourceIds: ids('medium-slow') },
  learnset: { versionGroups: { 'red-blue': { 'level-up': [['tackle', 1, null]], machine: ['karate-chop'] } } },
  machines: { 'red-blue': { 'karate-chop': 'tm01' } },
  evolutionChain: { id: 'bulbasaur', species: ['bulbasaur', 'ivysaur'], evolutions: [{ from: { forme: 'bulbasaur' }, to: { forme: 'ivysaur' }, absentIn: [], methods: [{ event: 'level-up', conditions: [{ kind: 'level', min: 16 }], recordedIn: ['red-blue'], isDefault: true }] }] },
  location: { id: 'kanto-route-1', name: 'Kanto Route 1', sourceIds: ids('kanto-route-1'), areas: ['kanto-route-1-area'] },
  locationArea: { id: 'kanto-route-1-area', name: 'Kanto Route 1', sourceIds: ids('kanto-route-1-area'), location: 'kanto-route-1', encounters: [{ version: 'red', forme: 'pidgey', method: 'walk', conditions: [], minLevel: 2, maxLevel: 5, rate: 50 }] },
  game: { id: 'red', name: 'Red', sourceIds: ids('red'), versionGroup: 'red-blue', encounterCoverage: { status: 'present' }, heldItemCoverage: { status: 'present' }, trainerCoverage: { status: 'none' } },
  versionGroup: { id: 'red-blue', name: 'Red and Blue', sourceIds: ids('red-blue'), generation: 1, versions: ['red', 'blue'], pokedexes: ['kanto'], pokedexCoverage: 'present', mechanics: { abilities: 'absent', hiddenAbilities: 'absent', natures: 'absent', heldItems: 'absent', specialStat: 'combined', moveCategory: 'by-type', evolution: 'present', breeding: 'absent', effortYield: 'not-in-sources', accuracy: 'present', pp: 'present' }, presenceCoverage: { formes: 'sourced', moves: 'sourced', abilities: 'sourced', items: 'sourced' }, granularity: { 'move.power': 'version-group' } },
  generation: { id: 1, name: 'Generation I', versionGroups: ['red-blue'] },
  learnMethod: { id: 'level-up', name: 'Level up' },
  statusCondition: { id: 'frostbite', name: 'Frostbite', replaces: 'freeze', rules: [{ versionGroups: ['legends-arceus'], residualDamage: [1, 12], specialDamageDealt: 0.5, immuneTypes: ['ice'] }] },
  effortLevelRules: { id: 'legends-arceus', name: 'Legends: Arceus effort levels', versionGroups: ['legends-arceus'], initial: [{ minIv: 31, level: 3 }, { minIv: 26, level: 2 }, { minIv: 20, level: 1 }, { minIv: 0, level: 0 }], grit: [{ item: 'grit-dust', minLevel: 0, maxLevel: 2 }, { item: 'grit-gravel', minLevel: 3, maxLevel: 5 }, { item: 'grit-pebble', minLevel: 6, maxLevel: 8 }, { item: 'grit-rock', minLevel: 9, maxLevel: 9 }], multiplier: [0, 2, 3, 4, 7, 8, 9, 14, 15, 16, 25] },
  contests: {
    systems: { contest: { versionGroups: ['emerald'] }, superContest: { versionGroups: ['platinum'] }, contestSpectacular: { versionGroups: ['x-y'] }, superContestShow: { versionGroups: ['x-y'] } },
    types: { cool: { name: 'Cool', flavor: 'spicy', color: 'red' }, beauty: { name: 'Beauty', flavor: 'dry', color: 'blue' }, cute: { name: 'Cute', flavor: 'sweet', color: 'pink' }, smart: { name: 'Smart', flavor: 'bitter', color: 'green' }, tough: { name: 'Tough', flavor: 'sour', color: 'yellow' } },
    contestEffects: { 1: { appeal: 4, jam: 0, text: 'A highly appealing move.', effect: 'No other effects.' } }, superContestEffects: {}, contestSpectacularEffects: {}, superContestShowEffects: {},
  },
  farmHarvest: { id: 'medicinal-leek', name: 'Medicinal leek', versionGroup: 'legends-arceus', cost: 100, pokemonToCatch: 1, crops: [{ items: ['medicinal-leek'], min: 1, max: 2 }] },
  cooking: {
    sandwiches: { versionGroups: ['scarlet-violet'], recipes: [], ingredients: [], powers: [], rules: { flavorBonus: 100, flavorBonuses: [], flavorTieOrder: [], typeTieOrder: [], typeSlots: [], levels: [], herbaMystica: { sparklingPower: 2, singleType: 2 }, durationMinutes: 30, maxIngredients: 10 } },
    curries: { versionGroups: ['sword-shield'], curries: [], ingredients: [], experience: { ingredientRarityMultiplier: 6, max: 50 }, friendship: { berryRarityDivisor: 2 }, ratings: [], portions: { small: [], large: [] }, gifts: { items: [], friendshipChances: [] } },
    donuts: { versionGroups: ['mega-dimension'], powers: [], effects: [], kinds: [], special: [], stars: [], butters: [], powerRules: { budgetByTotalFlavor: [], budgetBySingleFlavor: [], levelChances: [], rainbowBonus: { perFlavor: 1, maxBudget: 9 } } },
    poffins: POFFINS,
    pokeblocks: pokeblocks(() => 'cheri-berry', [], {}),
    ...petFoods(() => 'red-apricorn', () => 'metapod'),
  },
  sideFeatures: {
    'pokemon-amie': {
      versionGroups: ['x-y'], decor: Array.from({ length: 206 }, (_, i) => ({ id: `decor-${i}`, name: 'Cushion', kind: 'cushions-1', category: 'grass' })), decorSets: [], decorRules: { maxPlaced: 30, maxFromMinigamesPerVisit: 1 },
      actions: [], trade: { affectionResetTo: 0, restoredForOriginalTrainer: true },
      minigames: ['berry-picker', 'head-it', 'tile-puzzle'].map(id => ({ id, difficulties: ['easy', 'normal', 'hard', 'unlimited'].map(difficulty => ({ difficulty, title: 'Amateur', fiveStarTitle: 'Master', ratings: Array.from({ length: 7 }, (_, stars) => ({ stars, rewards: ['basic-sweet'] })) })) })),
      minigameRules: { participants: 3, starsToUnlockNext: 3, partners: { pick: 'lowest-enjoyment', tie: 'party-order', tieExcept: ['tile-puzzle'] } }, makingFaces: { requestsToWin: 5, gesturesToStart: 3 },
      visitors: { groupSize: 3, talkSeconds: 30, maxUnclaimedGifts: 6, placedPuffs: [], sameEvolutionLine: { gift: 'any', ignoresPlacedPuff: true }, sharedType: { gift: 'decor-of-type', tieBreak: 'first-type-of-first-listed' }, conversations: [], specialRuleConversation: 'd', specialGifts: [] },
      cues: { needIconBelow: 50, happyNoteFrom: 200, danceAtAffection: [], sparklesAtEnjoyment: 255, stopsAtFullness: 0, refusesPuffAtFullness: 255, biteSpeed: [] },
    },
    'poke-pelago': { versionGroups: ['sun-moon'], crateSpeed: 2, completionReward: { rainbowBeans: 10 }, islands: ['abeens', 'aplenny', 'aphun', 'evelup', 'avue'].map(name => ({ id: `isle-${name}`, name: `Isle ${name}`, phases: [{ phase: 1 }, { phase: 2 }, { phase: 3 }] })), unusedVisitors: [] },
    'pokemon-refresh': { versionGroups: ['sun-moon'], actions: [{ action: 'care', affection: 4, fullness: 0, enjoyment: -51 }], careTools: ['comb'] },
    petting: { versionGroups: ['x-y'], effects: [], formes: [], highFives: [], highFiveRules: { minAffection: 5, holdSeconds: 5 }, spotAtZeroAffection: 'normal' },
    'affection-messages': { versionGroups: ['x-y'], messages: [], animations: [], battleStartChance: 20 },
  },
  eateries: {
    'paldea-meals': { versionGroups: ['scarlet-violet'], eateries: [] },
    'lumiose-cafes': { versionGroups: ['legends-za'], effect: { healsParty: true, raisesFriendshipOf: 'lead', friendship: marker('no-source') }, cafes: [] },
    'lumiose-restaurants': { versionGroups: ['x-y'], restaurants: [], xyRules: { rewardLostPerFaint: 1, rewardLostPerTurnOff: 1, discountPercent: 10, tip: 10000, healsBetweenCourses: true }, legendsZaRules: { healsBetweenCourses: false } },
    'juice-shoppe': { versionGroups: ['x-y'], juices: [], berries: [], strengths: { twoColors: [], sameBerry: [], differentBerries: [] }, rules: { friendshipFromEffortJuice: 4, premadePerDay: 1, mixesPerDay: 1, choices: [], sodaEvolves: false, sodaTeachesMoves: false } },
    'alola-food': { versionGroups: ['sun-moon'], malasadas: [], maxFullnessLevel: 3, drinks: [], drinkPrice: 198, cafes: [], dailyBonus: { versionGroups: marker('no-source'), days: [] }, beanRewards: { versionGroups: ['sun-moon'], rewards: [] } },
    'battle-cafe': { versionGroups: ['sword-shield'], locations: ['motostoke', 'hammerlocke', 'wyndon'], winsPerDay: 1, retryAfterLoss: true, rewards: [], odds: { missing: 'no-source', note: 'random, odds unknown' } },
    'battle-buffet': {
      versionGroups: ['sun-moon'], location: 'hauoli-city-shopping-district', fee: 1200, turns: 10, mealsPerDay: [{ versionGroups: ['ultra-sun-ultra-moon'], count: null }], itemsPerDay: 1, covers: [], dishes: [], servings: [],
      line: {
        startingDishes: 4, startingServings: { min: 1, max: 5, odds: { missing: 'no-source', note: 'random, odds unknown' } }, newDishServings: 5, takenPlaceRefills: 'after-next-dish-taken', emptyDishRefills: 'at-once',
        depletionOrder: 'left-to-right', queueFixedAt: 'payment', hintWhenNextCoverIs: 'gold', dishOdds: { missing: 'no-source', note: 'random, odds unknown' },
        trainerPerDish: { pick: 'random', when: 'dish-appears', odds: { missing: 'no-source', note: 'random, odds unknown' } },
      },
      rewards: [], queen: { condition: { champion: true, mealsEaten: 5 }, fee: 0, givesItem: false, winScore: 50, leavesWhenBeaten: true },
    },
    'mauville-food-court': { versionGroups: ['omega-ruby-alpha-sapphire'], location: 'mauville-city', timesPerDay: 1, healsAfterBattle: true, meals: [] },
  },
  statRules: { rules: [], items: [{ versionGroups: ['emerald'], item: 'pomeg-berry', stats: ['hp'], amount: -10, atCap: marker('no-source') }], modifiers: [], candyCosts: [] },
  battleRules: {
    affection: [], damage: [], multipliers: [], stages: [], criticalHits: [], catch: [], balls: [], experience: [], friendship: [], cooldown: [],
    plusMove: [{ versionGroups: ['legends-za'], id: 'damage', value: 1.2 }], activeAbilities: [], frameRate: [], hyperMode: [],
  },
  presenceRoster: { formes: { present: ['bulbasaur', 'ivysaur'], unknown: ['mew'] }, moves: { present: ['tackle'], unobtainable: ['tackle'] } },
  pokedex: { id: 'kanto', name: 'Kanto', ...base, versionGroups: ['red-blue'], isMainSeries: true, entries: [{ species: 'bulbasaur', number: 1 }] },
  sprites: { species: 'bulbasaur', formes: { bulbasaur: { stem: '1', sets: { main: ['front', 'back'] } } }, appearances: [] },
};

const names = Object.keys(ENTITY_SCHEMAS) as EntityName[];

describe('entity schemas', () => {
  test.each(names)('%s accepts a valid record and keeps its value', name => {
    const r = ENTITY_SCHEMAS[name].safeParse(samples[name]);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data as unknown).toEqual(samples[name]);
  });

  test.each(names)('%s rejects an unknown key', name => {
    if (name === 'machines') return;
    const r = ENTITY_SCHEMAS[name].safeParse({ ...(samples[name] as object), bogus: 1 });
    expect(r.success).toBe(false);
  });

  test('a sample exists for every entity', () => {
    expect(Object.keys(samples).sort()).toEqual([...names].sort());
  });

  test('rejects malformed IDs', () => {
    for (const bad of ['Bulbasaur', 'mr. mime', '-x', '25', 'a--b', '']) {
      expect(SpeciesSchema.safeParse(species({ id: bad })).success).toBe(false);
    }
  });

  test.each(['height', 'evYield', 'baseExperience'])('a forme needs %s, as a value or a marker', field => {
    const { [field]: _, ...without } = forme() as Record<string, unknown>;
    expect(FormeSchema.safeParse(without).success).toBe(false);
    expect(FormeSchema.safeParse(forme({ [field]: marker('no-source') })).success).toBe(true);
  });

  test('rejects a reference field that is not an ID', () => {
    expect(FormeSchema.safeParse(forme({ types: ['Grass'] })).success).toBe(false);
    expect(FormeSchema.safeParse(forme({ species: 'mr-mime ' })).success).toBe(false);
  });
});

describe('key order', () => {
  test('parsed output follows schema key order, not input order', () => {
    const shuffled = Object.fromEntries(Object.entries(samples.forme as object).reverse());
    const out = FormeSchema.parse(shuffled);
    const order = Object.keys(FormeSchema.parse(samples.forme));
    expect(Object.keys(out)).toEqual(order);
    expect(order.slice(0, 4)).toEqual(['id', 'name', 'sourceIds', 'introducedIn']);
  });

  test('nested objects are reordered too', () => {
    const out = FormeSchema.parse(forme({ baseStats: { spe: 1, spd: 2, spa: 3, def: 4, atk: 5, hp: 6 } }));
    expect(Object.keys(out.baseStats)).toEqual(['hp', 'atk', 'def', 'spa', 'spd', 'spe']);
  });
});

describe('default appearance rules', () => {
  const app = (id: string) => ({ id, name: id, sourceIds: { showdown: id } });
  test('appearances and defaultAppearance travel together', () => {
    expect(FormeSchema.safeParse(forme({ appearances: [app('a'), app('b')] })).success).toBe(false);
    expect(FormeSchema.safeParse(forme({ defaultAppearance: 'a' })).success).toBe(false);
    expect(FormeSchema.safeParse(forme({ appearances: [app('a'), app('b')], defaultAppearance: 'a' })).success).toBe(true);
  });
  test('the default comes first and there are at least two', () => {
    expect(FormeSchema.safeParse(forme({ appearances: [app('b'), app('a')], defaultAppearance: 'a' })).success).toBe(false);
    expect(FormeSchema.safeParse(forme({ appearances: [app('a')], defaultAppearance: 'a' })).success).toBe(false);
  });
});

describe('spin bounds', () => {
  const chain = (cond: Record<string, unknown>) => ({
    id: 'a', species: ['a', 'b'],
    evolutions: [{ from: { forme: 'a' }, to: { forme: 'b' }, absentIn: [], methods: [{ event: 'spin', conditions: [{ kind: 'spin', ...cond }], recordedIn: ['x'], isDefault: true }] }],
  });
  const ok = (cond: Record<string, unknown>) => EvolutionChainSchema.safeParse(chain(cond)).success;
  test('needs at least one bound', () => expect(ok({})).toBe(false));
  test('accepts min, below, or both in order', () => {
    expect(ok({ minSeconds: 5 })).toBe(true);
    expect(ok({ belowSeconds: 5 })).toBe(true);
    expect(ok({ minSeconds: 5, belowSeconds: 10 })).toBe(true);
  });
  test('rejects min at or above below', () => {
    expect(ok({ minSeconds: 10, belowSeconds: 5 })).toBe(false);
    expect(ok({ minSeconds: 5, belowSeconds: 5 })).toBe(false);
  });
});

describe('JSON Schema export', () => {
  const js = toJsonSchemas() as Record<string, any>;
  test('every entity exports an object schema', () => {
    const overlays = ['abilityOverlay', 'formeOverlay', 'itemOverlay', 'moveOverlay', 'shadowMoveOverlay', 'speciesOverlay', 'typeOverlay'];
    const indexes = ['itemHolders', 'versionGroupIndex'];
    expect(Object.keys(js).sort()).toEqual([...names, ...overlays, ...indexes].sort());
    for (const name of [...names, ...overlays, ...indexes]) if (name !== 'machines') expect(js[name].type).toBe('object');
  });
  test('properties follow schema key order and required keys are listed', () => {
    expect(Object.keys(js.forme.properties).slice(0, 4)).toEqual(['id', 'name', 'sourceIds', 'introducedIn']);
    expect(js.forme.required).toContain('baseStats');
    expect(js.forme.additionalProperties).toBe(false);
  });
  test('export is deterministic', () => {
    expect(JSON.stringify(toJsonSchemas())).toBe(JSON.stringify(js));
  });
});
