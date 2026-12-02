import { describe, expect, test } from 'bun:test';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { buildNatures } from '../../scripts/build/natures';
import { buildTypes } from '../../scripts/build/types';
import { checkGolden, GOLDEN_ENTITIES } from '../../scripts/checks/golden';
import { validate } from '../../scripts/checks/gate';
import { checkOutput } from '../../scripts/checks/output';
import { OUTPUT_SCHEMAS } from '../../scripts/checks/schema';
import { loadCrosswalk } from '../../scripts/ids/crosswalk.ts';
import { runBuild, type BuildEnv } from '../../scripts/pipeline/build';
import { parseArgs } from '../../scripts/pipeline/cli';
import { readBuildManifest } from '../../scripts/pipeline/manifest';
import type { RawNature, RawType } from '../../scripts/pipeline/rawTypes';
import type { Step } from '../../scripts/pipeline/runner';
import type { SeedDef } from '../../scripts/pipeline/steps';
import fixture from '../fixtures/sources/pokeapi-types-natures.json';
import { cleanupTempDirs, fakeGraphql, range, tempDir } from '../pipeline/helpers';

cleanupTempDirs();

const cw = await loadCrosswalk('crosswalk/crosswalk.json');
const typeRows = fixture.types as RawType[];
const natureRows = fixture.natures as RawNature[];

const stepsWith = (breakNature?: (natures: Record<string, unknown>) => void): Step[] => [
  { name: 'types', inputs: ['rawTypes'], outputs: ['types'], run: bag => ({ types: buildTypes(bag.rawTypes as RawType[], cw) }) },
  {
    name: 'natures', inputs: ['rawNatures'], outputs: ['natures'],
    run: bag => {
      const natures = buildNatures(bag.rawNatures as RawNature[], cw) as Record<string, unknown>;
      breakNature?.(natures);
      return { natures };
    },
  },
];
const outputFiles = { types: 'types.json', natures: 'natures.json' };

/** A build of the real types and natures steps from the committed source fixtures, with the real schemas bound. */
async function fixtureBuild(rows: { types: RawType[]; natures: RawNature[] }, steps: Step[] = stepsWith()): Promise<{ root: string; out: string; manifests: string }> {
  const root = await tempDir();
  const seeds: Record<string, SeedDef> = {
    rawTypes: { source: 'pokeapi', fetch: async () => rows.types },
    rawNatures: { source: 'pokeapi', fetch: async () => rows.natures },
  };
  const env: BuildEnv & { root: string } = {
    root, steps, seeds, outputFiles, skipLockfile: true, schemas: OUTPUT_SCHEMAS, log: () => {}, client: fakeGraphql(range(1)) as never,
  };
  await runBuild(parseArgs(['--out', 'out']), env);
  return { root, out: join(root, 'out'), manifests: join(root, 'out.manifests') };
}

const reversed = <T>(rows: T[]): T[] => [...rows].reverse();

describe('suite 2: the validator over the output', () => {
  test('a fresh fixture build passes the gate and its files match the build manifest', async () => {
    const { out, manifests } = await fixtureBuild({ types: typeRows, natures: natureRows });
    const manifest = (await readBuildManifest(manifests))!;
    expect(Object.keys(manifest.files)).toEqual(['natures.json', 'types.json']);
    expect(manifest.entities).toEqual({ natures: 25, types: 19 });
    expect(await checkOutput(out, manifest)).toEqual([]);
  });

  test('the written files read back through the validator with no errors', async () => {
    const { out } = await fixtureBuild({ types: typeRows, natures: natureRows });
    const data = new Map<string, unknown>();
    for (const name of Object.keys(outputFiles)) data.set(name, JSON.parse(await readFile(join(out, `${name}.json`), 'utf-8')));
    const { findings } = validate({ data, outputFiles, fetched: { paged: {} }, exceptions: [], schemas: OUTPUT_SCHEMAS });
    expect(findings.filter(f => f.severity === 'error')).toEqual([]);
  });

  test('a file changed after the build fails output-hash', async () => {
    const { out, manifests } = await fixtureBuild({ types: typeRows, natures: natureRows });
    await writeFile(join(out, 'types.json'), '{}\n');
    const findings = await checkOutput(out, (await readBuildManifest(manifests))!);
    expect(findings.map(f => f.check)).toEqual(['output-hash']);
    expect(findings[0]!.message).toBe('types.json does not match its build manifest hash');
  });

  test('a file missing from the output fails output-hash', async () => {
    const { out, manifests } = await fixtureBuild({ types: typeRows, natures: natureRows });
    const { rm } = await import('node:fs/promises');
    await rm(join(out, 'natures.json'));
    const findings = await checkOutput(out, (await readBuildManifest(manifests))!);
    expect(findings.map(f => f.message)).toEqual(['natures.json is in the build manifest but missing from the output']);
  });

  test('a file the manifest does not list fails output-hash', async () => {
    const { out, manifests } = await fixtureBuild({ types: typeRows, natures: natureRows });
    await mkdir(join(out, 'extra'), { recursive: true });
    await writeFile(join(out, 'extra/stray.json'), '{}\n');
    const findings = await checkOutput(out, (await readBuildManifest(manifests))!);
    expect(findings.map(f => f.message)).toEqual(['extra/stray.json is in the output but not in the build manifest']);
  });

  test('a source row that breaks a schema fails the build at the gate', async () => {
    const steps = stepsWith(natures => { (natures.adamant as { name: unknown }).name = 42; });
    await expect(fixtureBuild({ types: typeRows, natures: natureRows }, steps)).rejects.toThrow(/Validation failed/);
  });
});

describe('suite 3: golden canonical records', () => {
  const GOLDEN_DIR = 'tests/golden';
  // These two golden files are cut from fixtures smaller than the real tables, so their unit tests check them and the gate does not (see scripts/checks/golden.ts).
  const UNIT_TESTED = ['learnsets', 'pokedexes'];

  test('every golden file is in the gate set or is unit-tested, and the gate set has a file', async () => {
    const files = (await readdir(GOLDEN_DIR)).map(f => f.replace(/\.json$/, '')).sort();
    expect(files.filter(f => !GOLDEN_ENTITIES.includes(f))).toEqual(UNIT_TESTED);
    expect(GOLDEN_ENTITIES.filter(e => !files.includes(e))).toEqual([]);
  });

  test('the fixture build reproduces the golden types and natures', () => {
    const data = new Map<string, unknown>([['types', buildTypes(typeRows, cw)], ['natures', buildNatures(natureRows, cw)]]);
    expect(checkGolden(data, GOLDEN_DIR)).toEqual([]);
  });

  test('a changed record fails golden:<entity> and names the record', () => {
    const types = buildTypes(typeRows, cw);
    (types.steel as { damageTaken: Record<string, number> }).damageTaken.fire = 1;
    const findings = checkGolden(new Map<string, unknown>([['types', types]]), GOLDEN_DIR);
    expect(findings.map(f => [f.check, f.message])).toEqual([['golden:types', 'golden record "steel" differs from the build']]);
  });

  test('a record missing from the build fails golden:<entity>', () => {
    const types = buildTypes(typeRows, cw);
    delete (types as Record<string, unknown>).steel;
    const findings = checkGolden(new Map<string, unknown>([['types', types]]), GOLDEN_DIR);
    expect(findings.map(f => f.message)).toEqual(['golden record "steel" is missing from the build']);
  });
});

describe('suite 4: determinism', () => {
  test('two builds of the same fixtures produce the same file hashes and manifests', async () => {
    const a = await fixtureBuild({ types: typeRows, natures: natureRows });
    const b = await fixtureBuild({ types: typeRows, natures: natureRows });
    expect(await readBuildManifest(b.manifests)).toEqual(await readBuildManifest(a.manifests));
    expect(await readFile(join(b.manifests, 'build-manifest.json'), 'utf-8')).toBe(await readFile(join(a.manifests, 'build-manifest.json'), 'utf-8'));
  });

  test('the order of the source rows does not change the output', async () => {
    const a = await fixtureBuild({ types: typeRows, natures: natureRows });
    const b = await fixtureBuild({ types: reversed(typeRows), natures: reversed(natureRows) });
    expect((await readBuildManifest(b.manifests))!.files).toEqual((await readBuildManifest(a.manifests))!.files);
  });
});
