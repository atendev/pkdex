import type { VersionGroupId } from '../../src/records';
import type { EntityExtract, OldName, PocketRow } from './bulbapediaNames';
import { hasOverlayPlace, type GateGroup, type Rosters } from './entityGate';
import { marker } from './markers';

/** Groups with a bag or a game of their own, whose pockets no generation row speaks for. */
const OWN_BAG = new Set<string>(['colosseum', 'xd', 'lets-go-pikachu-lets-go-eevee', 'legends-arceus', 'legends-za', 'mega-dimension', 'champions']);

const ROSTER = { move: 'moves', ability: 'abilities', item: 'items' } as const;

/** The name of a generation: of the spans that cover it, the one that ends first. */
const nameOf = (names: readonly OldName[], generation: number): string | undefined =>
  names.filter(n => n.from <= generation && generation <= n.to).sort((a, b) => a.to - b.to)[0]?.name;

/** A group's pocket: the row that names it, else the generation's one row. */
function pocketOf(rows: readonly PocketRow[], group: VersionGroupId, generation: number): string | undefined {
  const own = rows.filter(r => r.generation === generation);
  const found = own.find(r => r.groups?.includes(group)) ?? own.find(r => r.groups === undefined);
  if (found) return found.pocket;
  return new Set(own.map(r => r.pocket)).size === 1 ? own[0]!.pocket : undefined;
}

interface Named {
  id: string;
  name: unknown;
  introducedIn?: unknown;
  pocket?: unknown;
  history?: object;
}

/** Adds `name`, and for items `pocket`, to each record's history where a group differs from the record. */
export function addNameHistory<R extends Named>(
  kind: keyof typeof ROSTER,
  records: Readonly<Record<string, R>>,
  extracts: readonly EntityExtract[],
  groups: Readonly<Record<string, GateGroup>>,
  presence: Rosters,
): Record<string, R> {
  const byId = new Map(extracts.map(e => [e.id, e]));
  return Object.fromEntries(Object.entries(records).map(([id, record]) => {
    const extract = byId.get(id);
    const old = (record.history ?? {}) as Record<string, Record<string, unknown>>;
    const history: Record<string, Record<string, unknown>> = {};
    for (const [group, { generation }] of Object.entries(groups)) {
      if (old[group]) history[group] = old[group];
      if (!hasOverlayPlace(record as { id: string; introducedIn?: number }, generation, presence[group as VersionGroupId]?.[ROSTER[kind]])) continue;
      const overlay: Record<string, unknown> = {};
      const name = extract && nameOf(extract.oldNames, generation);
      if (name !== undefined && name !== record.name) overlay.name = name;
      if (kind === 'item') {
        const pocket = OWN_BAG.has(group) ? undefined : extract ? pocketOf(extract.pockets, group as VersionGroupId, generation) : record.pocket;
        if (pocket === undefined) overlay.pocket = marker('no-source');
        else if (pocket !== record.pocket) overlay.pocket = pocket;
      }
      if (Object.keys(overlay).length === 0) continue;
      // `name` and `pocket` are the first history fields of their records, and `history:order` wants record order.
      history[group] = { ...overlay, ...history[group] };
    }
    return [id, Object.keys(history).length > 0 ? { ...record, history } : record];
  }));
}
