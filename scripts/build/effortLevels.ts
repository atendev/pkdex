import type { BulbapediaData } from '../history/bulbapediaSource';
import type { EffortLevelExtract, GritExtract } from '../history/bulbapediaEffort';
import type { PkhexData } from '../history/pkhexSource';
import { EFFORT_LEVEL_SET_NAMES, EffortLevelRulesSchema } from '../schema/effortLevel.ts';

type EffortLevelRules = ReturnType<typeof EffortLevelRulesSchema.parse>;

/** The version groups of the effort level rules: Legends: Arceus is the only game with effort levels. */
const VERSION_GROUPS = ['legends-arceus'];

/**
 * Builds `effort-levels.json` from the Effort level and Grit pages of Bulbapedia (ticket 124). The pages are community-compiled, so what a higher tier states is checked
 * against it: PKHeX's `IGanbaru.cs` holds the multiplier of each level, the IV thresholds of the starting level and the highest level, and any difference fails the build.
 * The Grit items are on Bulbapedia only (PKHeX holds no item band), so their bands are cross-checked against the Grit page, the page's own second statement of them.
 * The build fails when the two pages state different bands, when an item is neither a shipped item nor a drop material (the Grit materials have an item ID and no item file, as in the drop record) or when a version group does not exist.
 */
export function buildEffortLevels(raw: BulbapediaData, pkhex: PkhexData, items: ReadonlySet<string>, versionGroups: ReadonlySet<string>, materials: ReadonlySet<string>): Record<string, EffortLevelRules> {
  const page = raw.extracts.effortLevel as EffortLevelExtract | undefined;
  const grit = raw.extracts.grit as GritExtract | undefined;
  if (!page) throw new Error('effort levels: the Effort level page was not read');
  if (!grit) throw new Error('effort levels: the Grit page was not read');
  const errors: string[] = [];
  if (JSON.stringify(page.grit) !== JSON.stringify(grit.grit)) errors.push('the Effort level page and the Grit page state different Grit bands');
  for (const band of page.grit) if (!items.has(band.item) && !materials.has(band.item)) errors.push(`${band.item}: neither a shipped item nor a drop material of tables/serebii-names.json`);
  for (const vg of VERSION_GROUPS) if (!versionGroups.has(vg)) errors.push(`unknown version group ${vg}`);
  const g = pkhex.ganbaru;
  if (JSON.stringify(page.multiplier) !== JSON.stringify(g.multiplier)) errors.push(`the multipliers differ from PKHeX: ${JSON.stringify(page.multiplier)} against ${JSON.stringify(g.multiplier)}`);
  if (JSON.stringify(page.initial) !== JSON.stringify(g.bias)) errors.push(`the starting levels by IV differ from PKHeX: ${JSON.stringify(page.initial)} against ${JSON.stringify(g.bias)}`);
  if (page.multiplier.length - 1 !== g.trueMax) errors.push(`the highest effort level is ${page.multiplier.length - 1}, PKHeX's TrueMax is ${g.trueMax}`);
  if (errors.length > 0) throw new Error(`effort levels:\n${errors.join('\n')}`);
  const id = 'legends-arceus' as const;
  return { [id]: EffortLevelRulesSchema.parse({ id, name: EFFORT_LEVEL_SET_NAMES[id], versionGroups: VERSION_GROUPS, initial: page.initial, grit: page.grit, multiplier: page.multiplier }) };
}
