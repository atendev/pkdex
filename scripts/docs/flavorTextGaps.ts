import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { RELEASE_ORDER } from '../history/groups.ts';
import { ROOT } from './schema.ts';

const KINDS = ['moves', 'abilities', 'items'] as const;
type Kind = (typeof KINDS)[number];

interface Described { id: string; pocket?: string; flavorText?: readonly { versionGroups: readonly string[] }[] }

/** `tables/flavor-text-gaps.json`, written from a build. */
export interface FlavorTextGaps {
  /** Per version group, in release order: present records with no `flavorText` row for the group or its base game, and all present records. */
  games: ({ group: string } & Record<Kind, { missing: number; present: number }>)[];
  /** Records with no `flavorText` at all. */
  none: { moves: string[]; abilities: string[]; dynamaxCrystals: number; machines: number; items: string[] };
}

export function flavorTextGaps(
  groups: Readonly<Record<string, { expansionOf?: string }>>,
  presence: Readonly<Record<string, Partial<Record<Kind, { present?: readonly string[] }>>>>,
  records: Readonly<Record<Kind, readonly Described[]>>,
): FlavorTextGaps {
  const covered = Object.fromEntries(KINDS.map(kind => [kind, new Map(records[kind].map(r => [r.id, new Set(r.flavorText?.flatMap(row => row.versionGroups))]))])) as Record<Kind, Map<string, Set<string>>>;
  const order: readonly string[] = RELEASE_ORDER;
  const games = Object.keys(groups).sort((a, b) => order.indexOf(a) - order.indexOf(b)).map(group => {
    const base = groups[group]!.expansionOf;
    const count = (kind: Kind) => {
      const present = presence[group]?.[kind]?.present ?? [];
      const missing = present.filter(id => {
        const own = covered[kind].get(id);
        return !own?.has(group) && !(base !== undefined && own?.has(base));
      }).length;
      return { missing, present: present.length };
    };
    return { group, moves: count('moves'), abilities: count('abilities'), items: count('items') };
  });
  const without = (kind: Kind) => records[kind].filter(r => !r.flavorText).sort((a, b) => (a.id < b.id ? -1 : 1));
  const items = without('items');
  const isCrystal = (r: Described) => r.id.startsWith('dynamax-crystal-');
  return {
    games,
    none: {
      moves: without('moves').map(r => r.id),
      abilities: without('abilities').map(r => r.id),
      dynamaxCrystals: items.filter(isCrystal).length,
      machines: items.filter(r => r.pocket === 'machines').length,
      items: items.filter(r => !isCrystal(r) && r.pocket !== 'machines').map(r => r.id),
    },
  };
}

if (import.meta.main) {
  const data = process.argv[process.argv.indexOf('--data') + 1];
  if (!process.argv.includes('--data') || !data) { console.error('usage: bun scripts/docs/flavorTextGaps.ts --data <build data dir>'); process.exit(1); }
  const read = <T>(path: string) => JSON.parse(readFileSync(`${data}/${path}`, 'utf8')) as T;
  const all = (dir: string) => readdirSync(`${data}/${dir}`).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => read<Described>(`${dir}/${f}`));
  const groups = read<Record<string, { expansionOf?: string }>>('version-groups.json');
  const presence = Object.fromEntries(Object.keys(groups).map(g => [g, read<Partial<Record<Kind, { present?: string[] }>>>(`presence/${g}.json`)]));
  const table = flavorTextGaps(groups, presence, { moves: all('moves'), abilities: all('abilities'), items: all('items') });
  writeFileSync(`${ROOT}/tables/flavor-text-gaps.json`, `${JSON.stringify(table, null, 2)}\n`);
  console.log('wrote tables/flavor-text-gaps.json');
}
