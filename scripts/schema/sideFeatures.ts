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

export const SideFeaturesSchema = z.object({ 'poke-pelago': pelago, 'pokemon-refresh': refresh, petting, 'affection-messages': messages }).strict();
export type SideFeatureFiles = z.infer<typeof SideFeaturesSchema>;
