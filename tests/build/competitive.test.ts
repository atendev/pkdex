import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Dex } from '@pkmn/dex';
import { Dex as SimDex } from '@pkmn/sim';
import { buildCompetitive, lostMatches, type CompetitiveInput } from '../../scripts/build/competitive';
import type { ShowdownCompetitive } from '../../scripts/history/showdownCompetitiveSource';
import { CompetitiveSchema } from '../../scripts/schema/competitive';

/** Showdown at the commit `@pkmn/sim` was built from, so the two can be compared. */
const source = JSON.parse(gunzipSync(readFileSync(join(import.meta.dirname, '../fixtures/pipeline/showdownCompetitive.json.gz'))).toString('utf8')) as ShowdownCompetitive;

const named = <T extends { id: string; name: string; isNonstandard?: string | null; gen: number }>(all: readonly T[], keep: (e: T) => boolean) =>
  Object.fromEntries(all.filter(keep).map(e => [e.id, { sourceIds: { showdown: e.id }, introducedIn: e.gen }]));
const species = Dex.species.all();
const abilities = Dex.abilities.all();
const ordinary = (e: { isNonstandard?: string | null }) => e.isNonstandard !== 'CAP' && e.isNonstandard !== 'Custom';
const input: CompetitiveInput = {
  source,
  formes: named(species, ordinary),
  abilities: named(abilities, e => ordinary(e) && e.id !== 'noability'),
  cap: { formes: named(species, e => e.isNonstandard === 'CAP'), abilities: named(abilities, e => e.isNonstandard === 'CAP') },
  special: named(species, e => e.isNonstandard === 'Custom'),
};
const built = buildCompetitive(input);
const { tiers, formats, abilityRatings, capTiers } = built.competitive;

/** `@pkmn/sim` carries the generations and only some of the game mods; `@pkmn/mods` versions of the rest are not at this commit. */
const inSim = (mod: string) => {
  try {
    return SimDex.mod(mod as never).species.get('pikachu').exists;
  } catch {
    return false;
  }
};
const RULESET_MODS = Object.keys(tiers).map(ruleset => [ruleset, ruleset.length === 1 ? `gen${ruleset}` : ruleset] as const).filter(([, mod]) => inSim(mod));

describe('competitive files', () => {
  // Showdown's file at this commit misspells Amoonguss once, which is a name `@pkmn` does not know.
  test('build with no error and match their schema', () => {
    expect(built.findings.map(f => [f.severity, f.check])).toEqual([['warn', 'competitive-unmatched-unknown']]);
    expect(built.unmatched).toEqual(['amoongus']);
    CompetitiveSchema.omit({ randomBattles: true, capRandomBattles: true }).parse(built.competitive);
    expect(Object.keys(tiers)).toHaveLength(23);
  });

  test('Mega Charizard Y has a National Dex tier and no singles tier in Generation 9', () => {
    expect(tiers['9']!.formes.charizardmegay).toEqual({ nationalDex: 'OU' });
  });

  test('Generations 1 and 2 hold no doubles or National Dex tier', () => {
    for (const ruleset of ['1', '2']) {
      for (const slots of Object.values(tiers[ruleset]!.formes)) expect(Object.keys(slots)).toEqual(['singles']);
    }
  });

  test('an unknown tier string fails the build', () => {
    const path = 'data/formats-data.ts';
    const files = { ...source.files, [path]: source.files[path]!.replace('tier: "OU"', 'tier: "Mega OU"') };
    const changed = buildCompetitive({ ...input, source: { ...source, files } });
    expect(changed.findings.map(f => [f.severity, f.check, f.message])).toContainEqual(['error', 'competitive-tier', 'unknown tier strings: Mega OU']);
  });

  test('an unknown tier string on a name that matches nothing fails the build', () => {
    const path = 'data/formats-data.ts';
    const files = { ...source.files, [path]: source.files[path]!.replace('bulbasaur: {', 'notamon: { tier: "Mega OU" },\n\tbulbasaur: {') };
    const changed = buildCompetitive({ ...input, source: { ...source, files } });
    expect(changed.findings.map(f => [f.severity, f.check, f.message])).toContainEqual(['error', 'competitive-tier', 'unknown tier strings: Mega OU']);
  });

  test('a name @pkmn does not know is left out and named, and fails once it had matched', () => {
    const path = 'data/formats-data.ts';
    const files = { ...source.files, [path]: source.files[path]!.replace('bulbasaur: {', 'notamon: { tier: "OU" },\n\tbulbasaur: {') };
    const changed = buildCompetitive({ ...input, source: { ...source, files } });
    expect(changed.unmatched).toEqual(['amoongus', 'notamon']);
    expect(changed.competitive.tiers['9']!.unmatched).toContain('notamon');
    expect(lostMatches(['notamon', 'bulbasaur'], changed.unmatched).map(f => f.check)).toEqual(['competitive-lost-match']);
  });

  test('a name @pkmn knows and pkdex lacks fails', () => {
    const { pikachu: _pikachu, ...formes } = input.formes;
    const changed = buildCompetitive({ ...input, formes });
    expect(changed.findings.some(f => f.severity === 'error' && f.message.includes('"pikachu"'))).toBe(true);
  });

  test('a mod with tiers that is not read is reported', () => {
    const changed = buildCompetitive({ ...input, source: { ...source, tierMods: [...source.tierMods, 'gen10'] } });
    expect(changed.findings.map(f => [f.severity, f.check])).toContainEqual(['warn', 'competitive-new-mod']);
  });
});

describe('the parsed files equal @pkmn/sim at its own commit', () => {
  test('covers every generation', () => {
    expect(RULESET_MODS.map(([ruleset]) => ruleset)).toEqual(expect.arrayContaining(['1', '2', '3', '4', '5', '6', '7', '8', '9']));
  });

  test.each(RULESET_MODS)('tiers of ruleset %s', (ruleset, mod) => {
    const dex = SimDex.mod(mod as never);
    const file = tiers[ruleset]!.formes;
    const cap = capTiers.rulesets[ruleset] ?? {};
    const differences: string[] = [];
    for (const id of [...Object.keys(input.formes), ...Object.keys(input.cap.formes)]) {
      const sim = dex.species.get(id);
      const own = file[id] ?? cap[id] ?? {};
      const singles = !sim.exists || sim.gen > dex.gen || sim.tier === 'Illegal' ? undefined : sim.tier;
      if (own.singles !== singles) differences.push(`${id}: singles ${own.singles} against ${singles}`);
      // Showdown fills an unstated slot with the singles tier, which these files leave out.
      for (const [slot, theirs] of [['doubles', sim.doublesTier], ['nationalDex', sim.natDexTier]] as const) {
        if (own[slot] !== undefined && own[slot] !== theirs) differences.push(`${id}: ${slot} ${own[slot]} against ${theirs}`);
        if (own[slot] === undefined && dex.gen === 9 && theirs !== 'Illegal' && theirs !== sim.tier) differences.push(`${id}: ${slot} is missing ${theirs}`);
      }
    }
    expect(differences).toEqual([]);
  });

  test.each([3, 4, 5, 6, 7, 8, 9])('ability ratings of Generation %i', gen => {
    const dex = SimDex.forGen(gen);
    const own = abilityRatings.byGeneration[gen]!;
    const theirs = Object.fromEntries(Object.keys(own).map(id => [id, dex.abilities.get(id).rating]));
    expect(own).toEqual(theirs);
    expect(Object.keys(own)).toEqual(Object.entries(input.abilities).filter(([, a]) => a.introducedIn <= gen).map(([id]) => id).sort());
  });

  test('the rules of every format both hold', () => {
    let compared = 0;
    for (const [id, own] of Object.entries(formats.formats)) {
      const sim = SimDex.formats.get(id);
      if (!sim.exists || sim.name !== own.name) continue;
      compared++;
      expect({ id, rules: own.rules, bans: own.bans, unbans: own.unbans, restricted: own.restricted })
        .toEqual({ id, rules: sim.ruleset, bans: sim.banlist, unbans: sim.unbanlist, restricted: sim.restricted });
    }
    expect(compared).toBeGreaterThan(150);
  });
});
