/**
 * Pokémon-Amie (ticket 036). The Décor, rating and reward tables are extracted from Bulbapedia; the constants below are read by hand
 * from its `Pokémon-Amie` (revision 4678237), `List of Pokémon-Amie Décor items` (4691946), `Berry Picker` (4589095), `Head It`
 * (4589094), `Tile Puzzle` (4589093) and `Poké Puff` (4522035) pages.
 */
import { toId } from '../ids/toId.ts';
import type { AmieChecks } from '../history/amieChecksSource.ts';
import type { DecorRow, MinigameRow, SupremeSourceRow } from '../history/bulbapediaAmie.ts';
import type { SideFeatureFiles } from '../schema/sideFeatures.ts';
import { comparable } from './lib/secondSource.ts';

type Amie = SideFeatureFiles['pokemon-amie'];

export interface AmieExtract {
  decor: DecorRow[];
  minigames: { 'berry-picker': MinigameRow[]; 'head-it': MinigameRow[]; 'tile-puzzle': MinigameRow[] };
  supremeSources: SupremeSourceRow[];
}

export interface AmieInput extends AmieExtract {
  checks: AmieChecks;
  items: ReadonlySet<string>;
  /** The IDs `cooking/poke-puffs.json` ships. */
  puffs: ReadonlySet<string>;
}

const fail = (why: string): never => { throw new Error(`Pokémon-Amie: ${why}`); };

const VERSION_GROUPS = ['x-y', 'omega-ruby-alpha-sapphire'];
const GAMES = ['berry-picker', 'head-it', 'tile-puzzle'] as const;

const OTHER_TYPES = ['bug', 'dark', 'electric', 'fighting', 'flying', 'ghost', 'ground', 'ice', 'normal', 'poison', 'psychic', 'rock', 'steel'];
const DECOR_SETS: Amie['decorSets'] = [
  { set: 'a', categories: ['color'], fiveStars: { difficulty: 'easy', games: [...GAMES] } },
  { set: 'b', categories: ['pattern'], fiveStars: { difficulty: 'normal', games: ['berry-picker', 'tile-puzzle'] }, affection: [25] },
  { set: 'c', categories: ['cloud'], fiveStars: { difficulty: 'normal', games: ['head-it'] }, affection: [50] },
  { set: 'd', categories: OTHER_TYPES, unlock: 'normal', fiveStars: { difficulty: 'hard', games: [...GAMES] }, affection: [75, 100] },
  { set: 'e', categories: ['dragon', 'fairy', 'fire', 'grass', 'water'], unlock: 'hard', fiveStars: { difficulty: 'unlimited', games: [...GAMES] }, affection: [150] },
  { set: 'f', categories: ['classy'], unlock: 'unlimited', affection: [255] },
];

const action = (name: string, [affection, fullness, enjoyment]: [number, number, number], when?: Amie['actions'][number]['when']) =>
  ({ action: name, ...(when ? { when } : {}), affection, fullness, enjoyment });
const forParticipants = (row: Amie['actions'][number]) => ({ ...row, appliesTo: 'participants' as const });

const ACTIONS: Amie['actions'] = [
  action('pet', [1, 0, -20], { spot: 'normal', enjoymentFrom: 20, enjoymentBelow: 35 }),
  action('pet', [2, 0, -35], { spot: 'normal', enjoymentFrom: 35, enjoymentBelow: 50 }),
  action('pet', [3, 0, -50], { spot: 'normal', enjoymentFrom: 50 }),
  action('pet', [1, 0, -16], { spot: 'favored', enjoymentFrom: 16, enjoymentBelow: 42 }),
  action('pet', [3, 0, -42], { spot: 'favored', enjoymentFrom: 42 }),
  action('pet', [0, 0, -20], { spot: 'disfavored' }),
  action('win-making-faces', [8, -50, 80]),
  forParticipants(action('win-minigame', [0, -110, 30], { games: ['tile-puzzle'], difficulties: ['easy', 'normal'] })),
  forParticipants(action('win-minigame', [0, -110, 80], { games: ['tile-puzzle'], difficulties: ['hard', 'unlimited'] })),
  forParticipants(action('win-minigame', [0, -110, 80], { games: ['berry-picker', 'head-it'], difficulties: ['easy', 'normal', 'hard', 'unlimited'] })),
  action('open-minigame', [0, 0, 10], { oncePerLoad: true }),
  action('open-play', [0, 0, 10]),
  action('talk', [0, 0, 5]),
  action('hit', [0, 0, -5]),
  action('high-five', [0, 0, 10]),
  action('walk', [0, -1, 1], { steps: 50, enjoymentBelow: 70 }),
  action('walk', [0, -1, 0], { steps: 50, enjoymentFrom: 70 }),
  action('enter-battle', [0, -10, 5]),
  { ...forParticipants(action('contest', [20, 0, 0], { originalTrainer: true })), versionGroups: ['omega-ruby-alpha-sapphire'] },
  { ...action('hotel-richissime', [30, 255, 0]), appliesTo: 'party', versionGroups: ['x-y'] },
];

/** Bulbapedia names no Berries for unlimited Berry Picker, only how many there are. */
const BERRY_NAMES = { easy: ['Razz', 'Bluk', 'Pinap'], normal: ['Wepear', 'Magost'], hard: ['Durin', 'Nomel'] };

function berryPickerRules(item: (name: string) => string): Record<string, object> {
  const step = (pokemon: number, berries: number | undefined, waitSeconds = 3, minWaitSeconds?: number) =>
    ({ pokemon, ...(berries ? { berries } : {}), waitSeconds, ...(minWaitSeconds ? { minWaitSeconds } : {}) });
  const rotation = (minWaitSeconds?: number) => [step(1, 10, 3, minWaitSeconds), step(2, 15, 3, minWaitSeconds), step(3, undefined)];
  const berries = (...difficulties: (keyof typeof BERRY_NAMES)[]) => difficulties.flatMap(d => BERRY_NAMES[d].map(name => item(`${name} Berry`)));
  return {
    easy: { seconds: 60, berries: berries('easy'), rotation: rotation() },
    normal: { seconds: 60, berries: berries('easy', 'normal'), rotation: rotation() },
    hard: { seconds: 60, berries: berries('easy', 'normal', 'hard'), rotation: rotation(2) },
    unlimited: { misses: 3, berryCount: 5, rotation: [5, 10, 15, 5, 10, 15, 5, 15, 30].map((n, i) => step([1, 1, 1, 2, 2, 2, 3, 3, 3][i]!, n)) },
  };
}

const headItPhases = (seconds?: number) => ['pink', 'yellow', 'blue'].map((color, i) => ({ color, pokemon: i + 1, ...(seconds ? { seconds } : {}) }));
const headItRules = (feverHits: number) => ({ seconds: 60, feverHits, bigBall: { perfect: 50, late: 10 }, phases: headItPhases(20) });
const HEAD_IT_RULES: Record<string, object> = {
  easy: headItRules(5), normal: headItRules(15), hard: headItRules(15), unlimited: { misses: 3, feverHits: 15, phases: headItPhases() },
};

const TILE_PUZZLE_RULES: Record<string, object> = {
  easy: { rows: 4, columns: 5 },
  normal: { rows: 5, columns: 6 },
  hard: { rows: 6, columns: 8 },
  unlimited: {
    puzzleOrder: ['easy', 'normal', 'hard'], startSeconds: 30, secondsPerTwoTiles: 1, puzzleBonusSeconds: { start: 29, stepDown: 1, min: 5 }, pointsPerTile: 1,
    puzzleBonusPoints: { easy: 80, normal: 100, hard: 200 }, maxScore: 49999,
  },
};

const GAME_RULES: Record<(typeof GAMES)[number], object> = {
  'berry-picker': {},
  'head-it': {
    hitPoints: { sweetSpot: 3, imperfect: 1 }, feverMultiplier: 2,
    comboBonuses: [{ everyHits: 10, points: 10 }, { everyHits: 50, points: 50 }, { everyHits: 100, points: 100 }],
    longestComboPointsPerHit: 1, maxMainScore: 999, maxLongestComboBonus: 999,
  },
  'tile-puzzle': {},
};

const THRESHOLDS = { 'berry-picker': () => 'minBerries', 'head-it': () => 'minPoints', 'tile-puzzle': (d: string) => (d === 'unlimited' ? 'minPuzzles' : 'maxSeconds') } as const;

const VISITORS: Amie['visitors'] = {
  groupSize: 3,
  talkSeconds: 30,
  maxUnclaimedGifts: 6,
  placedPuffs: [
    { puffLevel: 'none', minSet: 'a', minPuffLevel: 'basic' },
    { puffLevel: 'basic', groups: 1, minSet: 'a', minPuffLevel: 'basic' },
    { puffLevel: 'frosted', groups: 2, minSet: 'a', minPuffLevel: 'basic' },
    { puffLevel: 'fancy', groups: 3, minSet: 'a', minPuffLevel: 'basic' },
    { puffLevel: 'deluxe', groups: 4, minSet: 'b', minPuffLevel: 'frosted' },
    { puffLevel: 'supreme-seasonal', groups: 5, minSet: 'c', minPuffLevel: 'fancy' },
    { puffLevel: 'supreme-special', groups: 7, minSet: 'd', minPuffLevel: 'deluxe' },
  ],
  sameEvolutionLine: { gift: 'any', ignoresPlacedPuff: true },
  sharedType: { gift: 'decor-of-type', tieBreak: 'first-type-of-first-listed' },
  conversations: [
    { icons: ['question', 'ellipsis'], sets: ['a'], puffLevels: ['basic'] },
    { icons: ['question', 'ellipsis', 'exclamation'], sets: ['b'], puffLevels: ['frosted'] },
    { icons: ['ellipsis', 'exclamation', 'note'], sets: ['c'], puffLevels: ['fancy'] },
    { icons: ['exclamation', 'double-exclamation', 'note', 'heart'], sets: ['d', 'e'], puffLevels: ['deluxe'] },
    { icons: ['exclamation', 'double-exclamation', 'triple-exclamation', 'note', 'heart'], sets: ['e'] },
    { icons: ['exclamation', 'double-exclamation', 'note', 'heart'], sets: ['f'], minHeartShare: 50 },
    { icons: ['double-exclamation', 'triple-exclamation'], puffLevels: ['supreme-special'] },
  ],
  specialRuleConversation: 'd',
  specialGifts: [{ puff: 'supreme-wish', when: 'player-birthday' }, { puff: 'supreme-honor', when: 'hall-of-fame' }],
};

const CUES: Amie['cues'] = {
  needIconBelow: 50, happyNoteFrom: 200, danceAtAffection: [50, 100, 150, 200, 255], sparklesAtEnjoyment: 255, stopsAtFullness: 0, refusesPuffAtFullness: 255,
  biteSpeed: [{ fullnessBelow: 198, speed: 'quick' }, { fullnessFrom: 198, fullnessBelow: 214, speed: 'slows-partway' }, { fullnessFrom: 214, speed: 'slow' }],
};

function decorOf(input: AmieInput, kept: string[]): Amie['decor'] {
  const second = new Set(input.checks.decor);
  const decor = input.decor.map(({ name, ...row }) => {
    if (!second.has(comparable(name))) kept.push(`Décor name not matched by the second source: ${name}`);
    return { id: toId(name), name, ...row };
  });
  const ids = new Set(decor.map(d => d.id));
  const starters = decor.filter(d => d.starter).length;
  if (decor.length !== 206 || ids.size !== 206 || starters !== 11) fail(`${decor.length} Décor items, ${ids.size} IDs and ${starters} starters`);
  const bagItems = decor.filter(d => input.items.has(d.id)).map(d => d.id);
  if (bagItems.length > 0) fail(`${bagItems.join(', ')} is a bag item`);
  const inSets = DECOR_SETS.flatMap(s => s.categories);
  const unsorted = [...new Set(decor.map(d => d.category))].filter(category => inSets.filter(c => c === category).length !== 1);
  if (unsorted.length > 0) fail(`${unsorted.join(', ')} is not in exactly one set`);
  return decor;
}

function minigamesOf(input: AmieInput, item: (name: string) => string): Amie['minigames'] {
  const rules = { 'berry-picker': berryPickerRules(item), 'head-it': HEAD_IT_RULES, 'tile-puzzle': TILE_PUZZLE_RULES };
  return GAMES.map(id => ({
    id,
    difficulties: input.minigames[id].map(({ difficulty, title, fiveStarTitle, ratings }) => ({
      difficulty, title, fiveStarTitle,
      ratings: ratings.map(({ stars, threshold, rewards }) => {
        const key = THRESHOLDS[id](difficulty);
        if (threshold === undefined && !(key === 'maxSeconds' && stars === 0)) fail(`${id} ${difficulty} has no threshold for ${stars} stars`);
        const unknown = rewards.filter(puff => !input.puffs.has(puff));
        if (unknown.length > 0) fail(`unknown Poké Puff: ${unknown.join(', ')}`);
        return { stars, ...(threshold === undefined ? {} : { [key]: threshold }), rewards };
      }),
      ...rules[id][difficulty],
    })),
    ...GAME_RULES[id],
  }));
}

/** The minigames whose unlimited difficulty rewards a puff must be the ones the Poké Puff page names. */
function checkSupremeSources(input: AmieInput): void {
  for (const { puff, games } of input.supremeSources) {
    const rewarding = GAMES.filter(id => input.minigames[id].some(d => d.difficulty === 'unlimited' && d.ratings.some(r => r.rewards.includes(puff))));
    if (rewarding.join() !== [...games].sort().join()) fail(`${puff} is rewarded by ${rewarding.join(', ')}, not ${games.join(', ')}`);
  }
}

export function buildAmie(input: AmieInput): { amie: Amie; findings: string[] } {
  const known = (name: string) => {
    const id = toId(name);
    return input.items.has(id) ? id : fail(`unknown item ${name}`);
  };
  const kept: string[] = [];
  checkSupremeSources(input);
  const amie: Amie = {
    versionGroups: VERSION_GROUPS,
    decor: decorOf(input, kept),
    decorSets: DECOR_SETS,
    decorRules: { maxPlaced: 30, maxFromMinigamesPerVisit: 1 },
    actions: ACTIONS,
    trade: { affectionResetTo: 0, restoredForOriginalTrainer: true },
    minigames: minigamesOf(input, known),
    minigameRules: { participants: 3, starsToUnlockNext: 3, partners: { pick: 'lowest-enjoyment', tie: 'party-order', tieExcept: ['tile-puzzle'] } },
    makingFaces: { requestsToWin: 5, gesturesToStart: 3 },
    visitors: VISITORS,
    cues: CUES,
  };
  const titles = amie.minigames.flatMap(g => g.difficulties.flatMap(d => [d.title, d.fiveStarTitle]));
  return { amie, findings: [...kept, ...titles.map(title => `rating title with no second source: ${title}`)] };
}
