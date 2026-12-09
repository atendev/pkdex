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
  return [...keys];
}

/** The side games' own-source fields from a built `version-groups.json`. Every other field of the universe comes from the generation. */
export function sideGameFields(versionGroups: Readonly<Record<string, { granularity: Readonly<Record<string, unknown>> }>>, documented: readonly string[] = documentedKeys()): SideGameFields {
  const universe = new Set<string>(documented);
  for (const record of Object.values(versionGroups)) for (const key of Object.keys(record.granularity)) universe.add(key);
  const games = SIDE_GAMES.map(group => {
    const record = versionGroups[group];
    if (!record) throw new Error(`side game ${group} is not in version-groups.json`);
    return { group, own: Object.keys(record.granularity).sort() };
  });
  return { universe: [...universe].sort(), games };
}

if (import.meta.main) {
  const data = process.argv[process.argv.indexOf('--data') + 1];
  if (!data || data.startsWith('--')) { console.error('usage: bun scripts/docs/sideGameFields.ts --data <build data dir>'); process.exit(1); }
  const root = ROOT;
  const groups = JSON.parse(readFileSync(`${data}/version-groups.json`, 'utf8')) as Parameters<typeof sideGameFields>[0];
  writeFileSync(`${root}/tables/side-game-fields.json`, `${JSON.stringify(sideGameFields(groups), null, 2)}\n`);
  console.log('wrote tables/side-game-fields.json');
}
