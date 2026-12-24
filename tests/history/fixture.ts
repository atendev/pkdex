import { buildMoveHistory, type MoveHistoryInput } from '../../scripts/history/moveOverlays';
import { settleMoves, type MoveSettled, type SettleMovesInput } from '../../scripts/history/settleMoves';
import { GranularityRecord } from '../../scripts/history/granularity';
import type { ZaTextport } from '../../scripts/history/zaTextport';
import type { SettledFields, Source } from '../../scripts/history/resolve';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { runBuild, type BuildResult } from '../../scripts/pipeline/build';
import { parseArgs } from '../../scripts/pipeline/cli';
import { FIXTURE_STEPS, fixtureSources } from '../../scripts/pipeline/fixtureSources';

/** The version groups the CI history fixture covers (spec 12.5), in `version-groups.json` order. */
export const CI_FIXTURE_GROUPS = [
  'red-blue', 'gold-silver', 'colosseum', 'xd', 'diamond-pearl', 'omega-ruby-alpha-sapphire',
  'sword-shield', 'brilliant-diamond-shining-pearl', 'scarlet-violet', 'champions',
] as const;

export interface HistoryFixture {
  /** The written data tree. */
  out: string;
  result: BuildResult;
  /** Parses one JSON file under the data tree. */
  read<T = unknown>(path: string): Promise<T>;
  /** Removes the scratch directory. */
  dispose(): Promise<void>;
}

/**
 * One full build of the real steps, the real gate and the history checks over the committed trimmed PokeAPI sources
 * and the real `@pkmn` sources. No network. Every history fact and history check in CI runs against this build.
 */
export async function buildHistoryFixture(): Promise<HistoryFixture> {
  const dir = await mkdtemp(join(tmpdir(), 'pkdex-history-fixture-'));
  const out = join(dir, 'out');
  const env = { root: resolve('.'), reportDir: join(dir, 'reports'), ...fixtureSources(), log: () => {}, steps: FIXTURE_STEPS };
  try {
    const result = await runBuild(parseArgs(['--out', out, '--cache', join(dir, 'cache')]), env);
    return {
      out,
      result,
      read: async path => JSON.parse(await readFile(join(out, path), 'utf-8')),
      dispose: () => rm(dir, { recursive: true, force: true }),
    };
  } catch (err) {
    await rm(dir, { recursive: true, force: true });
    throw err;
  }
}

export type PlainValues = Record<string, Record<string, Record<string, unknown>>>;

/** Plain values by entity and group, in the settled shape the history writers read. */
export const settled = (plain: PlainValues = {}, source: Source = '@pkmn'): Record<string, Record<string, SettledFields>> =>
  Object.fromEntries(Object.entries(plain).map(([id, groups]) => [id, Object.fromEntries(Object.entries(groups).map(([group, fields]) =>
    [group, Object.fromEntries(Object.entries(fields).map(([path, value]) => [path, { value, source }]))]))]));

export type MoveBuild = Omit<SettleMovesInput, 'groups' | 'effects'> & Omit<MoveHistoryInput, 'groups' | 'resolved' | 'zat'> & {
  groups: readonly string[];
  resolved?: ReturnType<typeof settled>;
  effects(id: string, versionGroup: string): Readonly<Record<string, unknown>> | undefined;
  zat?: ZaTextport;
  granularity?: GranularityRecord;
};

/** `buildMoveHistory` over what `settleMoves` makes of the layered values and the sources. */
export function buildMoves({ resolved, granularity = new GranularityRecord(), ...input }: MoveBuild) {
  const values = structuredClone(resolved ?? {}) as MoveSettled;
  settleMoves({ ...input, groups: input.groups.map(id => ({ id, generation: 9 })) }, values, granularity);
  return buildMoveHistory({ ...input, resolved: values });
}
