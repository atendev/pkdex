import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { tsBlocks } from '../../scripts/docs/markdown.ts';
import { entryProblems, INDEXED_TYPES, MAX_README_BYTES, packRelease, readmeProblems, rewriteReadmeLinks, tarballSizeFinding } from '../../scripts/release/packed.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const TAG = 'https://github.com/atendev/pkdex/blob/v1.2.3';

function tree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'pkdex-gates-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

function bun(args: string[], cwd: string) {
  const r = spawnSync('bun', args, { cwd, encoding: 'utf8' });
  return { status: r.status, text: `${r.stdout}${r.stderr}` };
}

function regionsRepo(): string {
  const root = mkdtempSync(join(tmpdir(), 'pkdex-regions-'));
  for (const path of ['scripts/docs/regions.ts', 'README.md', 'docs/limitations.md', 'tables', 'exceptions']) cpSync(join(ROOT, path), join(root, path), { recursive: true });
  return root;
}

test('gate 6: regions are regenerated from the data tables and a second run changes nothing', () => {
  const root = regionsRepo();
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  writeFileSync(join(root, 'README.md'), readme.replace(/(generated:begin coverage-summary -->)[\s\S]*?(<!-- generated:end)/, '$1\nstale\n$2'));
  const r = bun(['scripts/docs/regions.ts'], root);
  expect(r.text).toContain('updated README.md');
  expect(r.status).toBe(0);
  expect(readFileSync(join(root, 'README.md'), 'utf8')).toBe(readme);
});

test('gate 6: output that changes on a second run fails the command', () => {
  const root = regionsRepo();
  const path = join(root, 'exceptions/sprite-gaps.json');
  const gaps = JSON.parse(readFileSync(path, 'utf8')) as { entries: { reason: string }[] };
  gaps.entries[0]!.reason = 'x <!-- generated:end sprite-gaps --> y';
  writeFileSync(path, JSON.stringify(gaps));
  const r = bun(['scripts/docs/regions.ts'], root);
  expect(r.text).toContain('a second run changed docs/limitations.md');
  expect(r.status).toBe(1);
});

test('gate 7: relative links and images are rewritten to the tag, and anchors, URLs and code stay', () => {
  const source = [
    '[a](./README.md) [b](docs/schema/forme.md#types "t") ![c](./img/c.png) [![d](./d.png)](./d.md) [`e`](/NOTICE)',
    '[f](#anchor) [g](https://x.test/y) [h](mailto:a@x.test) `[i](./code.md)`',
    '<a href="./LICENSE"><img src=\'logo.png\' srcset="a.png 1x, https://x.test/b.png 2x"></a>',
    '[ref]: <./CONTRIBUTING.md>',
    '```md',
    '[j](./fenced.md)',
    '```',
  ].join('\n');
  const out = rewriteReadmeLinks(source, '1.2.3');
  expect(out.split('\n')).toEqual([
    `[a](${TAG}/README.md) [b](${TAG}/docs/schema/forme.md#types "t") ![c](${TAG}/img/c.png) [![d](${TAG}/d.png)](${TAG}/d.md) [\`e\`](${TAG}/NOTICE)`,
    '[f](#anchor) [g](https://x.test/y) [h](mailto:a@x.test) `[i](./code.md)`',
    `<a href="${TAG}/LICENSE"><img src='${TAG}/logo.png' srcset="${TAG}/a.png 1x, https://x.test/b.png 2x"></a>`,
    `[ref]: <${TAG}/CONTRIBUTING.md>`,
    '```md',
    '[j](./fenced.md)',
    '```',
  ]);
  expect(readmeProblems(out)).toEqual([]);
  expect(readmeProblems(source)).toHaveLength(10);
  expect(() => rewriteReadmeLinks('[up](../x.md)', '1.2.3')).toThrow('leaves the repository');
});

test('the tarball warns over 12 MB and fails over 15 MB', () => {
  expect(tarballSizeFinding(12_000_000)).toBeUndefined();
  expect(tarballSizeFinding(12_000_001)?.severity).toBe('warn');
  expect(tarballSizeFinding(15_000_000)?.severity).toBe('warn');
  expect(tarballSizeFinding(15_000_001)?.severity).toBe('error');
});

test('gate 7: the size limit counts bytes', () => {
  expect(readmeProblems('a'.repeat(MAX_README_BYTES))).toEqual([]);
  expect(readmeProblems('é'.repeat(MAX_README_BYTES / 2 + 1))).toEqual([`README.md is ${MAX_README_BYTES + 2} bytes, over the ${MAX_README_BYTES} limit`]);
});

test('the real README rewrites clean', () => {
  expect(readmeProblems(rewriteReadmeLinks(readFileSync(join(ROOT, 'README.md'), 'utf8'), '1.2.3'))).toEqual([]);
});

test('gate 8: every ts fence is found and only the no-run marker skips one', () => {
  const blocks = tsBlocks('```ts\na\n```\n<!-- no-run -->\n\n```ts\nb\n```\n  ~~~typescript title\n  c\n  ~~~\n````md\n```ts\nnested\n```\n````\n');
  expect(blocks.map(b => [b.code, b.run])).toEqual([['a', true], ['b', false], ['c', true]]);
});

test('gate 9: the entry list is exact', () => {
  const good = ['package.json', 'README.md', 'LICENSE', 'NOTICE', 'LICENSE-DATA', 'CHANGELOG.md', 'dist/index.js', 'data/meta.json', 'data/manifest.json', ...INDEXED_TYPES.map(t => `data/${t}/index.json`)].map(p => `package/${p}`);
  expect(entryProblems(good)).toEqual([]);
  expect(entryProblems([...good, 'package/src/a.ts', 'package/notes.txt', 'stray'])).toEqual(['tarball entry stray is outside package/', 'unexpected top-level entry src/', 'unexpected top-level entry notes.txt']);
  expect(entryProblems(good.filter(p => !/NOTICE|dist|manifest|moves/.test(p)))).toEqual(['missing top-level file NOTICE', 'missing top-level directory dist/', 'missing data/manifest.json', 'missing data/moves/index.json']);
});

const STUB = `export class PkdexError extends Error {}
export const isMissing = value => value?.missing !== undefined;
export const createDex = () => ({
  at: async () => ({
    formes: { get: async id => ({ id, presence: 'present', heldItems: { missing: 'did-not-exist' } }), list: async () => [{ id: 'pikachu' }] },
    moves: { get: async id => ({ id, name: id, presence: 'future' }) },
  }),
  species: { get: async id => ({ id }) },
  learnsets: { get: async () => ({ records: [1], versionGroup: 'vg' }) },
  meta: async () => ({ dataVersion: '1.2.3' }),
});
`;
const README = `# stub

[Notice](./NOTICE)

\`\`\`ts
import { createDex, type Species } from 'pkdex';
const found = (await createDex().species.get('pikachu')) as Species | undefined;
if (found?.id !== 'pikachu') throw new Error('wrong');
\`\`\`

<!-- no-run -->
\`\`\`ts
throw new Error('never runs');
\`\`\`
`;

/** A stand-in package that passes every packed gate, with `change` applied to break it. */
function smoke(change: Record<string, string> = {}, extraFiles: string[] = []) {
  const manifest = { name: 'pkdex', version: '1.2.3', type: 'module', exports: { '.': './dist/index.js', './data/*': './data/*' }, files: ['dist/', 'data/', 'NOTICE', 'LICENSE-DATA', 'CHANGELOG.md', ...extraFiles] };
  const root = tree({
    'package.json': JSON.stringify(manifest),
    'README.md': README, LICENSE: 'l', NOTICE: 'n', 'LICENSE-DATA': 'd', 'CHANGELOG.md': 'c',
    'dist/index.js': STUB,
    'data/meta.json': '{"dataVersion":"1.2.3"}', 'data/manifest.json': '{}',
    ...Object.fromEntries(INDEXED_TYPES.map(t => [`data/${t}/index.json`, '[]'])),
    ...change,
  });
  try {
    const tarball = packRelease(root, root);
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toBe(change['README.md'] ?? README);
    return bun([join(ROOT, 'scripts/smoke-pack.ts'), '--tarball', tarball], ROOT);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('packed gates: a good package passes the smoke test', () => {
  const r = smoke();
  expect(r.text).toContain('ok 1.2.3 vg');
  expect(r.status).toBe(0);
}, 120_000);

test('packed gates 7, 8 and 9: each broken package fails the smoke test', () => {
  const big = smoke({ 'README.md': `${README}\n${'a'.repeat(MAX_README_BYTES)}\n` });
  expect(big.text).toContain('over the 60000 limit');
  const throwing = smoke({ 'README.md': `${README}\n\`\`\`ts\nthrow new Error('boom');\n\`\`\`\n` });
  expect(throwing.text).toMatch(/README\.md:\d+: ts block failed[\s\S]*boom/);
  const extra = smoke({ 'extra.txt': 'x' }, ['extra.txt']);
  expect(extra.text).toContain('unexpected top-level entry extra.txt');
  const index = smoke({}, ['!data/moves/index.json']);
  expect(index.text).toContain('missing data/moves/index.json');
  for (const r of [big, throwing, extra, index]) expect(r.status).toBe(1);
}, 240_000);

test('gate 7: a packed README with a relative link fails the smoke test', () => {
  const root = tree({ 'package/README.md': '[x](./NOTICE)\n' });
  spawnSync('tar', ['-czf', 'bad.tgz', 'package'], { cwd: root });
  const r = bun([join(ROOT, 'scripts/smoke-pack.ts'), '--tarball', join(root, 'bad.tgz')], ROOT);
  expect(r.text).toContain('README.md:1: relative link ./NOTICE');
  expect(r.status).toBe(1);
});

test('the smoke test imports only builtins, because the smoke matrix installs nothing', () => {
  const seen = new Set<string>();
  const walk = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const { path } of new Bun.Transpiler({ loader: 'ts' }).scanImports(readFileSync(file, 'utf8'))) {
      if (path.startsWith('.')) walk(resolve(dirname(file), path));
      else expect(path).toStartWith('node:');
    }
  };
  walk(join(ROOT, 'scripts/smoke-pack.ts'));
  expect(seen.size).toBe(3);
});

test('the release build job runs the four doc gates before the release commit', () => {
  type Step = { name?: string; run?: string; if?: string; 'continue-on-error'?: boolean };
  const workflow = Bun.YAML.parse(readFileSync(join(ROOT, '.github/workflows/release.yml'), 'utf8')) as { jobs: { build: { steps: Step[] } } };
  const steps = workflow.jobs.build.steps;
  const at = (command: string) => {
    const i = steps.findIndex(s => s.run?.includes(command));
    expect(i, command).toBeGreaterThanOrEqual(0);
    expect(steps[i]!.if).toBe("steps.plan.outputs.release == 'true'");
    expect(steps[i]!['continue-on-error']).toBeUndefined();
    expect(steps[i]!.run).not.toContain('||');
    return i;
  };
  const order = [at('bun run release apply'), at('bun run docs:regions'), at('bun test tests'), at('bun run release artifacts'), at('git commit')];
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(steps[at('bun run release artifacts')]!.run).toContain('bun scripts/smoke-pack.ts --tarball "release-out/pkdex-$VERSION.tgz"');
  expect(steps[at('git commit')]!.run).toMatch(/git add .*\bREADME\.md docs\/limitations\.md\b/);
});
