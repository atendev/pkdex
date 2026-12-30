import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { dateOf, sortKeys, sourceAdapter, type Fetched } from '../pipeline/adapter';
import type { SourceCache } from '../pipeline/cache';
import { compareCodeUnits, sha256 } from '../pipeline/hash';
import { SHOWDOWN_REPO_URL } from './showdownSource';
import type { RandomBattleKind, RandomBattleRuleset } from '../../src/records.ts';

const execFileAsync = promisify(execFile);

/** The mods of real games that hold their own tiers, named as each format names them in `mod`. */
export const GAME_MODS = [
  'gen1stadium', 'gen3rs', 'gen3frlg', 'gen4pt', 'gen5bw1', 'gen6xy', 'gen7sm', 'gen7letsgo', 'gen8bdsp', 'gen8dlc1', 'gen9predlc', 'gen9dlc1', 'champions', 'championsregmb',
] as const;
export const GENERATION_MODS = ['gen1', 'gen2', 'gen3', 'gen4', 'gen5', 'gen6', 'gen7', 'gen8'] as const;
export const COMPETITIVE_MODS: readonly string[] = [...GENERATION_MODS, ...GAME_MODS];
/** Mods with tier rows that are left out on purpose: invented game modes, and the Legends games, whose rows state no tier. */
export const IGNORED_TIER_MODS: readonly string[] = ['gen8legends', 'gen9legends', 'gen9halloween', 'gen9touhoumons'];
/** The generations whose ability ratings differ through these mods. */
const ABILITY_MODS: readonly string[] = ['gen3', 'gen4', 'gen5', 'gen6', 'gen7', 'gen8'];

/** The random-battle files that are read, each named by its path under `data/random-battles/` without `.json`. */
export const RANDOM_BATTLE_SOURCES: readonly { file: string; ruleset: RandomBattleRuleset; kind: RandomBattleKind; cap?: true }[] = [
  { file: 'gen1/data', ruleset: '1', kind: 'singles' },
  ...(['2', '3', '4', '5', '6', '7', '8', '9'] as const).map(ruleset => ({ file: `gen${ruleset}/sets`, ruleset, kind: 'singles' as const })),
  { file: 'gen7letsgo/data', ruleset: 'gen7letsgo', kind: 'singles' },
  { file: 'gen8bdsp/data', ruleset: 'gen8bdsp', kind: 'singles' },
  { file: 'champions/sets', ruleset: 'champions', kind: 'singles' },
  { file: 'gen9/doubles-sets', ruleset: '9', kind: 'doubles' },
  { file: 'champions/doubles-sets', ruleset: 'champions', kind: 'doubles' },
  { file: 'gen9baby/sets', ruleset: '9', kind: 'little-cup' },
  { file: 'gen9ffa/sets', ruleset: '9', kind: 'free-for-all' },
  { file: 'champions/rrr-sets', ruleset: 'champions', kind: 'roster-ranch-rumble' },
  ...(['6', '7', '8', '9'] as const).map(ruleset => ({ file: `gen${ruleset}/factory-sets`, ruleset, kind: 'battle-factory' as const })),
  ...(['7', '8', '9'] as const).map(ruleset => ({ file: `gen${ruleset}/bss-factory-sets`, ruleset, kind: 'bss-factory' as const })),
  { file: 'gen9/1v1-factory-sets', ruleset: '9', kind: '1v1-factory' },
  { file: 'gen9/draft-factory-matchups', ruleset: '9', kind: 'draft-factory' },
  { file: 'gen9cap/sets', ruleset: '9', kind: 'singles', cap: true },
  { file: 'gen8/cap-1v1-sets', ruleset: '8', kind: '1v1-factory', cap: true },
];
/** Sets of invented game modes, left out on purpose. */
export const SKIPPED_RANDOM_BATTLE_FILES: readonly string[] = ['chatbats/random-sets', 'gen9halloween/random-sets', 'gen9mnmlimitedsupply/random-sets', 'gen9touhoumons/random-sets'];
export const randomBattlePath = (file: string) => `data/random-battles/${file}.json`;

export interface ShowdownCompetitive {
  commit: string;
  /** Date of the last commit that changed a tier, format or rating file, `YYYY-MM-DD`. */
  asOf: string;
  /** Date of the last commit that changed each random-battle file in `files`, by repository path. */
  randomBattleDates: Record<string, string>;
  /** Every `.json` file under `data/random-battles/`, read or not, named as in `RANDOM_BATTLE_SOURCES`. */
  randomBattleFiles: string[];
  /** Source text by repository path, in code unit order. */
  files: Record<string, string>;
  /** Every mod that has a `formats-data.ts`, read or not. */
  tierMods: string[];
}

/** The repository paths the competitive files are read from, out of every path the repository holds under `data/mods`. */
export function competitivePaths(modPaths: readonly string[]): string[] {
  const wanted = new Set([
    'config/formats.ts', 'data/rulesets.ts', 'data/formats-data.ts', 'data/abilities.ts',
    ...COMPETITIVE_MODS.flatMap(mod => [`data/mods/${mod}/scripts.ts`, `data/mods/${mod}/formats-data.ts`, `data/mods/${mod}/pokedex.ts`]),
    ...ABILITY_MODS.map(mod => `data/mods/${mod}/abilities.ts`),
  ]);
  const held = new Set(modPaths);
  return [...wanted].filter(path => !path.startsWith('data/mods/') || held.has(path)).sort(compareCodeUnits);
}

/** Reads Showdown at `ref` with git. Blobs are fetched one by one, so only the files named above are downloaded. */
export async function cloneShowdownCompetitive(ref = 'HEAD'): Promise<ShowdownCompetitive> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-showdown-'));
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', dir, ...args], { maxBuffer: 128 * 1024 * 1024 })).stdout;
    await git('init', '--quiet', '--bare');
    await git('remote', 'add', 'origin', SHOWDOWN_REPO_URL);
    await git('fetch', '--quiet', '--depth', '200', '--filter=blob:none', 'origin', ref);
    const commit = (await git('rev-parse', 'FETCH_HEAD')).trim();
    const modPaths = (await git('ls-tree', '-r', '--name-only', commit, '--', 'data/mods/')).split('\n').filter(Boolean);
    const paths = competitivePaths(modPaths);
    const randomBattleFiles = (await git('ls-tree', '-r', '--name-only', commit, '--', 'data/random-battles/')).split('\n')
      .flatMap(path => /^data\/random-battles\/(.+)\.json$/.exec(path)?.[1] ?? []).sort(compareCodeUnits);
    const present = new Set(randomBattleFiles.map(randomBattlePath));
    const setPaths = RANDOM_BATTLE_SOURCES.map(s => randomBattlePath(s.file)).filter(path => present.has(path)).sort(compareCodeUnits);
    const lastChange = async (...of: string[]) => {
      // A shallow boundary commit appears to add every file, so deepen until the last change is a real one.
      for (;;) {
        const [hash, date] = (await git('log', '-1', '--format=%H %cI', commit, '--', ...of)).trim().split(' ');
        const boundary = await readFile(join(dir, 'shallow'), 'utf8').catch(() => '');
        if (!boundary.includes(hash!)) return dateOf(new Date(date!).toISOString());
        await git('fetch', '--quiet', '--deepen', '1000', '--filter=blob:none', 'origin', ref);
      }
    };
    const asOf = await lastChange(...paths);
    const randomBattleDates: Record<string, string> = {};
    for (const path of setPaths) randomBattleDates[path] = await lastChange(path);
    const files: Record<string, string> = {};
    for (const path of [...paths, ...setPaths].sort(compareCodeUnits)) files[path] = await git('show', `${commit}:${path}`);
    const tierMods = modPaths.flatMap(path => /^data\/mods\/([^/]+)\/formats-data\.ts$/.exec(path)?.[1] ?? []).sort(compareCodeUnits);
    return { commit, asOf, randomBattleDates, randomBattleFiles, files, tierMods };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export async function fetchShowdownCompetitive(cache: SourceCache): Promise<Fetched<ShowdownCompetitive>> {
  const entry = await cache.get('showdownCompetitive', 'head', `git show ${SHOWDOWN_REPO_URL} HEAD`, null, async () => JSON.stringify(await cloneShowdownCompetitive()));
  return { value: JSON.parse(entry.body) as ShowdownCompetitive, fetchedAt: entry.fetchedAt };
}

/** The content hash of each file read, which `release check` compares with Showdown's latest. */
export const competitiveHashes = (value: Pick<ShowdownCompetitive, 'files'>): Record<string, string> =>
  sortKeys(Object.fromEntries(Object.entries(value.files).map(([path, body]) => [path, sha256(body)])));

export const showdownCompetitiveAdapter = sourceAdapter({
  refresh: 'showdownCompetitive',
  seed: 'rawShowdownCompetitive',
  fixture: 'showdownCompetitive',
  fetch: fetchShowdownCompetitive,
  check(value: ShowdownCompetitive) {
    for (const path of ['config/formats.ts', 'data/rulesets.ts', 'data/formats-data.ts', 'data/abilities.ts']) {
      if (!value.files[path]) throw new Error(`showdown at ${value.commit} has no ${path}`);
    }
  },
  record: ({ value, fetchedAt }: Fetched<ShowdownCompetitive>) => ({
    repo: SHOWDOWN_REPO_URL,
    commit: value.commit,
    asOf: value.asOf,
    fetched: dateOf(fetchedAt),
    files: competitiveHashes(value),
    tierMods: value.tierMods,
  }),
});
