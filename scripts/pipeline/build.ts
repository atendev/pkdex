import { historyCounts } from '../checks/history';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { SourceCache, type CacheMode } from './cache';
import type { CliOptions } from './cli';
import { entityCount, validate } from '../checks/gate';
import type { SchemaBinding } from '../checks/schema';
import { STRICT_STALE } from '../checks/stale';
import { beginExceptionSession, endExceptionSession, loadAllExceptions } from './exceptions';
import { createGraphqlClient, type GraphqlClient } from './graphql';
import { checkPkmnLockfile, type PkmnVersions } from './lockfile';
import {
  buildBuildManifest, buildSourceManifest, MANIFESTS_DIR, readBuildManifest, serializeManifest, writeManifests,
  type SourceManifest,
} from './manifest';
import { applyManualFill, loadManualFill, MANUAL_FILL_FILE } from './manualFill';
import { collectHistory } from './historyReport';
import { collectMissing } from './missingValues';
import { countDeltas, readCommit, REPORT_DIR, writeReport, type BuildReport, type Finding } from './report';
import { neededSeeds, planSteps, runSteps, type DataBag, type Step } from './runner';
import { type FetchDeps, type FetchedSources, type SpriteTree } from './sources';
import type { ShowdownMod } from '../history/showdownSource';
import type { PkhexData } from '../history/pkhexSource';
import type { PkhexWildData } from '../history/pkhexWildSource';
import type { PretData } from '../history/pretSource';
import type { AlmarsData } from '../history/almarsSource';
import type { SerebiiData } from '../history/serebiiSource';
import type { BulbapediaData } from '../history/bulbapediaSource';
import type { XdCodeData } from '../history/xdCodeSource';
import type { ZaTextportData } from '../history/zaTextportSource';
import { EMPTY_ALLOWED, OUTPUT_FILES, SEEDS, SEED_NAMES, STEPS, type SeedDef } from './steps';
import { buildLayout, type LayoutMeta } from './layout';
import { readRenames, RENAMES_FILE } from './renames';
import { checkNotices } from '../checks/output';
import { writeGolden } from '../checks/golden';
import { cleanStale, serializeJson, writeStaged, type OutputFile } from './writer';

export interface BuildEnv {
  /** Repository root. Relative defaults resolve against it. */
  root: string;
  steps?: readonly Step[];
  seeds?: Readonly<Record<string, SeedDef>>;
  outputFiles?: Readonly<Record<string, string>>;
  client?: GraphqlClient;
  fetchSpriteTree?: () => Promise<SpriteTree>;
  fetchShowdownMod?: () => Promise<ShowdownMod>;
  fetchZaTextport?: () => Promise<ZaTextportData>;
  fetchPkhex?: () => Promise<PkhexData>;
  fetchPkhexWild?: () => Promise<PkhexWildData>;
  fetchXdCode?: () => Promise<XdCodeData>;
  fetchAlmars?: () => Promise<AlmarsData>;
  fetchSerebii?: () => Promise<SerebiiData>;
  fetchBulbapedia?: () => Promise<BulbapediaData>;
  fetchPret?: () => Promise<PretData>;
  /** Output schemas for the gate. Defaults to the entity schemas. Tests with stand-in steps pass `{}`. */
  schemas?: Readonly<Record<string, SchemaBinding>>;
  /** Skips the @pkmn lockfile check. Tests only. */
  skipLockfile?: boolean;
  /** Curated renames file. Defaults to `curated/renames.json` under `root`. */
  renamesFile?: string;
  /** Where the build reports go. Defaults to `.cache/reports` under the root. */
  reportDir?: string;
  /** Release inputs for `meta.json`. Defaults: package version, the current `schemaVersion`, and the PokeAPI snapshot date as `generatedAt`. */
  release?: { schemaVersion?: number; dataVersion?: string; generatedAt?: string };
  /** Rewrites the listed golden records from the build before the gate runs (`bun run golden --write`). */
  writeGolden?: boolean;
  log?: (line: string) => void;
}

/** Bumped on every breaking change to paths, file shapes or field meanings (spec 16.1). */
export const SCHEMA_VERSION = 2;

export interface BuildResult {
  status: 'passed' | 'failed' | 'inspected';
  report: BuildReport;
  /** Outputs printed by `--only`. */
  inspected?: DataBag;
  written: boolean;
  sourceManifest?: SourceManifest;
}

const cacheModeOf = (cli: CliOptions): CacheMode => (cli.offline ? 'offline' : cli.refresh ? 'refresh' : 'default');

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
  const reportDir = env.reportDir ?? join(env.root, REPORT_DIR);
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
    const deps: FetchDeps = { client: env.client ?? createGraphqlClient(), cache, fetchSpriteTree: env.fetchSpriteTree, fetchShowdownMod: env.fetchShowdownMod, fetchZaTextport: env.fetchZaTextport, fetchPkhex: env.fetchPkhex, fetchPkhexWild: env.fetchPkhexWild, fetchXdCode: env.fetchXdCode, fetchPret: env.fetchPret, fetchAlmars: env.fetchAlmars, fetchSerebii: env.fetchSerebii, fetchBulbapedia: env.fetchBulbapedia };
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
    // Fills go in first, so the counts, the gate and the written files all see the filled data.
    const fill = await loadManualFill(join(env.root, MANUAL_FILL_FILE));
    const fillFindings: Finding[] = [...fill.errors.map(message => ({ severity: 'error' as const, check: 'manual-fill', message })), ...applyManualFill(data, fill.entries)];
    const exceptions = await loadAllExceptions(join(env.root, 'exceptions'));
    // A step adds counts to the manifest through `countExtras`, and names the ones whose change needs a look through `reviewOnChange`.
    const extras = { ...((data.get('countExtras') ?? {}) as Record<string, number>), ...((data.get('presenceCounts') ?? {}) as Record<string, number>), ...historyCounts(data) };
    const entities = { ...Object.fromEntries(Object.keys(outputFiles).map(name => [name, entityCount(data.get(name))])), ...extras };
    const previous = await readBuildManifest(manifestsDir);
    const gateInput = { data, outputFiles, emptyAllowed: EMPTY_ALLOWED, fetched, exceptions, schemas: env.schemas, entities, previous, allowShrink: cli.allowShrink };
    // A rewrite must not bless a broken build: the golden files change only when every check besides the golden check passes.
    if (env.writeGolden && fillFindings.length === 0 && !validate({ ...gateInput, goldenDir: undefined }).findings.some(f => f.severity === 'error')) {
      for (const id of writeGolden(data, join(env.root, 'tests/golden'))) say(`  golden ${id} rewritten`);
    }
    const gate = validate({ ...gateInput, goldenDir: join(env.root, 'tests/golden') });
    report.findings = [...fillFindings, ...gate.findings];
    report.missing = collectMissing(data);
    for (const set of exceptions) {
      if (set.check in STRICT_STALE) continue;
      for (const entry of set.stale()) report.staleExceptions.push({ check: set.check, ...entry });
    }
    const sourceManifest = buildSourceManifest(pkmn, fetched);
    for (const key of [...((data.get('reviewOnChange') ?? []) as string[])].sort()) {
      const before = previous?.entities[key];
      if (before !== undefined && before !== entities[key]) report.findings.push({ severity: 'report', check: 'count-review', message: `${key} changed from ${before} to ${entities[key]}, so review it` });
    }
    report.countDeltas = countDeltas(previous?.entities ?? null, entities);
    if (!previous) report.notes.push('No previous build manifest, so the shrink check was skipped.');
    if (cli.allowShrink) report.notes.push('--allow-shrink: the shrink check was waived for this run.');

    if (report.findings.some(f => f.severity === 'error')) {
      await cleanStale(outDir);
      throw new Error(`Validation failed with ${report.findings.filter(f => f.severity === 'error').length} error(s). See the build report.`);
    }

    say('▸ Write');
    let files: OutputFile[];
    if (env.outputFiles) {
      files = Object.entries(outputFiles)
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .flatMap(([name, file]) => file.endsWith('/')
          ? Object.entries((gate.parsed.get(name) ?? data.get(name)) as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, value]) => ({ path: `${file}${id}.json`, content: serializeJson(value) }))
          : [{ path: file, content: serializeJson(gate.parsed.get(name) ?? data.get(name)) }]);
    } else {
      const release = env.release ?? {};
      const meta: LayoutMeta = {
        schemaVersion: release.schemaVersion ?? SCHEMA_VERSION,
        dataVersion: release.dataVersion ?? (JSON.parse(await readFile(join(env.root, 'package.json'), 'utf-8')) as { version: string }).version,
        generatedAt: release.generatedAt ?? `${sourceManifest.pokeapi.fetched}T00:00:00.000Z`,
        sources: { pkmn: sourceManifest.pkmn as Record<string, string>, pokeapi: sourceManifest.pokeapi.fetched, ...(sourceManifest.sprites ? { sprites: sourceManifest.sprites.commit } : {}) },
        trust: sourceManifest.trust,
      };
      const renames = await readRenames(env.renamesFile ?? join(env.root, RENAMES_FILE));
      const layout = buildLayout({
        renames: renames.entries,
        get: name => gate.parsed.get(name) ?? data.get(name),
        meta,
        notices: { notice: await readFile(join(env.root, 'NOTICE'), 'utf-8'), licenseData: await readFile(join(env.root, 'LICENSE-DATA'), 'utf-8') },
      });
      layout.findings.push(...renames.errors.map(message => ({ severity: 'error' as const, check: 'renames', message })));
      report.findings.push(...layout.findings);
      report.layout = layout.stats;
      report.groupIndexBytes = layout.groupIndexBytes;
      if (layout.findings.some(f => f.severity === 'error')) {
        await cleanStale(outDir);
        throw new Error(`Layout failed with ${layout.findings.filter(f => f.severity === 'error').length} error(s). See the build report.`);
      }
      files = layout.files;
    }
    report.history = collectHistory(data, files);
    const written = await writeStaged(outDir, files);
    if (!env.outputFiles) {
      const noticeFindings = await checkNotices(env.root, outDir);
      if (noticeFindings.length > 0) {
        report.findings.push(...noticeFindings);
        throw new Error(noticeFindings[0]!.message);
      }
    }
    const crossCheck = data.get('learnsetCrossCheck');
    if (typeof crossCheck === 'string') {
      await mkdir(reportDir, { recursive: true });
      await writeFile(join(reportDir, 'learnset-cross-check.md'), crossCheck);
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
    await writeReport(report, reportDir);
  }
}
