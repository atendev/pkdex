import { sourceIds } from '../ids/sourceIds.ts';
import type { RawGameVersion } from '../pipeline/rawTypes.ts';
import { DLC_BASE } from '../presence/build.ts';
import { LEARN_METHODS, LEARN_METHOD_NAMES } from '../schema/learnset.ts';
import type { Generation, Mechanics, PresenceCoverage, VersionGroup } from '../schema/world.ts';

export interface PokedexCoverageEntry {
  status: VersionGroup['pokedexCoverage'];
  pokedexes: string[];
}

export interface VersionGroupBuildResult {
  versionGroups: Record<string, VersionGroup>;
  generations: Record<string, Generation>;
  learnMethods: Record<string, { id: (typeof LEARN_METHODS)[number]; name: string }>;
}

function mechanicsOf(mechanics: Readonly<Record<string, Mechanics>>, id: string): Mechanics {
  const row = mechanics[id];
  if (!row) throw new Error(`version group ${id} has no row in tables/mechanics.json`);
  return row;
}

function presenceCoverageOf(coverage: Readonly<Record<string, PresenceCoverage>>, id: string): PresenceCoverage {
  const row = coverage[id];
  if (!row) throw new Error(`version group ${id} has no row in tables/presence-coverage.json`);
  return row;
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];

/**
 * Builds `version-groups.json`, `generations.json` and `learn-methods.json` (spec 13.2).
 * Version groups come in PokeAPI group order. A group's region is set only when PokeAPI names exactly one.
 */
export function buildVersionGroups(
  rawGames: readonly RawGameVersion[],
  coverage: Readonly<Record<string, PokedexCoverageEntry>>,
  mechanics: Readonly<Record<string, Mechanics>>,
  presenceCoverage: Readonly<Record<string, PresenceCoverage>>,
): VersionGroupBuildResult {
  const sorted = [...rawGames].sort((a, b) => a.versiongroup.order - b.versiongroup.order || a.id - b.id);
  const groups = new Map<string, { order: number; generation: number; regions: Set<string>; games: { id: string; name: string }[] }>();
  for (const g of sorted) {
    const english = g.versionnames[0]?.name ?? g.name;
    const entry = groups.get(g.versiongroup.name)
      ?? { order: g.versiongroup.order, generation: g.versiongroup.generation.id, regions: new Set<string>(), games: [] };
    for (const r of g.versiongroup.versiongroupregions) entry.regions.add(r.region.name);
    entry.games.push({ id: g.name, name: english });
    groups.set(g.versiongroup.name, entry);
  }

  const versionGroups: Record<string, VersionGroup> = {};
  const byGeneration = new Map<number, string[]>();
  for (const [id, g] of groups) {
    const cover = coverage[id];
    versionGroups[id] = {
      id,
      name: g.games.map(x => x.name).join(' / '),
      sourceIds: sourceIds(undefined, id),
      generation: g.generation,
      ...(g.regions.size === 1 ? { region: [...g.regions][0]! } : {}),
      versions: g.games.map(x => x.id),
      ...(DLC_BASE[id] ? { expansionOf: DLC_BASE[id] } : {}),
      pokedexes: cover ? [...cover.pokedexes] : [],
      pokedexCoverage: cover?.status ?? 'not-in-sources',
      mechanics: mechanicsOf(mechanics, id),
      presenceCoverage: presenceCoverageOf(presenceCoverage, id),
      granularity: {},
    };
    byGeneration.set(g.generation, [...(byGeneration.get(g.generation) ?? []), id]);
  }

  const generations: Record<string, Generation> = {};
  for (const [id, list] of [...byGeneration].sort(([a], [b]) => a - b)) {
    generations[String(id)] = { id, name: `Generation ${ROMAN[id] ?? id}`, versionGroups: list };
  }
  const learnMethods = Object.fromEntries(LEARN_METHODS.map(id => [id, { id, name: LEARN_METHOD_NAMES[id] }]));
  return { versionGroups, generations, learnMethods };
}
