import * as z from 'zod';
import type { AbilityRatingsFile, CapTiersFile, FormatsFile, TierFile, TierSlots } from '../../src/records.ts';
import { Id } from './primitives';

export type { AbilityRatingsFile, CapTiersFile, FormatsFile, TierFile, TierSlots };

/** Every tier string of Showdown's real games, `Illegal` apart. A new one fails the build. */
export const COMPETITIVE_TIERS = [
  'AG', 'Uber', '(Uber)', '(AG)', 'OU', '(OU)', 'UUBL', 'UU', 'RUBL', 'RU', 'NUBL', 'NU', 'PUBL', 'PU', 'ZUBL', 'ZU', 'NFE', 'LC',
  'DUber', '(DUber)', 'DOU', '(DOU)', 'DBL', 'DUU', '(DUU)', 'Unreleased', 'CAP', 'CAP NFE', 'CAP LC',
] as const;

const Tier = z.enum(COMPETITIVE_TIERS);
const AsOf = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const Slots = z.strictObject({ singles: Tier.optional(), doubles: Tier.optional(), nationalDex: Tier.optional() });
const Ratings = z.record(z.string(), z.record(Id, z.number().min(-1).max(5)));
const Strings = z.array(z.string().min(1));

export const TierFileSchema = z.strictObject({ asOf: AsOf, ruleset: z.string(), unmatched: Strings.optional(), formes: z.record(Id, Slots) });
export const FormatsFileSchema = z.strictObject({
  asOf: AsOf,
  formats: z.record(z.string(), z.strictObject({
    name: z.string().min(1),
    mod: z.string().min(1),
    gameType: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    team: z.string().min(1).optional(),
    rules: Strings,
    bans: Strings,
    unbans: Strings,
    restricted: Strings,
    hasCodeRules: z.literal(true).optional(),
  })),
  rules: z.record(z.string(), z.strictObject({ name: z.string().min(1), description: z.string().min(1), rules: Strings.optional(), bans: Strings.optional() })),
});
export const AbilityRatingsSchema = z.strictObject({ asOf: AsOf, byGeneration: Ratings });
export const CapTiersSchema = z.strictObject({ asOf: AsOf, rulesets: z.record(z.string(), z.record(Id, Slots)), abilityRatings: Ratings });
const Move = z.union([Id, z.strictObject({ move: z.literal('hidden-power'), type: Id })]);
const Moves = z.array(Move).min(1);
const Stats = z.partialRecord(z.enum(['hp', 'atk', 'def', 'spa', 'spd', 'spe']), z.number().int().min(0).max(255));
const Ids = z.array(Id).min(1);
const header = {
  asOf: AsOf,
  ruleset: z.enum(['1', '2', '3', '4', '5', '6', '7', '8', '9', 'gen7letsgo', 'gen8bdsp', 'champions']),
  unmatched: z.array(z.strictObject({ name: z.string().min(1), kind: z.enum(['forme', 'move', 'ability', 'item', 'nature', 'type']), forme: Id.optional() })).optional(),
};
const PoolSet = z.strictObject({
  role: z.string().min(1).optional(),
  movePool: Moves.optional(),
  abilities: Ids.optional(),
  teraTypes: Ids.optional(),
  preferredTypes: Ids.optional(),
  exclusiveMoves: Moves.optional(),
  essentialMoves: Moves.optional(),
  comboMoves: Moves.optional(),
  flagshipMove: Move.optional(),
  secondaryMove: Move.optional(),
});
const FactorySetSchema = z.strictObject({
  forme: Id,
  appearance: Id.optional(),
  heldItems: z.array(Id.nullable()).min(1),
  abilities: Ids,
  natures: z.array(Id),
  moveSlots: z.array(Moves).min(1),
  evs: Stats,
  ivs: Stats.optional(),
  teraTypes: Ids.optional(),
  wantsTera: z.boolean().optional(),
  weight: z.number().optional(),
  gender: z.enum(['M', 'F']).optional(),
  shiny: z.boolean().optional(),
  friendship: z.number().int().optional(),
  gigantamax: z.boolean().optional(),
  level: z.number().int().optional(),
});
const FactoryFormeSchema = z.strictObject({
  weight: z.number().optional(),
  megaOnly: z.literal(true).optional(),
  zMoveOnly: z.literal(true).optional(),
  sharedLimit: z.literal(true).optional(),
  sets: z.array(FactorySetSchema).min(1),
});
const Member = z.strictObject({
  forme: Id,
  appearance: Id.optional(),
  heldItem: Id.nullable(),
  ability: Id,
  moves: Ids,
  nature: Id.optional(),
  evs: Stats.optional(),
  ivs: Stats.optional(),
  shiny: z.literal(true).optional(),
  teraType: Id,
  teraCaptain: z.literal(true).optional(),
});
const Team = z.array(Member).min(1);
export const RandomBattleFileSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    ...header,
    kind: z.enum(['singles', 'doubles', 'little-cup', 'free-for-all', 'roster-ranch-rumble']),
    formes: z.record(Id, z.strictObject({ level: z.number().int().optional(), sets: z.array(PoolSet).min(1) })),
  }),
  z.strictObject({
    ...header,
    kind: z.enum(['battle-factory', 'bss-factory', '1v1-factory']),
    pools: z.array(z.strictObject({ tier: z.string().min(1).optional(), monotype: z.literal(true).optional(), formes: z.record(Id, FactoryFormeSchema) })).min(1),
  }),
  z.strictObject({ ...header, kind: z.literal('draft-factory'), matchups: z.array(z.strictObject({ teams: z.tuple([Team, Team]) })) }),
]);

export const CompetitiveSchema = z.strictObject({
  randomBattles: z.record(z.string(), RandomBattleFileSchema),
  capRandomBattles: z.record(z.string(), RandomBattleFileSchema),
  tiers: z.record(z.string(), TierFileSchema),
  formats: FormatsFileSchema,
  abilityRatings: AbilityRatingsSchema,
  capTiers: CapTiersSchema,
});
