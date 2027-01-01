import { z } from 'zod';
import { Id } from './primitives.ts';

const count = z.number().int().positive();
const whole = z.number().int().nonnegative();
const text = z.string().min(1);
const versionGroups = z.array(Id).min(1);
const range = z.object({ min: count, max: count }).strict();

const phase = z.object({
  phase: count, pokemonNeeded: count.optional(), plainBeansNeeded: count.optional(), plots: count.optional(), itemsPerExpedition: count.optional(),
  groups: count.optional(), experiencePerSession: count.optional(), effortValuesPerSession: count.optional(), capacity: count.optional(), relaxHours: count.optional(),
}).strict();

const path = z.object({
  id: Id, name: text, text: text.optional(), phase: count,
  items: z.array(z.object({ item: Id, rarity: z.enum(['very-common', 'common', 'rare', 'very-rare']), phase: count.optional(), versionGroups: versionGroups.optional() }).strict()).min(1),
}).strict();

const island = z.object({
  id: Id, name: text, phases: z.array(phase).length(3),
  visitorHours: count.optional(), beansOnGround: count.optional(), boxPokemon: range.optional(), expeditionHours: count.optional(), sessionMinutes: count.optional(),
  sessions: range.optional(), groupSize: range.optional(), friendshipPerTick: count.optional(), eggCyclesPerTick: count.optional(), overheatAfterHours: count.optional(),
  overheatedFriendshipPerTick: z.number().int().negative().optional(), overheatAgainAfterHours: count.optional(),
  messages: z.array(z.object({ text, minFriendship: whole.optional(), maxFriendship: whole.optional(), state: z.literal('overheated').optional() }).strict()).optional(),
  paths: z.array(path).optional(),
}).strict();

const pelago = z.object({
  versionGroups,
  crateSpeed: count,
  completionReward: z.object({ rainbowBeans: count }).strict(),
  islands: z.array(island).length(5),
  unusedVisitors: z.array(z.object({ version: Id, forme: Id, minLevel: count, maxLevel: count, rate: z.number().positive() }).strict()),
}).strict();

const stat = z.number().int();
const refresh = z.object({
  versionGroups,
  actions: z.array(z.object({
    action: Id,
    when: z.object({
      spot: z.enum(['normal', 'favored', 'disfavored']).optional(), enjoymentBelow: count.optional(), enjoymentFrom: count.optional(), inARowBelow: count.optional(), inARowFrom: count.optional(),
      flavor: z.enum(['disliked', 'neutral', 'liked']).optional(), needsCare: z.boolean().optional(), steps: count.optional(),
    }).strict().optional(),
    affection: stat, fullness: stat, enjoyment: stat, versionGroups: versionGroups.optional(),
  }).strict()),
  careTools: z.array(Id),
}).strict();

const petting = z.object({
  versionGroups,
  effects: z.array(z.object({ id: Id, stopsPetting: z.boolean() }).strict()),
  formes: z.array(z.object({ forme: Id, effect: Id, wholeBody: z.literal(true).optional() }).strict()),
  highFives: z.array(z.object({ forme: Id, versionGroups: versionGroups.optional() }).strict()),
  highFiveRules: z.object({ minAffection: count, holdSeconds: count }).strict(),
  spotAtZeroAffection: z.literal('normal'),
}).strict();

const messages = z.object({
  versionGroups,
  messages: z.array(z.object({
    event: Id, minLevel: whole.optional(), maxLevel: whole.optional(), minFriendship: count.optional(), against: z.array(Id).min(1).optional(), text, versionGroups: versionGroups.optional(),
  }).strict()),
  animations: z.array(z.object({ minLevel: count, maxLevel: count, animation: Id }).strict()),
  battleStartChance: count,
}).strict();

const difficulty = z.enum(['easy', 'normal', 'hard', 'unlimited']);
const game = z.enum(['berry-picker', 'head-it', 'tile-puzzle']);
const decorSet = z.enum(['a', 'b', 'c', 'd', 'e', 'f']);
const puffLevel = z.enum(['none', 'basic', 'frosted', 'fancy', 'deluxe', 'supreme-seasonal', 'supreme-special']);

const rating = z.object({
  stars: z.number().nonnegative(), minBerries: whole.optional(), minPoints: whole.optional(), maxSeconds: count.optional(), minPuzzles: whole.optional(), rewards: z.array(Id).min(1),
}).strict();

const minigame = z.object({
  id: game,
  difficulties: z.array(z.object({
    difficulty, title: text, fiveStarTitle: text, ratings: z.array(rating).length(7),
    seconds: count.optional(), misses: count.optional(), berries: z.array(Id).optional(), berryCount: count.optional(),
    rotation: z.array(z.object({ pokemon: count, berries: count.optional(), waitSeconds: count, minWaitSeconds: count.optional() }).strict()).optional(),
    feverHits: count.optional(), bigBall: z.object({ perfect: count, late: count }).strict().optional(),
    phases: z.array(z.object({ color: Id, pokemon: count, seconds: count.optional() }).strict()).optional(),
    rows: count.optional(), columns: count.optional(), puzzleOrder: z.array(difficulty).optional(), startSeconds: count.optional(), secondsPerTwoTiles: count.optional(),
    puzzleBonusSeconds: z.object({ start: count, stepDown: count, min: count }).strict().optional(), pointsPerTile: count.optional(),
    puzzleBonusPoints: z.object({ easy: count, normal: count, hard: count }).strict().optional(), maxScore: count.optional(),
  }).strict()).length(4),
  hitPoints: z.object({ sweetSpot: count, imperfect: count }).strict().optional(), feverMultiplier: count.optional(),
  comboBonuses: z.array(z.object({ everyHits: count, points: count }).strict()).optional(),
  longestComboPointsPerHit: count.optional(), maxMainScore: count.optional(), maxLongestComboBonus: count.optional(),
}).strict();

const amie = z.object({
  versionGroups,
  decor: z.array(z.object({ id: Id, name: text, kind: z.enum(['wallpaper', 'cushions-1', 'cushions-2', 'objects-1', 'objects-2']), category: Id, starter: z.literal(true).optional() }).strict()).length(206),
  decorSets: z.array(z.object({
    set: decorSet, categories: z.array(Id).min(1), unlock: difficulty.optional(),
    fiveStars: z.object({ difficulty, games: z.array(game).min(1) }).strict().optional(), affection: z.array(count).min(1).optional(),
  }).strict()),
  decorRules: z.object({ maxPlaced: count, maxFromMinigamesPerVisit: count }).strict(),
  actions: z.array(z.object({
    action: Id,
    when: z.object({
      spot: z.enum(['normal', 'favored', 'disfavored']).optional(), enjoymentBelow: count.optional(), enjoymentFrom: count.optional(), steps: count.optional(),
      games: z.array(game).optional(), difficulties: z.array(difficulty).optional(), oncePerLoad: z.literal(true).optional(), originalTrainer: z.literal(true).optional(),
    }).strict().optional(),
    appliesTo: z.enum(['participants', 'party']).optional(),
    affection: stat, fullness: stat, enjoyment: stat, versionGroups: versionGroups.optional(),
  }).strict()),
  trade: z.object({ affectionResetTo: whole, restoredForOriginalTrainer: z.boolean() }).strict(),
  minigames: z.array(minigame).length(3),
  minigameRules: z.object({
    participants: count, starsToUnlockNext: count,
    partners: z.object({ pick: z.literal('lowest-enjoyment'), tie: z.literal('party-order'), tieExcept: z.array(game) }).strict(),
  }).strict(),
  makingFaces: z.object({ requestsToWin: count, gesturesToStart: count }).strict(),
  visitors: z.object({
    groupSize: count, talkSeconds: count, maxUnclaimedGifts: count,
    placedPuffs: z.array(z.object({ puffLevel, groups: count.optional(), minSet: decorSet, minPuffLevel: puffLevel }).strict()),
    sameEvolutionLine: z.object({ gift: z.literal('any'), ignoresPlacedPuff: z.boolean() }).strict(),
    sharedType: z.object({ gift: z.literal('decor-of-type'), tieBreak: z.literal('first-type-of-first-listed') }).strict(),
    conversations: z.array(z.object({ icons: z.array(Id).min(1), sets: z.array(decorSet).optional(), puffLevels: z.array(puffLevel).optional(), minHeartShare: count.optional() }).strict()),
    specialRuleConversation: decorSet,
    specialGifts: z.array(z.object({ puff: Id, when: z.enum(['player-birthday', 'hall-of-fame']) }).strict()),
  }).strict(),
  cues: z.object({
    needIconBelow: count, happyNoteFrom: count, danceAtAffection: z.array(count), sparklesAtEnjoyment: count, stopsAtFullness: whole, refusesPuffAtFullness: count,
    biteSpeed: z.array(z.object({ fullnessFrom: count.optional(), fullnessBelow: count.optional(), speed: z.enum(['quick', 'slows-partway', 'slow']) }).strict()),
  }).strict(),
}).strict();

export const SideFeaturesSchema = z.object({ 'pokemon-amie': amie, 'poke-pelago': pelago, 'pokemon-refresh': refresh, petting, 'affection-messages': messages }).strict();
export type SideFeatureFiles = z.infer<typeof SideFeaturesSchema>;
