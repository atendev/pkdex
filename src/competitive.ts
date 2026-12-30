import type { Core } from './core.js';
import type { CompetitiveNamespace, RandomBattles } from './dex.js';
import type { RandomBattleDraftIndex, RandomBattleDraftFile } from './records.js';
import { badArgument } from './errors.js';
import { checkKeys } from './options.js';

const PLAIN_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The random-battle files under `dir`, read only by this call. A file split into parts is returned whole. */
export function buildRandomBattles(core: Core, call: string, dir: string): RandomBattles {
  return (async (ruleset: string, kind: string, options?: { signal?: AbortSignal }) => {
    checkKeys(call, options, ['signal'], 'Random-battle sets are not split by version group, so a view has no random-battle calls.');
    if (typeof ruleset !== 'string' || typeof kind !== 'string') throw badArgument(`${call}: a ruleset and a kind must be strings`);
    // An unknown ruleset or kind gives `undefined`, and only a plain name may become part of a path.
    if (!PLAIN_NAME.test(ruleset) || !PLAIN_NAME.test(kind)) return undefined;
    const path = `${dir}/${ruleset}/${kind}`;
    return core.shared(options?.signal, path, async () => {
      if (kind !== 'draft-factory') return core.loader.maybe(`${path}.json`);
      const index = await core.loader.maybe<RandomBattleDraftIndex>(`${path}/index.json`);
      if (index === undefined) return undefined;
      const { parts, ...head } = index;
      const read = await Promise.all(parts.map((_, i) => core.loader.need<RandomBattleDraftFile>(`${path}/${i + 1}.json`)));
      return { ...head, matchups: read.flatMap(part => part.matchups) };
    });
  }) as RandomBattles;
}

/** `competitive/`, read only by these calls. */
export function buildCompetitive(core: Core): CompetitiveNamespace {
  const hint = 'Tiers and formats are not split by version group, so a view has no competitive calls.';
  const file = <T>(call: string, path: string, options?: { signal?: AbortSignal }) => {
    checkKeys(`competitive.${call}`, options, ['signal'], hint);
    return core.shared(options?.signal, `competitive:${path}`, () => core.loader.need<T>(path));
  };
  return {
    randomBattles: buildRandomBattles(core, 'competitive.randomBattles', 'competitive/random-battles'),
    async tiers(ruleset, options) {
      checkKeys('competitive.tiers', options, ['signal'], hint);
      if (typeof ruleset !== 'string') throw badArgument('competitive.tiers: a ruleset must be a string');
      // An unknown ruleset gives `undefined`, and only a plain name may become part of a path.
      if (!/^[a-z0-9]+$/.test(ruleset)) return undefined;
      return core.shared(options?.signal, `competitive:${ruleset}`, () => core.loader.maybe(`competitive/tiers/${ruleset}.json`)) as never;
    },
    formats: async options => file('formats', 'competitive/formats.json', options) as never,
    abilityRatings: async options => file('abilityRatings', 'competitive/ability-ratings.json', options) as never,
  };
}
