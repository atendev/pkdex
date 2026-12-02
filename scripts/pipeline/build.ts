import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { SourceCache, type CacheMode } from './cache';
import type { CliOptions } from './cli';
import { checkCore } from '../checks/core';
import { checkEvolutions } from '../checks/evolutions';
import { checkGolden } from '../checks/golden';
import { checkTags } from '../checks/tags';
import type { Absence, FormResolutionCounts } from '../build/species';
import { beginExceptionSession, endExceptionSession, loadAllExceptions, type ExceptionSet } from './exceptions';
import { createGraphqlClient, type GraphqlClient } from './graphql';
import { checkPkmnLockfile, type PkmnVersions } from './lockfile';
import {
  buildBuildManifest, buildSourceManifest, MANIFESTS_DIR, readBuildManifest, serializeManifest, writeManifests,
  type SourceManifest,
} from './manifest';
import { countDeltas, readCommit, REPORT_DIR, writeReport, type BuildReport, type Finding } from './report';
import { neededSeeds, planSteps, runSteps, type DataBag, type Step } from './runner';
import { type FetchDeps, type FetchedSources, type SpriteTree } from './sources';
import { EMPTY_ALLOWED, OUTPUT_FILES, SEEDS, SEED_NAMES, STEPS, type SeedDef } from './steps';
import { cleanStale, serializeJson, writeStaged, type OutputFile } from './writer';

export interface BuildEnv {
  /** Repository root. Relative defaults resolve against it. */
  root: string;
  steps?: readonly Step[];
  seeds?: Readonly<Record<string, SeedDef>>;
  outputFiles?: Readonly<Record<string, string>>;
  client?: GraphqlClient;
  fetchSpriteTree?: () => Promise<SpriteTree>;
  /** Skips the @pkmn lockfile check. Tests only. */
  skipLockfile?: boolean;
  log?: (line: string) => void;
}

export interface BuildResult {
  status: 'passed' | 'failed' | 'inspected';
  report: BuildReport;
  /** Outputs printed by `--only`. */
  inspected?: DataBag;
  written: boolean;
  sourceManifest?: SourceManifest;
}

const cacheModeOf = (cli: CliOptions): CacheMode => (cli.offline ? 'offline' : cli.refresh ? 'refresh' : 'default');

const entityCount = (value: unknown): number =>
  Array.isArray(value) ? value.length : Object.keys(value as Record<string, unknown>).length;

/** The schema-less gate: every output exists and is non-empty, and every fetched source is non-empty. */
export function stubValidate(
  data: ReadonlyMap<string, unknown>,
  outputFiles: Readonly<Record<string, string>>,
  fetched: FetchedSources,
  exceptions: readonly ExceptionSet[],
  goldenDir?: string,
): Finding[] {
  const findings: Finding[] = [];
  for (const set of exceptions) {
    for (const message of set.errors) findings.push({ severity: 'error', check: `exceptions:${set.check}`, message });
  }
  for (const name of Object.keys(outputFiles).sort()) {
    const value = data.get(name);
    if (value === undefined) findings.push({ severity: 'error', check: 'outputs', message: `Output "${name}" was not produced` });
    else if (entityCount(value) === 0 && !EMPTY_ALLOWED.has(name)) findings.push({ severity: 'error', check: 'outputs', message: `Output "${name}" is empty` });
  }
  if (data.has('species') && data.has('formes')) {
    findings.push(...checkCore({
      species: data.get('species') as never,
      formes: data.get('formes') as never,
      types: data.get('types') as never,
      natures: data.get('natures') as never,
      moves: data.get('moves') as never,
      abilities: data.get('abilities') as never,
      absences: (data.get('coreAbsences') ?? []) as Absence[],
      notes: (data.get('coreNotes') ?? []) as string[],
      formResolution: data.get('formResolution') as FormResolutionCounts,
      exceptions,
    }));
    findings.push(...checkTags(data.get('species') as never, exceptions.find(set => set.check === 'tags')));
    if (goldenDir !== undefined) findings.push(...checkGolden(data, goldenDir));
  }
  // A step reports its own checks through an output named `<something>Findings`.
  for (const [name, value] of [...data].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (name.endsWith('Findings') && Array.isArray(value)) findings.push(...(value as Finding[]));
  }
  if (data.has('evolutions') && data.has('formes') && data.has('species')) {
    const setOf = (check: string) => exceptions.find(set => set.check === check);
    for (const message of checkEvolutions({
      chains: data.get('evolutions') as never,
      species: data.get('species') as never,
      formes: data.get('formes') as never,
      currentMethodExceptions: setOf('evolution-current-method'),
      prevoExceptions: setOf('evolution-prevo'),
    })) findings.push({ severity: 'error', check: 'evolutions', message });
  }
  for (const [id, result] of Object.entries(fetched.paged)) {
    if (result.rows.length === 0) findings.push({ severity: 'error', check: 'sources', message: `Source "${id}" returned no rows` });
  }
  return findings;
}

/**
 * Runs the four stages in order: fetch, transform, validate, write. Always writes a report,
 * failed runs included. With `--only` it runs one step and its dependencies and never writes.
 */
export async function runBuild(cli: CliOptions, env: BuildEnv): Promise<BuildResult> {
  const say = env.log ?? (line => console.log(line));
  const steps = env.steps ?? STEPS;
  const seeds = env.seeds ?? SEEDS;
  const outputFiles = env.outputFiles ?? OUTPUT_FILES;
  const outDir = resolve(env.root, cli.out ?? 'data');
  const manifestsDir = cli.manifests
    ? resolve(env.root, cli.manifests)
    : cli.out ? `${outDir}.manifests` : join(env.root, MANIFESTS_DIR);
  const cache = new SourceCache({
    dir: resolve(env.root, cli.cache ?? '.cache/sources'),
    mode: cacheModeOf(cli),
    refreshSources: new Set(cli.refreshSources),
  });

  const startedAt = new Date();
  beginExceptionSession();
  const report: BuildReport = {
    status: 'failed',
    startedAt: startedAt.toISOString(),
    durationMs: 0,
    commit: await readCommit(env.root),
    cacheMode: cache.mode,
    cache: cache.stats,
    steps: [],
    findings: [],
    staleExceptions: [],
    countDeltas: [],
    notes: [],
  };
  let result: BuildResult = { status: 'failed', report, written: false };

  try {
    const plan = planSteps(steps, new Set(Object.keys(seeds)), cli.only);

    say('▸ Fetch');
    const pkmn: PkmnVersions = env.skipLockfile ? {} : await checkPkmnLockfile(env.root);
    const deps: FetchDeps = { client: env.client ?? createGraphqlClient(), cache, fetchSpriteTree: env.fetchSpriteTree };
    const fetched: FetchedSources = { paged: {} };
    const seedValues: DataBag = {};
    const wanted = cli.only ? neededSeeds(plan, new Set(Object.keys(seeds))) : Object.keys(seeds).sort();
    for (const name of wanted) {
      say(`  · ${name}`);
      seedValues[name] = await seeds[name]!.fetch(deps, fetched);
    }

    say('▸ Transform');
    const { data, timings } = await runSteps(steps, seedValues, {
      only: cli.only,
      seedNames: Object.keys(seeds),
      onStep: t => say(`  · ${t.step} (${t.ms}ms)`),
    });
    report.steps = timings;

    if (cli.only) {
      const inspected: DataBag = {};
      for (const step of plan.filter(s => s.name === cli.only)) {
        for (const output of step.outputs) inspected[output] = data.get(output);
      }
      report.status = 'passed';
      report.notes.push(`--only ${cli.only}: nothing was written`);
      return (result = { status: 'inspected', report, inspected, written: false });
    }

    say('▸ Validate');
    const exceptions = await loadAllExceptions(join(env.root, 'exceptions'));
    report.findings = stubValidate(data, outputFiles, fetched, exceptions, join(env.root, 'tests/golden'));
    for (const set of exceptions) {
      for (const entry of set.stale()) report.staleExceptions.push({ check: set.check, ...entry });
    }
    const sourceManifest = buildSourceManifest(pkmn, fetched);
    // A step adds counts to the manifest through `countExtras`, and names the ones whose change needs a look through `reviewOnChange`.
    const extras = (data.get('countExtras') ?? {}) as Record<string, number>;
    const entities = { ...Object.fromEntries(Object.keys(outputFiles).map(name => [name, entityCount(data.get(name))])), ...extras };
    const previous = await readBuildManifest(manifestsDir);
    for (const key of [...((data.get('reviewOnChange') ?? []) as string[])].sort()) {
      const before = previous?.entities[key];
      if (before !== undefined && before !== entities[key]) report.findings.push({ severity: 'report', check: 'count-review', message: `${key} changed from ${before} to ${entities[key]}, so review it` });
    }
    report.countDeltas = countDeltas(previous?.entities ?? null, entities);
    if (!previous) report.notes.push('No previous build manifest, so the shrink check was skipped.');
    report.notes.push('Stub gate only: schema validation and the shrink check arrive with the validation-gate ticket.');

    if (report.findings.some(f => f.severity === 'error')) {
      await cleanStale(outDir);
      throw new Error(`Validation failed with ${report.findings.filter(f => f.severity === 'error').length} error(s). See the build report.`);
    }

    say('▸ Write');
    const files: OutputFile[] = Object.entries(outputFiles)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .flatMap(([name, file]) => file.endsWith('/')
        ? Object.entries(data.get(name) as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, value]) => ({ path: `${file}${id}.json`, content: serializeJson(value) }))
        : [{ path: file, content: serializeJson(data.get(name)) }]);
    const written = await writeStaged(outDir, files);
    const crossCheck = data.get('learnsetCrossCheck');
    if (typeof crossCheck === 'string') {
      await mkdir(join(env.root, REPORT_DIR), { recursive: true });
      await writeFile(join(env.root, REPORT_DIR, 'learnset-cross-check.md'), crossCheck);
    }
    const sourceText = serializeManifest(sourceManifest);
    await writeManifests(manifestsDir, sourceText, serializeManifest(buildBuildManifest(sourceText, entities, written)));
    say(`  wrote ${written.length} files to ${outDir}`);

    report.status = 'passed';
    return (result = { status: 'passed', report, written: true, sourceManifest });
  } catch (err) {
    report.findings.push({ severity: 'error', check: 'build', message: err instanceof Error ? err.message : String(err) });
    report.status = 'failed';
    throw err;
  } finally {
    endExceptionSession();
    report.durationMs = Date.now() - startedAt.getTime();
    report.cache = { ...cache.stats };
    await writeReport(report, join(env.root, REPORT_DIR));
  }
}
