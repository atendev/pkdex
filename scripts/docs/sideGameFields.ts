import { readFileSync, writeFileSync } from 'node:fs';
import { PRESENCE_KINDS } from '../schema/world.ts';
import { historyFields } from './historyPages.ts';
import { parseRecords } from './records.ts';
import type { SideGameFields } from './regions.ts';
import { PAGES, ROOT } from './schema.ts';

/** The version groups CONTEXT.md calls side games. Mega Dimension is a DLC group of Legends: Z-A and is left out. */
export const SIDE_GAMES: readonly string[] = [
  'colosseum', 'xd', 'lets-go-pikachu-lets-go-eevee', 'brilliant-diamond-shining-pearl', 'legends-arceus', 'legends-za', 'champions',
];

/** Every granularity key the schema pages document: each `@history` field as `<kind>.<field>`, and each presence kind. */
export function documentedKeys(): string[] {
  const all = parseRecords(`${ROOT}/src/records.ts`);
  const keys = new Set<string>(PRESENCE_KINDS.map(kind => `presence.${kind}`));
  for (const page of PAGES) {
    if (!page.root || !page.kind) continue;
    for (const { field } of historyFields(all, page.root)) keys.add(`${page.kind}.${field.name}`);
  }
  // The Move page is the standard move; a Shadow move's history fields share its kind.
  for (const { field } of historyFields(all, 'ShadowMove')) keys.add(`move.${field.name}`);
  return [...keys];
}

/** A group's `field` and `count` rows of the build report's `missing.counts`. */
export interface MissingCount { field: string; group: string; count: number }

/**
 * The side games' fields from a built `version-groups.json` and the build report's missing counts. A field is own when the group's `granularity` has it, missing when a record holds a missing marker
 * for it in the group (or, for a presence kind, when no source covers the kind), and inferred from the generation when it is neither.
 */
export function sideGameFields(
  versionGroups: Readonly<Record<string, { granularity: Readonly<Record<string, unknown>>; presenceCoverage?: Readonly<Record<string, string>> }>>,
  missingCounts: readonly MissingCount[],
  documented: readonly string[] = documentedKeys(),
): SideGameFields {
  const universe = new Set<string>(documented);
  for (const record of Object.values(versionGroups)) for (const key of Object.keys(record.granularity)) universe.add(key);
  const games = SIDE_GAMES.map(group => {
    const record = versionGroups[group];
    if (!record) throw new Error(`side game ${group} is not in version-groups.json`);
    const own = Object.keys(record.granularity).sort();
    const marked = new Set(missingCounts.filter(m => m.group === group && m.count > 0).map(m => m.field));
    for (const [kind, state] of Object.entries(record.presenceCoverage ?? {})) if (state === 'not-in-sources') marked.add(`presence.${kind}`);
    for (const key of marked) universe.add(key);
    return { group, own, missing: [...marked].filter(key => !own.includes(key)).sort() };
  });
  return { universe: [...universe].sort(), games };
}

if (import.meta.main) {
  const arg = (flag: string) => { const value = process.argv[process.argv.indexOf(flag) + 1]; return value && !value.startsWith('--') ? value : undefined; };
  const data = arg('--data');
  const report = arg('--report');
  if (!data || !report) { console.error('usage: bun scripts/docs/sideGameFields.ts --data <build data dir> --report <build report.json>'); process.exit(1); }
  const root = ROOT;
  const groups = JSON.parse(readFileSync(`${data}/version-groups.json`, 'utf8')) as Parameters<typeof sideGameFields>[0];
  const counts = (JSON.parse(readFileSync(report, 'utf8')) as { missing: { counts: MissingCount[] } }).missing.counts;
  writeFileSync(`${root}/tables/side-game-fields.json`, `${JSON.stringify(sideGameFields(groups, counts), null, 2)}\n`);
  console.log('wrote tables/side-game-fields.json');
}
