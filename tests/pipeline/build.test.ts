import { describe, expect, test } from 'bun:test';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { runBuild, type BuildEnv } from '../../scripts/pipeline/build';
import { validate } from '../../scripts/checks/gate';
import { marker } from '../../scripts/history/markers';
import { parseArgs } from '../../scripts/pipeline/cli';
import type { Step } from '../../scripts/pipeline/runner';
import type { SeedDef } from '../../scripts/pipeline/steps';
import { fakeGraphql, range, cleanupTempDirs, tempDir } from './helpers';

cleanupTempDirs();

const exists = (p: string) => stat(p).then(() => true, () => false);

const seeds: Record<string, SeedDef> = {
  rawMoves: { source: 'pokeapi', fetch: async () => [{ id: 2 }, { id: 1 }] },
};
const steps: Step[] = [
  { name: 'moves', inputs: ['rawMoves'], outputs: ['moves'], run: bag => ({ moves: [...(bag.rawMoves as { id: number }[])].sort((a, b) => a.id - b.id) }) },
  { name: 'types', inputs: [], outputs: ['types'], run: () => ({ types: [{ id: 1 }] }) },
];
const outputFiles = { moves: 'moves.json', types: 'types.json' };

async function env(extra: Partial<BuildEnv> = {}): Promise<BuildEnv & { root: string }> {
  const root = await tempDir();
  return { root, steps, seeds, outputFiles, skipLockfile: true, schemas: {}, log: () => {}, client: fakeGraphql(range(1)) as never, ...extra };
}

describe('runBuild', () => {
  test('runs the four stages, writes data, manifests and a report', async () => {
    const e = await env();
    const result = await runBuild(parseArgs(['--out', 'out']), e);
    expect(result.status).toBe('passed');
    expect(result.written).toBe(true);
    expect(JSON.parse(await readFile(join(e.root, 'out/moves.json'), 'utf-8'))).toEqual([{ id: 1 }, { id: 2 }]);
    expect(await exists(join(e.root, 'out.manifests/source-manifest.json'))).toBe(true);
    expect(await exists(join(e.root, 'out.manifests/build-manifest.json'))).toBe(true);
    const report = JSON.parse(await readFile(join(e.root, '.cache/reports/report.json'), 'utf-8'));
    expect(report.status).toBe('passed');
    expect(report.steps.map((s: { step: string }) => s.step).sort()).toEqual(['moves', 'types']);
  });

  test('a second run is byte-identical, manifests included', async () => {
    const e = await env();
    await runBuild(parseArgs(['--out', 'out']), e);
    const read = async () => ({
      data: await Promise.all((await readdir(join(e.root, 'out'))).sort().map(f => readFile(join(e.root, 'out', f), 'utf-8'))),
      build: await readFile(join(e.root, 'out.manifests/build-manifest.json'), 'utf-8'),
      source: await readFile(join(e.root, 'out.manifests/source-manifest.json'), 'utf-8'),
    });
    const first = await read();
    await runBuild(parseArgs(['--out', 'out']), e);
    expect(await read()).toEqual(first);
  });

  test('--only runs one step, returns its output and writes nothing', async () => {
    const e = await env();
    const result = await runBuild(parseArgs(['--only', 'moves', '--out', 'out']), e);
    expect(result.status).toBe('inspected');
    expect(result.inspected).toEqual({ moves: [{ id: 1 }, { id: 2 }] });
    expect(result.written).toBe(false);
    expect(await exists(join(e.root, 'out'))).toBe(false);
    expect(await exists(join(e.root, 'out.manifests'))).toBe(false);
  });

  test('--only with an unknown step fails', async () => {
    await expect(runBuild(parseArgs(['--only', 'nope']), await env())).rejects.toThrow();
  });

  test('an empty output fails the stub gate, keeps the previous output and still writes a report', async () => {
    const e = await env();
    await runBuild(parseArgs(['--out', 'out']), e);
    const bad = { ...e, steps: [steps[0]!, { ...steps[1]!, run: () => ({ types: [] }) }] };
    await expect(runBuild(parseArgs(['--out', 'out']), bad)).rejects.toThrow('Validation failed');
    expect(JSON.parse(await readFile(join(e.root, 'out/types.json'), 'utf-8'))).toEqual([{ id: 1 }]);
    const report = JSON.parse(await readFile(join(e.root, '.cache/reports/report.json'), 'utf-8'));
    expect(report.status).toBe('failed');
    expect(JSON.stringify(report.findings)).toContain('Output \\"types\\" is empty');
  });

  test('an exceptions file with errors fails the build', async () => {
    const e = await env();
    await mkdir(join(e.root, 'exceptions'));
    await writeFile(join(e.root, 'exceptions/moves.json'), '{nope');
    await expect(runBuild(parseArgs(['--out', 'out']), e)).rejects.toThrow('Validation failed');
    expect(await exists(join(e.root, 'out'))).toBe(false);
  });

  test('a throwing step fails the build and the report records it', async () => {
    const boom: Step = { name: 'types', inputs: [], outputs: ['types'], run: () => { throw new Error('boom'); } };
    const e = await env({ steps: [steps[0]!, boom] });
    await expect(runBuild(parseArgs(['--out', 'out']), e)).rejects.toThrow('boom');
    const report = JSON.parse(await readFile(join(e.root, '.cache/reports/report.json'), 'utf-8'));
    expect(report.status).toBe('failed');
    expect(JSON.stringify(report.findings)).toContain('boom');
  });

  test('the manual fill file fills the written data, and a bad entry fails the build', async () => {
    const items: Step = { name: 'items', inputs: [], outputs: ['items'], run: () => ({ items: [{ id: 'hopo-berry', name: marker('no-source') }] }) };
    const e = await env({ steps: [items], outputFiles: { items: 'items.json' } });
    const fill = async (value: unknown) => {
      await mkdir(join(e.root, 'tables'), { recursive: true });
      await writeFile(join(e.root, 'tables/manual-fill.json'), JSON.stringify({ entries: [{ key: 'item:hopo-berry:name', value, source: 'Cartridge read', added: '2026-12-06' }] }));
    };
    await fill('Hopo Berry');
    expect((await runBuild(parseArgs(['--out', 'out']), e)).status).toBe('passed');
    const written = () => readFile(join(e.root, 'out/items.json'), 'utf-8').then(text => JSON.parse(text));
    expect(await written()).toEqual([{ id: 'hopo-berry', name: 'Hopo Berry' }]);

    await fill(7);
    await expect(runBuild(parseArgs(['--out', 'out']), e)).rejects.toThrow('Validation failed');
    expect(await written()).toEqual([{ id: 'hopo-berry', name: 'Hopo Berry' }]);
    expect(await readFile(join(e.root, '.cache/reports/report.json'), 'utf-8')).toContain('does not match the type of name');
  });

  test('a dependency cycle is an error before any fetch', async () => {
    let fetched = false;
    const spy: Record<string, SeedDef> = { rawMoves: { source: 'pokeapi', fetch: async () => { fetched = true; return []; } } };
    const a: Step = { name: 'a', inputs: ['b'], outputs: ['a'], run: () => ({ a: [] }) };
    const b: Step = { name: 'b', inputs: ['a'], outputs: ['b'], run: () => ({ b: [] }) };
    const e = await env({ steps: [a, b], seeds: spy, outputFiles: { a: 'a.json' } });
    await expect(runBuild(parseArgs([]), e)).rejects.toThrow(/cycle/i);
    expect(fetched).toBe(false);
  });
});

describe('validate', () => {
  test('an output named xFindings reaches the findings', () => {
    const finding = { severity: 'error' as const, check: 'x', message: 'bad' };
    const data = new Map<string, unknown>([['xFindings', [finding]]]);
    const { findings } = validate({ data, outputFiles: {}, fetched: { paged: {} } as never, exceptions: [] });
    expect(findings).toEqual([finding]);
  });
});
