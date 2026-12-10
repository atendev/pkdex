import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SHOWDOWN_MOD_DIR, SHOWDOWN_REPO_URL } from '../history/showdownSource';
import { PKHEX_LICENSE_FILE } from '../history/pkhexSource';
import { XDCODE_LICENSE_FILE } from '../history/xdCodeSource';
import { ZA_TEXTPORT_LICENSE_FILE } from '../history/zaTextportSource';
import { sha256 } from './hash';
import { trustFor } from './sourceTrust';
import type { PkmnVersions } from './lockfile';
import type { SourceTrust } from '../../src/records.ts';
import type { FetchedSources, PagedSourceId } from './sources';
import type { WrittenFile } from './writer';

export const MANIFESTS_DIR = 'manifests';
export const SOURCE_MANIFEST_FILE = 'source-manifest.json';
export const BUILD_MANIFEST_FILE = 'build-manifest.json';

export interface SourceManifest {
  /** Installed @pkmn versions, verified against the lockfile. */
  pkmn: PkmnVersions;
  pokeapi: {
    /** Date of the newest PokeAPI fetch behind the cache, `YYYY-MM-DD`. */
    fetched: string;
    meta: { hash: string; deployDate: string } | null;
    queries: Record<string, { rows: number; contentHash: string }>;
  };
  sprites: { commit: string; files: number } | null;
  /** The upstream mod read at a pinned commit, with the content hash of each file. */
  showdown: { repo: string; commit: string; dir: string; fetched: string; files: Record<string, string> } | null;
  /** The Legends: Z-A datamine read at a pinned commit, with the content hash of each file read and of its licence. */
  zaTextport: { repo: string; commit: string; fetched: string; license: { spdx: string; file: string; sha256: string }; files: Record<string, string> } | null;
  /** The personal tables of PKHeX read at a pinned commit, with the content hash of each file read and of its licence. */
  pkhex: { repo: string; commit: string; fetched: string; license: { spdx: string; file: string; sha256: string }; files: Record<string, string> } | null;
  /** The wild encounter files of PKHeX read at the same pinned commit, with the content hash of each file read and of its licence. */
  pkhexWild: { repo: string; commit: string; fetched: string; license: { spdx: string; file: string; sha256: string }; files: Record<string, string> } | null;
  /** The XD tables of Pokemon-XD-Code read at a pinned commit, with the content hash of each file read and of its licence. */
  xdCode: { repo: string; commit: string; fetched: string; license: { spdx: string; file: string; sha256: string }; files: Record<string, string> } | null;
  /**
   * Five pret disassemblies read at pinned commits. None has a licence file, so the evidence is the hash of each README (which names no terms)
   * and of the files read: only numbers are kept.
   */
  pret: { fetched: string; license: { spdx: 'none'; note: string }; repos: Record<string, { repo: string; commit: string; readmeSha256: string; filesSha256: string }> } | null;
  /**
   * Almar's Guides' lists for Colosseum and XD, read as web pages on `retrieved`. A web page has no commit, so the pin is the SHA-256 of each page's extracted
   * numbers. The pages themselves are not kept. `terms` is what the site says about reading it, as found on `checked`.
   */
  almars: { site: string; retrieved: string; terms: { checked: string; url: string; finding: string }; pages: Record<string, string> } | null;
  /**
   * Serebii's Legends: Arceus move pages, read as web pages on `retrieved` (ticket 106). A web page has no commit, so the pin is the SHA-256 of each page's
   * extracted numbers. The pages themselves are not kept. `terms` is what the site says about reading it, as found on `checked`.
   */
  serebii: { site: string; retrieved: string; terms: { checked: string; url: string; finding: string }; pages: Record<string, string> } | null;
  champions: { package: string; version: string; released: string; note: string };
  /** The trust tier, update cadence and basis of each source above and of the tables pkdex curates (`pkdex`). Every source must have one, see `sourceTrust.ts`. */
  trust: Record<string, SourceTrust>;
}

/** What Almar's Guides says about being read by a program, as found by hand when the source was added (ADR 0005, 2026-12-10). */
const ALMARS_TERMS: NonNullable<SourceManifest['almars']>['terms'] = {
  checked: '2026-12-10',
  url: 'https://almarsguides.com/register/terms/',
  finding: 'robots.txt disallows only /MembersOnly/ and /Search/, and the terms forbid reproducing the site\'s design, layout, graphics and text but say nothing about reading it by program; pkdex keeps numbers only.',
};

/** What Serebii says about being read by a program, as found by hand when the source was added (ADR 0005, 2026-12-10, batch C). */
const SEREBII_TERMS: NonNullable<SourceManifest['serebii']>['terms'] = {
  checked: '2026-12-10',
  url: 'https://www.serebii.net/robots.txt',
  finding: 'robots.txt disallows only /hidden/ranch/ and /crossword/, and the site has no terms page (the footer is a copyright notice and the privacy page says nothing on automated reading); the user decided to keep it, numbers only.',
};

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
}

const sortKeys = <T>(record: Record<string, T>): Record<string, T> =>
  Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

const dateOf = (iso: string): string => iso.slice(0, 10);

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
    sprites: fetched.spriteTree
      ? { commit: fetched.spriteTree.value.commit, files: fetched.spriteTree.value.files.length }
      : null,
    showdown: fetched.showdown
      ? {
          repo: SHOWDOWN_REPO_URL,
          commit: fetched.showdown.value.commit,
          dir: SHOWDOWN_MOD_DIR,
          fetched: dateOf(fetched.showdown.fetchedAt),
          files: sortKeys(Object.fromEntries(Object.entries(fetched.showdown.value.files).map(([name, body]) => [name, sha256(body)]))),
        }
      : null,
    zaTextport: fetched.zaTextport
      ? {
          repo: fetched.zaTextport.value.repo,
          commit: fetched.zaTextport.value.commit,
          fetched: dateOf(fetched.zaTextport.fetchedAt),
          license: { spdx: 'MIT', file: ZA_TEXTPORT_LICENSE_FILE, sha256: fetched.zaTextport.value.files[ZA_TEXTPORT_LICENSE_FILE]! },
          files: sortKeys(Object.fromEntries(Object.entries(fetched.zaTextport.value.files).filter(([name]) => name !== ZA_TEXTPORT_LICENSE_FILE))),
        }
      : null,
    pkhex: fetched.pkhex
      ? {
          repo: fetched.pkhex.value.repo,
          commit: fetched.pkhex.value.commit,
          fetched: dateOf(fetched.pkhex.fetchedAt),
          license: { spdx: 'GPL-3.0-or-later', file: PKHEX_LICENSE_FILE, sha256: fetched.pkhex.value.files[PKHEX_LICENSE_FILE]! },
          files: sortKeys(Object.fromEntries(Object.entries(fetched.pkhex.value.files).filter(([name]) => name !== PKHEX_LICENSE_FILE))),
        }
      : null,
    pkhexWild: fetched.pkhexWild
      ? {
          repo: fetched.pkhexWild.value.repo,
          commit: fetched.pkhexWild.value.commit,
          fetched: dateOf(fetched.pkhexWild.fetchedAt),
          license: { spdx: 'GPL-3.0-or-later', file: PKHEX_LICENSE_FILE, sha256: fetched.pkhexWild.value.files[PKHEX_LICENSE_FILE]! },
          files: sortKeys(Object.fromEntries(Object.entries(fetched.pkhexWild.value.files).filter(([name]) => name !== PKHEX_LICENSE_FILE))),
        }
      : null,
    xdCode: fetched.xdCode
      ? {
          repo: fetched.xdCode.value.repo,
          commit: fetched.xdCode.value.commit,
          fetched: dateOf(fetched.xdCode.fetchedAt),
          license: { spdx: 'GPL-2.0', file: XDCODE_LICENSE_FILE, sha256: fetched.xdCode.value.files[XDCODE_LICENSE_FILE]! },
          files: sortKeys(Object.fromEntries(Object.entries(fetched.xdCode.value.files).filter(([name]) => name !== XDCODE_LICENSE_FILE))),
        }
      : null,
    pret: fetched.pret
      ? {
          fetched: dateOf(fetched.pret.fetchedAt),
          license: { spdx: 'none', note: 'No licence file in any of the five repositories at the pins. Only numeric facts are read.' },
          repos: sortKeys(Object.fromEntries(Object.entries(fetched.pret.value.repos).map(([name, r]) => [name, { repo: r.url, commit: r.commit, readmeSha256: r.readmeSha256, filesSha256: r.filesSha256 }]))),
        }
      : null,
    almars: fetched.almars
      ? {
          site: fetched.almars.value.site,
          retrieved: fetched.almars.value.retrieved,
          terms: ALMARS_TERMS,
          pages: sortKeys(fetched.almars.value.pages),
        }
      : null,
    serebii: fetched.serebii
      ? {
          site: fetched.serebii.value.site,
          retrieved: fetched.serebii.value.retrieved,
          terms: SEREBII_TERMS,
          pages: sortKeys(fetched.serebii.value.pages),
        }
      : null,
    champions: championsEntry(pkmn),
  };
  return { ...sources, trust: trustFor(Object.keys(sources)) };
}

export const serializeManifest = (manifest: unknown): string => `${JSON.stringify(manifest, null, 2)}\n`;

export function buildBuildManifest(
  sourceManifestText: string,
  entities: Record<string, number>,
  files: readonly WrittenFile[],
): BuildManifest {
  return {
    sourceManifest: { path: SOURCE_MANIFEST_FILE, sha256: sha256(sourceManifestText) },
    entities: sortKeys(entities),
    files: Object.fromEntries(files.map(f => [f.path, f.sha256])),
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
