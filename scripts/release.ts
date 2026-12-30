import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseAliases, parseRecords } from './docs/records';
import { cloneShowdownCompetitive, competitiveHashes } from './history/showdownCompetitiveSource';
import { PAGES } from './docs/schema';
import { SCHEMA_VERSION } from './pipeline/build';
import { POKEAPI_META_URL } from './pipeline/sources';
import { parseLockfileVersions } from './pipeline/lockfile';
import type { BuildManifest, SourceManifest } from './pipeline/manifest';
import { renderApiReport } from './api-report';
import { LEGACY_IDS_FILE, neverShipped, parseLegacyIds, parseRenames, RENAMES_FILE } from './pipeline/renames';
import { decideBump, type BumpInput, type Signals } from './release/bump';
import { breakingDeclared, renderDataPart, rollChangelog, versionSection } from './release/changelog';
import {
  collectIds, deriveFingerprint, diffApi, diffFiles, diffFingerprint, diffIds, fingerprintRecords,
  type Fingerprint, type IdLists, type Renames,
} from './release/diff';
import { flag, git, option, readJson, ROOT, serialize, setOutput, showAt, writeText } from './release/io';
import { buildArtifacts } from './release/artifacts';
import { pickBaseline } from './release/semver';
import { fetchCounts, lagMismatches, sourceChanges, stateOfManifest, type PastRun, thirdConsecutiveSkip } from './release/signals';

const OUT = 'release-out';
const FINGERPRINT = 'manifests/schema-fingerprint.json';
const IDS = 'manifests/ids.json';
const BUILD_MANIFEST = 'manifests/build-manifest.json';
const SOURCE_MANIFEST = 'manifests/source-manifest.json';
const API_REPORT = 'api/pkdex.d.ts';

interface IdsFile { ids: IdLists; renames: Renames }

/** The newest highest-semver `v*` tag whose commit holds a build manifest, or null. */
function findBaseline(override?: string): string | null {
  if (override) return override;
  const tags = (git(['tag', '--list', 'v*'], { allowFail: true }) ?? '').split('\n').filter(Boolean);
  return pickBaseline(tags.map(tag => ({ tag, hasManifest: showAt(tag, BUILD_MANIFEST) !== null })));
}

function currentFingerprint(manifest: BuildManifest): Fingerprint {
  const path = join(ROOT, 'src/records.ts');
  const records = fingerprintRecords(parseRecords(path), parseAliases(path), PAGES.flatMap(p => (p.root ? [p.root] : [])));
  return deriveFingerprint(SCHEMA_VERSION, Object.keys(manifest.files), records);
}

function currentIds(manifest: BuildManifest): IdsFile {
  const paths = Object.keys(manifest.files);
  const ids = collectIds(paths, p => JSON.parse(readFileSync(join(ROOT, 'data', p), 'utf8')));
  return { ids, renames: JSON.parse(readFileSync(join(ROOT, 'data/renames.json'), 'utf8')) as Renames };
}

function curatedRenameErrors(baseline: IdsFile | null): string[] {
  if (!existsSync(join(ROOT, RENAMES_FILE))) return [];
  const { entries, errors } = parseRenames(RENAMES_FILE, readJson(RENAMES_FILE));
  if (entries.length === 0) return errors;
  return [...errors, ...neverShipped(entries, parseLegacyIds(readJson(LEGACY_IDS_FILE)), baseline)];
}

async function liveSourceState() {
  const pkmn = parseLockfileVersions(readFileSync(join(ROOT, 'bun.lock'), 'utf8'));
  const meta = await fetch(POKEAPI_META_URL, { headers: { 'User-Agent': 'pkdex-data-build' } });
  if (!meta.ok) throw new Error(`PokeAPI meta: HTTP ${meta.status}`);
  const hash = ((await meta.json()) as { hash: string }).hash;
  const ls = spawnSync('git', ['ls-remote', 'https://github.com/PokeAPI/sprites', 'HEAD'], { encoding: 'utf8' });
  if (ls.status !== 0) throw new Error(`git ls-remote failed: ${ls.stderr.trim()}`);
  const showdownFiles = competitiveHashes(await cloneShowdownCompetitive());
  return { pkmn, pokeapiHash: hash, spritesCommit: ls.stdout.split(/\s/)[0] ?? null, showdownFiles };
}

async function cmdCheck(argv: string[]) {
  if (flag(argv, 'force')) { setOutput('build', true); console.log('force: the source check is skipped'); return; }
  const baseline = findBaseline(option(argv, 'baseline'));
  const text = baseline ? showAt(baseline, SOURCE_MANIFEST) : null;
  if (!baseline || !text) { setOutput('build', true); console.log('no baseline source manifest, so build'); return; }
  const changes = sourceChanges(stateOfManifest(JSON.parse(text) as SourceManifest), await liveSourceState());
  console.log(changes.length ? `source changes:\n${changes.map(c => `  ${c}`).join('\n')}` : 'no source change against the baseline');
  setOutput('build', changes.length > 0);
}

async function cmdLag(argv: string[]) {
  if (flag(argv, 'force')) { setOutput('lag', false); console.log('force: the lag check is skipped'); return; }
  const { rest, graphql } = await fetchCounts();
  const bad = lagMismatches(rest, graphql);
  for (const m of bad) console.log(`  ${m.resource}: REST ${m.rest}, GraphQL ${m.graphql}`);
  if (bad.length) console.log('PokeAPI GraphQL behind REST');
  setOutput('lag', bad.length > 0);
}

/** Reads the runs the CLI is given as JSON on stdin: `[{conclusion, lagSkipped}]`, newest first, earlier than this run. */
function cmdSkipStreak() {
  const past = JSON.parse(readFileSync(0, 'utf8')) as PastRun[];
  setOutput('open_issue', thirdConsecutiveSkip(past));
}

function cmdFingerprint(argv: string[]) {
  const manifest = readJson<BuildManifest>(BUILD_MANIFEST);
  const text = serialize(currentFingerprint(manifest));
  if (flag(argv, 'check')) {
    const stored = existsSync(join(ROOT, FINGERPRINT)) ? readFileSync(join(ROOT, FINGERPRINT), 'utf8') : null;
    if (stored === text) { console.log('schema fingerprint is current'); return; }
    console.error(`${FINGERPRINT} is ${stored === null ? 'missing' : 'stale'}. Run \`bun run release fingerprint\` and commit it.`);
    process.exit(1);
  }
  writeText(FINGERPRINT, text);
  console.log(`wrote ${FINGERPRINT}`);
}

function cmdPlan(argv: string[]) {
  const input = (option(argv, 'bump') ?? 'auto') as BumpInput;
  if (!['auto', 'patch', 'minor', 'major'].includes(input)) throw new Error(`bad --bump "${input}"`);
  const scheduled = flag(argv, 'scheduled');
  const baseline = findBaseline(option(argv, 'baseline'));
  const manifest = readJson<BuildManifest>(BUILD_MANIFEST);
  const source = readJson<SourceManifest>(SOURCE_MANIFEST);
  const pkg = readJson<{ version: string }>('package.json');
  const changelog = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8');
  const fingerprint = currentFingerprint(manifest);
  const ids = currentIds(manifest);
  const declared = breakingDeclared(changelog);

  let signals: Signals | null = null;
  let identical = false;
  let baseRenameIds: { ids: IdLists; renames: Renames } | null = null;
  let extra: Record<string, unknown> = {};
  let dataPart = renderDataPart({ sources: [], counts: manifest.entities, idsAdded: {}, idsRemoved: {}, renamed: [], changedFiles: {} });
  const notes: string[] = [];

  const baseManifestText = baseline ? showAt(baseline, BUILD_MANIFEST) : null;
  if (baseline && !baseManifestText) throw new Error(`baseline ${baseline} holds no ${BUILD_MANIFEST}`);
  if (baseline && baseManifestText) {
    const baseManifest = JSON.parse(baseManifestText) as BuildManifest;
    const baseFp = JSON.parse(showAt(baseline, FINGERPRINT) ?? 'null') as Fingerprint | null;
    const baseIds = JSON.parse(showAt(baseline, IDS) ?? 'null') as IdsFile | null;
    const baseApi = showAt(baseline, API_REPORT);
    const baseSource = JSON.parse(showAt(baseline, SOURCE_MANIFEST) ?? 'null') as SourceManifest | null;
    if (!baseFp || !baseIds || baseApi === null) throw new Error(`baseline ${baseline} lacks its fingerprint, ID list or API report`);
    baseRenameIds = baseIds;
    const idDiff = diffIds(baseIds.ids, ids.ids, baseIds.renames, ids.renames);
    const covered = new Set(Object.values(ids.renames).flatMap(t => Object.keys(t)));
    const files = diffFiles(baseManifest.files, manifest.files, covered);
    const fp = diffFingerprint(baseFp, fingerprint);
    const api = diffApi(baseApi, readFileSync(join(ROOT, API_REPORT), 'utf8'));
    identical = files.identical;
    signals = {
      schemaVersionChanged: baseFp.schemaVersion !== fingerprint.schemaVersion,
      fingerprintBreaking: fp.breaking, fingerprintAdditive: fp.additive,
      removedPaths: files.removedPaths,
      idRemovals: Object.entries(idDiff.unlisted).flatMap(([t, xs]) => xs.map(x => `${t}:${x}`)),
      renamesEntriesRemoved: idDiff.removedEntries.map(e => `${e.type}:${e.from}`),
      apiRemoved: api.removed, apiAdded: api.added,
      changelogBreakingSchema: declared.schema, changelogBreakingApi: declared.api,
    };
    const count = (r: Record<string, string[]>) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.length]));
    dataPart = renderDataPart({
      sources: [
        ...Object.keys({ ...baseSource?.pkmn, ...source.pkmn }).sort().map(n => ({ name: n, from: baseSource?.pkmn[n] ?? null, to: source.pkmn[n] ?? null })),
        { name: 'PokeAPI meta.hash', from: baseSource?.pokeapi.meta?.hash ?? null, to: source.pokeapi.meta?.hash ?? null },
        { name: 'PokeAPI/sprites', from: baseSource?.sprites?.commit ?? null, to: source.sprites?.commit ?? null },
        { name: 'Pokémon Showdown', from: baseSource?.showdownCompetitive?.commit ?? null, to: source.showdownCompetitive?.commit ?? null },
      ],
      counts: manifest.entities, idsAdded: count(idDiff.added), idsRemoved: count(idDiff.unlisted), renamed: idDiff.renamed, changedFiles: files.perType,
    });
    extra = { idDiff, files: { added: files.added.length, removed: files.removed.length, changed: files.changed.length, perType: files.perType }, fingerprint: fp, api: { removed: api.removed.length, added: api.added.length } };
  } else {
    notes.push('No baseline release, so the comparisons were skipped.');
  }

  const decision = decideBump({ current: pkg.version, input, scheduled, signals });
  const errors = [...decision.errors, ...curatedRenameErrors(baseRenameIds)];
  const release = !identical && errors.length === 0 && decision.stop === null;
  if (identical) notes.push('Every output file hash except meta.json and manifest.json equals the baseline, so there is no release.');
  const plan = { baseline, current: pkg.version, version: decision.version, bump: decision.bump, reasons: decision.reasons, errors, stop: decision.stop, release, identical, notes, signals, ...extra };

  if (!flag(argv, 'dry-run')) mkdirSync(join(ROOT, OUT), { recursive: true });
  if (!flag(argv, 'dry-run')) {
    writeFileSync(join(ROOT, OUT, 'plan.json'), serialize(plan));
    writeFileSync(join(ROOT, OUT, 'data-part.md'), dataPart);
  }
  console.log(serialize({ ...plan, signals: signals && Object.fromEntries(Object.entries(signals).map(([k, v]) => [k, Array.isArray(v) ? v.length : v])) }));
  setOutput('release', release);
  setOutput('version', decision.version ?? '');
  setOutput('stop', decision.stop !== null);
  if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
}

/** Writes the new version into package.json and rolls the changelog. Run after `plan`, before the second build. */
function cmdApply(argv: string[]) {
  const plan = readJson<{ release: boolean; version: string | null; reasons: string[] }>(`${OUT}/plan.json`);
  if (!plan.release || !plan.version) throw new Error('the plan has no release to apply');
  const dry = flag(argv, 'dry-run');
  const date = option(argv, 'date') ?? new Date().toISOString().slice(0, 10);
  const pkgText = readFileSync(join(ROOT, 'package.json'), 'utf8');
  const pkgNext = pkgText.replace(/("version":\s*")[^"]+(")/, `$1${plan.version}$2`);
  const logNext = rollChangelog(readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8'), plan.version, date, readFileSync(join(ROOT, OUT, 'data-part.md'), 'utf8'));
  if (dry) { console.log(`would set package.json version to ${plan.version} and roll CHANGELOG.md (${date})`); return; }
  writeText('package.json', pkgNext);
  writeText('CHANGELOG.md', logNext);
  writeFileSync(join(ROOT, OUT, 'release-notes.md'), `${versionSection(logNext, plan.version) ?? ''}\n`);
  writeFileSync(join(ROOT, OUT, 'changes.json'), serialize({ ...plan, date }));
  console.log(`package.json is ${plan.version}, CHANGELOG.md rolled`);
}

/** Rewrites the committed fingerprint, ID list and API report from the final tree. Run after the second build. */
function cmdSnapshot() {
  const manifest = readJson<BuildManifest>(BUILD_MANIFEST);
  writeText(FINGERPRINT, serialize(currentFingerprint(manifest)));
  writeText(IDS, serialize(currentIds(manifest)));
  writeText(API_REPORT, renderApiReport());
  console.log(`wrote ${FINGERPRINT}, ${IDS} and ${API_REPORT}`);
}

/** Compiles, packs and zips into the output directory: the recipe `ci.yml` and `release.yml` share. */
function cmdArtifacts(argv: string[]) {
  buildArtifacts(ROOT, OUT, { keepGenerated: flag(argv, 'keep-generated') });
}

const [command, ...rest] = process.argv.slice(2);
const commands: Record<string, (argv: string[]) => void | Promise<void>> = {
  check: cmdCheck, lag: cmdLag, 'skip-streak': cmdSkipStreak, fingerprint: cmdFingerprint, plan: cmdPlan, apply: cmdApply, snapshot: cmdSnapshot, artifacts: cmdArtifacts,
};
const run = command ? commands[command] : undefined;
if (!run) {
  console.error(`Usage: bun run release <${Object.keys(commands).join('|')}> [--force] [--baseline <ref>] [--bump auto|patch|minor|major] [--scheduled] [--dry-run] [--date YYYY-MM-DD] [--check] [--keep-generated]`);
  process.exit(2);
}
Promise.resolve(run(rest)).catch(err => { console.error(err instanceof Error ? err.message : err); process.exit(1); });
