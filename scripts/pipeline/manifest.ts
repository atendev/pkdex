import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { dateOf, sortKeys } from './adapter';
import { adapterRecords, type AdapterRecords } from './adapters';
import { sha256 } from './hash';
import { trustFor } from './sourceTrust';
import type { PkmnVersions } from './lockfile';
import type { SourceTrust } from '../../src/records.ts';
import type { FetchedSources, PagedSourceId } from './sources';
import type { WrittenFile } from './writer';

export const MANIFESTS_DIR = 'manifests';
export const SOURCE_MANIFEST_FILE = 'source-manifest.json';
export const BUILD_MANIFEST_FILE = 'build-manifest.json';

export interface SourceManifest extends AdapterRecords {
  /** Installed @pkmn versions, verified against the lockfile. */
  pkmn: PkmnVersions;
  pokeapi: {
    /** Date of the newest PokeAPI fetch behind the cache, `YYYY-MM-DD`. */
    fetched: string;
    meta: { hash: string; deployDate: string } | null;
    queries: Record<string, { rows: number; contentHash: string }>;
  };
  champions: { package: string; version: string; released: string; note: string };
  /** The trust tier, update cadence and basis of each source above and of the tables pkdex curates (`pkdex`). Every source must have one, see `sourceTrust.ts`. */
  trust: Record<string, SourceTrust>;
}

/** The pinned `@pkmn/mods` release that carries the Champions mod. A new pin needs its date here. */
const CHAMPIONS = { package: '@pkmn/mods', version: '0.11.2', released: '2026-12-06' } as const;
const CHAMPIONS_NOTE = 'Champions is a live game, so its values are those of the mod on the release date. Its learnsets are PokeAPI rows first, then the mod\'s 9M rows as method train, then the species\' rows for a listed forme with neither.';

function championsEntry(pkmn: PkmnVersions): SourceManifest['champions'] {
  // Empty only when a test skips the lockfile check.
  const installed = pkmn[CHAMPIONS.package];
  if (installed !== undefined && installed !== CHAMPIONS.version) throw new Error(`the champions mod is dated for ${CHAMPIONS.package} ${CHAMPIONS.version}, but ${installed} is installed`);
  return { ...CHAMPIONS, note: CHAMPIONS_NOTE };
}

export interface BuildManifest {
  sourceManifest: { path: string; sha256: string };
  /** Record count per entity (top-level collection). */
  entities: Record<string, number>;
  /** Content hash per output file. */
  files: Record<string, string>;
  /** Showdown names whose tiers matched a forme, so a later build can tell when one stops matching. */
  competitiveMatched?: string[];
}

export function buildSourceManifest(pkmn: PkmnVersions, fetched: FetchedSources): SourceManifest {
  const queries: SourceManifest['pokeapi']['queries'] = {};
  let newest = '';
  for (const id of Object.keys(fetched.paged) as PagedSourceId[]) {
    const result = fetched.paged[id]!;
    queries[id] = { rows: result.count, contentHash: result.contentHash };
    if (result.fetchedAt > newest) newest = result.fetchedAt;
  }
  if (fetched.meta && fetched.meta.fetchedAt > newest) newest = fetched.meta.fetchedAt;
  const sources: Omit<SourceManifest, 'trust'> = {
    pkmn: sortKeys(pkmn),
    pokeapi: {
      fetched: newest ? dateOf(newest) : '',
      meta: fetched.meta ? { hash: fetched.meta.value.hash, deployDate: fetched.meta.value.deploy_date } : null,
      queries: sortKeys(queries),
    },
    ...adapterRecords(fetched),
    champions: championsEntry(pkmn),
  };
  return { ...sources, trust: trustFor(Object.keys(sources)) };
}

export const serializeManifest = (manifest: unknown): string => `${JSON.stringify(manifest, null, 2)}\n`;

export function buildBuildManifest(
  sourceManifestText: string,
  entities: Record<string, number>,
  files: readonly WrittenFile[],
  competitiveMatched?: string[],
): BuildManifest {
  return {
    sourceManifest: { path: SOURCE_MANIFEST_FILE, sha256: sha256(sourceManifestText) },
    entities: sortKeys(entities),
    files: Object.fromEntries(files.map(f => [f.path, f.sha256])),
    ...(competitiveMatched ? { competitiveMatched } : {}),
  };
}

export async function readBuildManifest(dir: string): Promise<BuildManifest | null> {
  try {
    return JSON.parse(await readFile(join(dir, BUILD_MANIFEST_FILE), 'utf-8')) as BuildManifest;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw err;
  }
}

export async function writeManifests(dir: string, sourceText: string, buildText: string): Promise<void> {
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, SOURCE_MANIFEST_FILE), sourceText, 'utf-8');
  await writeFile(join(dir, BUILD_MANIFEST_FILE), buildText, 'utf-8');
}
