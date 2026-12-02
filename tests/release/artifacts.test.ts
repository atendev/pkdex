import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { buildFixtureData } from '../../scripts/build-fixtures.ts';
import { buildArtifacts } from '../../scripts/release/artifacts.ts';

const ROOT = resolve(import.meta.dirname, '../..');

function tree(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'pkdex-artifacts-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

const pkg = () => tree({
  'package.json': JSON.stringify({ name: 'pkdex', version: '1.2.3', files: ['dist/', 'data/'] }),
  'README.md': '[docs](docs/limitations.md)\n',
  'dist/index.js': 'export {};\n',
  'data/meta.json': '{"dataVersion":"1.2.3"}\n',
  'data/species/pikachu.json': '{}\n',
});

const list = (cmd: string, args: string[]) => spawnSync(cmd, args, { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);

describe('the shared pack recipe', () => {
  test.skipIf(!Bun.which('zip'))('writes the tarball, the data zip and its checksum, replacing an older zip', () => {
    const root = pkg();
    const out = join(root, 'release-out');
    buildArtifacts(root, out, { compile: false });
    rmSync(join(root, 'data/species/pikachu.json'));
    writeFileSync(join(root, 'data/species/eevee.json'), '{}\n');
    const made = buildArtifacts(root, out, { compile: false });

    expect([made.tarball, made.zip, made.checksum].map(p => basename(p))).toEqual(['pkdex-1.2.3.tgz', 'pkdex-data-v1.2.3.zip', 'pkdex-data-v1.2.3.zip.sha256']);
    expect(list('tar', ['-tzf', made.tarball])).toContain('package/data/species/eevee.json');
    expect(list('unzip', ['-Z1', made.zip]).filter(e => !e.endsWith('/')).sort()).toEqual(['data/meta.json', 'data/species/eevee.json']);
    const hash = createHash('sha256').update(readFileSync(made.zip)).digest('hex');
    expect(readFileSync(made.checksum, 'utf8')).toBe(`${hash}  pkdex-data-v1.2.3.zip\n`);
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toBe('[docs](docs/limitations.md)\n');
  }, 60_000);

  test('fails without data/', () => {
    const root = tree({ 'package.json': '{"name":"pkdex","version":"1.2.3"}' });
    expect(() => buildArtifacts(root, join(root, 'release-out'), { compile: false })).toThrow('data/meta.json');
  });

  test('ci.yml and release.yml both run it, and the preview job never runs for a release', () => {
    const workflow = (name: string) => Bun.YAML.parse(readFileSync(join(ROOT, '.github/workflows', name), 'utf8')) as {
      jobs: Record<string, { if?: string; steps?: { run?: string; with?: { name?: string } }[] }>;
    };
    const runs = (job: { steps?: { run?: string }[] }) => (job.steps ?? []).map(s => s.run ?? '').join('\n');
    const preview = workflow('ci.yml').jobs.preview!;
    expect(preview.if).toBe("github.event_name == 'push' || github.event_name == 'pull_request'");
    expect(runs(preview)).toContain('bun run build:fixtures');
    expect(runs(preview)).toContain('bun run release artifacts --keep-generated');
    expect(preview.steps!.map(s => s.with?.name).filter(Boolean)).toEqual(['preview-tarball', 'preview-data']);
    const release = runs(workflow('release.yml').jobs.build!);
    expect(release).toContain('bun run release artifacts\n');
    expect(release).not.toContain('--keep-generated');
  });
});

describe('the fixture data build', () => {
  test('refuses to overwrite an existing data/', async () => {
    const root = pkg();
    await expect(buildFixtureData(root)).rejects.toThrow('data/ exists');
    expect(existsSync(join(root, 'data/species/pikachu.json'))).toBe(true);
  });
});
