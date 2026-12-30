/** Trigger signals and the checks around a scheduled run (spec 16.6). */

export interface SourceState {
  pkmn: Record<string, string>;
  pokeapiHash: string | null;
  spritesCommit: string | null;
  /** Content hash of each Showdown file the competitive data is read from. */
  showdownFiles: Record<string, string>;
}

export interface SourceManifestLike {
  pkmn: Record<string, string>;
  pokeapi: { meta: { hash: string } | null };
  sprites: { commit: string } | null;
  showdownCompetitive?: { files: Record<string, string> } | null;
}

export const stateOfManifest = (m: SourceManifestLike): SourceState => ({ pkmn: m.pkmn, pokeapiHash: m.pokeapi.meta?.hash ?? null, spritesCommit: m.sprites?.commit ?? null, showdownFiles: m.showdownCompetitive?.files ?? {} });

/** What differs between the baseline's source manifest and now. Empty means a scheduled run has nothing to build. */
export function sourceChanges(base: SourceState, now: SourceState): string[] {
  const out: string[] = [];
  for (const name of [...new Set([...Object.keys(base.pkmn), ...Object.keys(now.pkmn)])].sort()) {
    if (base.pkmn[name] !== now.pkmn[name]) out.push(`${name} ${base.pkmn[name] ?? 'none'} → ${now.pkmn[name] ?? 'none'}`);
  }
  if (base.pokeapiHash !== now.pokeapiHash) out.push(`PokeAPI meta.hash ${base.pokeapiHash ?? 'none'} → ${now.pokeapiHash ?? 'none'}`);
  if (base.spritesCommit !== now.spritesCommit) out.push(`PokeAPI/sprites HEAD ${base.spritesCommit ?? 'none'} → ${now.spritesCommit ?? 'none'}`);
  for (const path of [...new Set([...Object.keys(base.showdownFiles), ...Object.keys(now.showdownFiles)])].sort()) {
    if (base.showdownFiles[path] !== now.showdownFiles[path]) out.push(`Showdown ${path} changed`);
  }
  return out;
}

/** Resources whose REST list count must equal the GraphQL aggregate count before a build starts. */
export const LAG_RESOURCES = [
  { rest: 'pokemon', table: 'pokemon' },
  { rest: 'pokemon-species', table: 'pokemonspecies' },
  { rest: 'move', table: 'move' },
  { rest: 'item', table: 'item' },
  { rest: 'version-group', table: 'versiongroup' },
  { rest: 'location-area', table: 'locationarea' },
] as const;

export interface LagMismatch { resource: string; rest: number; graphql: number }

export function lagMismatches(rest: Record<string, number>, graphql: Record<string, number>): LagMismatch[] {
  return LAG_RESOURCES.filter(r => rest[r.rest] !== graphql[r.table]).map(r => ({ resource: r.rest, rest: rest[r.rest] ?? NaN, graphql: graphql[r.table] ?? NaN }));
}

export interface Fetcher { (url: string, init?: RequestInit): Promise<{ ok: boolean; status: number; json(): Promise<unknown> }> }

/** Reads the six REST list counts and six GraphQL aggregate counts. */
export async function fetchCounts(doFetch: Fetcher = fetch as unknown as Fetcher): Promise<{ rest: Record<string, number>; graphql: Record<string, number> }> {
  const headers = { 'User-Agent': 'pkdex-data-build' };
  const rest: Record<string, number> = {};
  for (const r of LAG_RESOURCES) {
    const res = await doFetch(`https://pokeapi.co/api/v2/${r.rest}/?limit=1`, { headers });
    if (!res.ok) throw new Error(`REST ${r.rest}: HTTP ${res.status}`);
    rest[r.rest] = ((await res.json()) as { count: number }).count;
  }
  const query = `query { ${LAG_RESOURCES.map(r => `${r.table}: ${r.table}_aggregate { aggregate { count } }`).join(' ')} }`;
  const res = await doFetch('https://graphql.pokeapi.co/v1beta2', { method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
  if (!res.ok) throw new Error(`GraphQL: HTTP ${res.status}`);
  const body = (await res.json()) as { data?: Record<string, { aggregate: { count: number } }>; errors?: { message: string }[] };
  if (!body.data) throw new Error(`GraphQL returned no data: ${body.errors?.map(e => e.message).join('; ') ?? 'unknown'}`);
  const graphql = Object.fromEntries(LAG_RESOURCES.map(r => [r.table, body.data![r.table]!.aggregate.count]));
  return { rest, graphql };
}

export interface PastRun { conclusion: string | null; lagSkipped: boolean }

/** True when this lag skip is the third in a row. `past` lists earlier scheduled runs newest first. */
export function thirdConsecutiveSkip(past: readonly PastRun[]): boolean {
  return past.length >= 2 && past.slice(0, 2).every(r => r.lagSkipped);
}
