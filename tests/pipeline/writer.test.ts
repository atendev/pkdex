import { describe, expect, test } from 'bun:test';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cleanStale, describeFiles, serializeJson, stagingDirFor, writeStaged } from '../../scripts/pipeline/writer';
import { cleanupTempDirs, tempDir } from './helpers';

cleanupTempDirs();

const exists = (p: string) => stat(p).then(() => true, () => false);

describe('writeStaged', () => {
  test('writes every file and returns sorted hashes', async () => {
    const out = join(await tempDir(), 'data');
    const written = await writeStaged(out, [
      { path: 'b.json', content: '[2]' },
      { path: 'sub/a.json', content: '[1]' },
    ]);
    expect(written.map(f => f.path)).toEqual(['b.json', 'sub/a.json']);
    expect(await readFile(join(out, 'sub/a.json'), 'utf-8')).toBe('[1]');
    expect(written[0]!.bytes).toBe(3);
    expect(await exists(stagingDirFor(out))).toBe(false);
  });

  test('swaps over a previous output and drops files the new build no longer has', async () => {
    const out = join(await tempDir(), 'data');
    await writeStaged(out, [{ path: 'old.json', content: 'old' }, { path: 'keep.json', content: 'v1' }]);
    await writeStaged(out, [{ path: 'keep.json', content: 'v2' }]);
    expect(await readdir(out)).toEqual(['keep.json']);
    expect(await readFile(join(out, 'keep.json'), 'utf-8')).toBe('v2');
    expect(await exists(`${out}.previous`)).toBe(false);
  });

  test('a failure before the swap keeps the previous output and removes staging', async () => {
    const out = join(await tempDir(), 'data');
    await writeStaged(out, [{ path: 'a.json', content: 'good' }]);
    await expect(
      writeStaged(out, [{ path: 'a.json', content: 'new' }, { path: '../escape.json', content: 'x' }]),
    ).rejects.toThrow('Unsafe output path');
    expect(await readFile(join(out, 'a.json'), 'utf-8')).toBe('good');
    expect(await exists(stagingDirFor(out))).toBe(false);
  });

  test('cleans a stale staging and half-swapped directory from a crashed build', async () => {
    const out = join(await tempDir(), 'data');
    await mkdir(stagingDirFor(out), { recursive: true });
    await writeFile(join(stagingDirFor(out), 'junk.json'), 'junk');
    await mkdir(`${out}.previous`, { recursive: true });
    await writeStaged(out, [{ path: 'a.json', content: 'a' }]);
    expect(await readdir(out)).toEqual(['a.json']);
    expect(await exists(`${out}.previous`)).toBe(false);
    await mkdir(stagingDirFor(out), { recursive: true });
    await cleanStale(out);
    expect(await exists(stagingDirFor(out))).toBe(false);
  });

  test('rejects absolute, empty and parent segments', async () => {
    const out = join(await tempDir(), 'data');
    for (const path of ['/abs.json', 'a//b.json', '../x.json']) {
      await expect(writeStaged(out, [{ path, content: '' }])).rejects.toThrow('Unsafe');
    }
  });
});

describe('describeFiles and serializeJson', () => {
  test('describeFiles sorts by path and hashes content', () => {
    const files = describeFiles([{ path: 'z', content: 'z' }, { path: 'a', content: 'a' }]);
    expect(files.map(f => f.path)).toEqual(['a', 'z']);
    expect(files[0]!.sha256).toHaveLength(64);
  });

  test('serializeJson uses two spaces and no trailing newline', () => {
    expect(serializeJson({ a: [1] })).toBe('{\n  "a": [\n    1\n  ]\n}');
  });
});
