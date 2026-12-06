import { toID } from '@pkmn/dex';
import { PKMN_MODS, type ModTable } from '../history/mods.ts';

/** Showdown's ID: lower case letters and digits only. Not the repo's hyphenated `toId`. */
const showdownId = (name: string): string => toID(name);

/** What one mod says about edges, by Showdown species ID: the `evos` a species keeps and the `prevo` a species has (`''` for none). */
export interface ModEdges {
  evos: Readonly<Record<string, readonly string[]>>;
  prevo: Readonly<Record<string, string>>;
}

/** The version groups whose mods prune evolution edges (spec 7). */
export const PRUNING_GROUPS: readonly string[] = ['lets-go-pikachu-lets-go-eevee', 'brilliant-diamond-shining-pearl', 'legends-arceus'];

function readEdges(table: ModTable | undefined): ModEdges {
  const evos: Record<string, string[]> = {};
  const prevo: Record<string, string> = {};
  for (const [id, entry] of Object.entries(table ?? {})) {
    if (Array.isArray(entry.evos)) evos[id] = (entry.evos as string[]).map(showdownId);
    if (typeof entry.prevo === 'string') prevo[id] = showdownId(entry.prevo);
  }
  return { evos, prevo };
}

/** Reads the pruning groups' mods from `@pkmn`. Their species table is `Species` in `@pkmn/mods` and `Pokedex` in `@pkmn/sim`. */
export function loadModPruning(): Readonly<Record<string, ModEdges>> {
  return Object.fromEntries(PRUNING_GROUPS.map(group => {
    const data = PKMN_MODS[group]?.data;
    if (!data) throw new Error(`no mod is registered for version group ${group}`);
    return [group, readEdges(data.Species ?? data.Pokedex)];
  }));
}

/** True when the mod drops the step: the earlier forme's `evos` lacks the later one, or the later forme's `prevo` is another forme. A forme the mod does not mention makes no claim. */
export function modDropsEdge(mod: ModEdges, from: string, to: string): boolean {
  const evos = mod.evos[from];
  if (evos !== undefined && !evos.includes(to)) return true;
  const prevo = mod.prevo[to];
  return prevo !== undefined && prevo !== from;
}
