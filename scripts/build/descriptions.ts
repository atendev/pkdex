import type { DescriptionText, VersionGroupId } from '../../src/records';
import type { GroupRoster } from '../../src/evolutionStatus';
import type { DescriptionKind, DescriptionRow } from '../history/bulbapediaText';
import { RELEASE_ORDER } from '../history/groups';
import type { RawEntityFlavorText } from '../pipeline/rawTypes';
import type { TextRedactions } from '../pipeline/redactions';
import { unwrap } from './lib/gameText';

export interface FlavorTextInput<R> {
  kind: DescriptionKind;
  records: Record<string, R>;
  rows: readonly RawEntityFlavorText[];
  /** Bulbapedia's copy of the game text, by record id. It fills only the groups PokeAPI has no text for. */
  bulbapedia: Readonly<Record<string, readonly DescriptionRow[]>>;
  groups: Readonly<Record<VersionGroupId, { generation: number; expansionOf?: VersionGroupId }>>;
  presence: Readonly<Record<VersionGroupId, GroupRoster | undefined>>;
  redactions: TextRedactions;
}

const ROSTER = { move: 'moves', ability: 'abilities', item: 'items' } as const;

/** Text the games or PokeAPI hold in place of a description: a placeholder, a dash, a move removed from the game or an unfilled variable. */
const isBroken = (text: string) => /^[\p{P}\p{S}\sー]*$/u.test(text) || /^N\/A$|^Dummy Data$|\[VAR\b|causes to appear|This move can[’']t be used\.(?!.*\btwice\b)/i.test(text);

const releaseIndex = (group: VersionGroupId): number => {
  const index = RELEASE_ORDER.indexOf(group);
  if (index < 0) throw new Error(`description: ${group} is not in the release order`);
  return index;
};

/** One row per different text, rows and their groups oldest first. */
function merge(byGroup: ReadonlyMap<VersionGroupId, string>): DescriptionText[] {
  const rows = new Map<string, VersionGroupId[]>();
  for (const [group, text] of [...byGroup].sort(([a], [b]) => releaseIndex(a) - releaseIndex(b))) {
    const groups = rows.get(text);
    if (groups) groups.push(group);
    else rows.set(text, [group]);
  }
  return [...rows].map(([text, versionGroups]) => ({ text, versionGroups }));
}

/** Gives each record its `flavorText`: PokeAPI's rows first, then Bulbapedia's for the groups PokeAPI leaves empty. A record with no text gets no field. */
export function addFlavorText<R extends { id: string; sourceIds: { pokeapi?: string } }>(input: FlavorTextInput<R>): Record<string, R & { flavorText?: DescriptionText[] }> {
  const { kind, records, groups, presence, redactions } = input;
  const bySource = new Map<string, Map<VersionGroupId, string>>();
  for (const row of input.rows) {
    const name = row[kind]!.name;
    const group = row.versiongroup.name;
    const text = unwrap(row.flavor_text);
    // Let's Go has no abilities, though PokeAPI has ability rows for it.
    if (isBroken(text) || (kind === 'ability' && group === 'lets-go-pikachu-lets-go-eevee')) continue;
    if (!(group in groups)) throw new Error(`description of ${kind} ${name}: ${group} is not a version group`);
    const found = bySource.get(name) ?? new Map<VersionGroupId, string>();
    bySource.set(name, found.set(group, text));
  }

  const unknown = Object.keys(input.bulbapedia).filter(id => !Object.hasOwn(records, id));
  if (unknown.length > 0) throw new Error(`Bulbapedia descriptions name no ${kind}: ${unknown.join(', ')}`);

  const texts = new Map<string, Map<VersionGroupId, string>>();
  for (const { id, sourceIds } of Object.values(records)) {
    const byGroup = new Map(bySource.get(sourceIds.pokeapi ?? ''));
    const fills = new Map<VersionGroupId, string>();
    const own = input.bulbapedia[id] ?? [];
    for (const { group, text } of own) if (group !== undefined) fills.set(group, text);
    for (const { generation, text } of own) {
      if (generation === undefined) continue;
      for (const [group, of] of Object.entries(groups)) {
        const listed = presence[group]?.[ROSTER[kind]]?.present?.includes(id);
        if (of.generation === generation && listed && !fills.has(group)) fills.set(group, text);
      }
    }
    // Base games first, so a DLC group knows whether its base game got text.
    for (const [group, text] of [...fills].sort(([a], [b]) => Number(!!groups[a]?.expansionOf) - Number(!!groups[b]?.expansionOf))) {
      const base = groups[group]?.expansionOf;
      if (!byGroup.has(group) && !(base !== undefined && byGroup.has(base)) && !isBroken(text)) byGroup.set(group, text);
    }
    if (byGroup.size > 0) texts.set(id, byGroup);
  }
  redactions.removeFlavorText(kind, texts);

  return Object.fromEntries(Object.entries(records).map(([id, record]) => {
    const found = texts.get(id);
    return [id, found ? { ...record, flavorText: merge(found) } : record];
  }));
}
