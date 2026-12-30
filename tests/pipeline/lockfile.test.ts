import { describe, expect, test } from 'bun:test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPkmnLockfile, compareVersions, parseLockfileVersions, PKMN_PACKAGES } from '../../scripts/pipeline/lockfile';
import { cleanupTempDirs, tempDir } from './helpers';

cleanupTempDirs();

const LOCK = `{
  "packages": {
    "@pkmn/data": ["@pkmn/data@0.10.7", "", {}, "sha"],
    "@pkmn/dex": ["@pkmn/dex@0.10.7", "", {}, "sha"],
    "@pkmn/dex-types": ["@pkmn/dex-types@0.10.7", "", {}, "sha"],
    "@pkmn/types": ["@pkmn/types@4.0.0", "", {}, "sha"],
    "other": ["other@1.0.0", "", {}, "sha"],
  }
}`;

async function project(installed: Record<string, string>): Promise<string> {
  const root = await tempDir();
  await writeFile(join(root, 'bun.lock'), LOCK);
  for (const [name, version] of Object.entries(installed)) {
    await mkdir(join(root, 'node_modules', name), { recursive: true });
    await writeFile(join(root, 'node_modules', name, 'package.json'), JSON.stringify({ version }));
  }
  return root;
}

describe('lockfile check', () => {
  test('parses the @pkmn pins', () => {
    expect(parseLockfileVersions(LOCK)).toEqual({
      '@pkmn/data': '0.10.7',
      '@pkmn/dex': '0.10.7',
      '@pkmn/dex-types': '0.10.7',
      '@pkmn/types': '4.0.0',
    });
  });

  test('compareVersions names every mismatch', () => {
    const problems = compareVersions({ a: '1', b: '1' }, { a: '2', c: '1' });
    expect(problems).toHaveLength(3);
  });

  test('passes when installed versions match', async () => {
    const root = await project({ '@pkmn/data': '0.10.7', '@pkmn/dex': '0.10.7', '@pkmn/dex-types': '0.10.7', '@pkmn/types': '4.0.0' });
    expect((await checkPkmnLockfile(root))['@pkmn/types']).toBe('4.0.0');
  });

  test('throws when a version differs or a package is missing', async () => {
    const root = await project({ '@pkmn/data': '0.10.8', '@pkmn/dex': '0.10.7', '@pkmn/types': '4.0.0' });
    await expect(checkPkmnLockfile(root)).rejects.toThrow('bun install --frozen-lockfile');
  });

  test('throws when the lockfile has no @pkmn packages', async () => {
    const root = await tempDir();
    await writeFile(join(root, 'bun.lock'), '{}');
    await expect(checkPkmnLockfile(root)).rejects.toThrow('No @pkmn packages');
  });
});

const repoFile = (path: string) => readFile(fileURLToPath(new URL(`../../${path}`, import.meta.url)), 'utf-8');

describe('the repository @pkmn pins', () => {
  test('the check covers every @pkmn package in bun.lock', async () => {
    const locked = [...(await repoFile('bun.lock')).matchAll(/^\s*"(@pkmn\/[^"/]+)":\s*\[/gm)].map(m => m[1]!);
    expect([...PKMN_PACKAGES].sort() as string[]).toEqual(locked.sort());
  });

  test('every package of the 0.11 line is pinned exactly, @pkmn/mods to 0.11.3, as a devDependency only', async () => {
    const pkg = JSON.parse(await repoFile('package.json')) as {
      dependencies?: Record<string, string>;
      devDependencies: Record<string, string>;
      overrides: Record<string, string>;
    };
    for (const name of ['@pkmn/data', '@pkmn/dex', '@pkmn/sim']) expect(pkg.devDependencies[name]).toBe('0.11.2');
    expect(pkg.devDependencies['@pkmn/mods']).toBe('0.11.3');
    expect(pkg.overrides['@pkmn/dex-types']).toBe('0.11.2');
    expect(pkg.dependencies).toBeUndefined();
    const locked = parseLockfileVersions(await repoFile('bun.lock'));
    for (const name of ['@pkmn/data', '@pkmn/dex', '@pkmn/dex-types', '@pkmn/sim']) expect(locked[name]).toBe('0.11.2');
    expect(locked['@pkmn/mods']).toBe('0.11.3');
    expect(locked['@pkmn/types']).toStartWith('5.');
  });
});
