import type { Core } from './core.js';
import type { CompetitiveNamespace } from './dex.js';
import { badArgument } from './errors.js';
import { checkKeys } from './options.js';

/** `competitive/`, read only by these calls. */
export function buildCompetitive(core: Core): CompetitiveNamespace {
  const hint = 'Tiers and formats are not split by version group, so a view has no competitive calls.';
  const file = <T>(call: string, path: string, options?: { signal?: AbortSignal }) => {
    checkKeys(`competitive.${call}`, options, ['signal'], hint);
    return core.shared(options?.signal, `competitive:${path}`, () => core.loader.need<T>(path));
  };
  return {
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
