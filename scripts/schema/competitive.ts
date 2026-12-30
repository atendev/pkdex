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
export const CompetitiveSchema = z.strictObject({
  tiers: z.record(z.string(), TierFileSchema),
  formats: FormatsFileSchema,
  abilityRatings: AbilityRatingsSchema,
  capTiers: CapTiersSchema,
});
