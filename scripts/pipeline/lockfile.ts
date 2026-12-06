import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** Packages whose installed version must equal the lockfile's (spec 12.2). */
export const PKMN_PACKAGES = [
  '@pkmn/data', '@pkmn/dex', '@pkmn/dex-types', '@pkmn/mods', '@pkmn/sets', '@pkmn/sim', '@pkmn/streams', '@pkmn/types',
] as const;

export type PkmnVersions = Record<string, string>;

/** Versions of `@pkmn/*` packages pinned in a `bun.lock` text. Entries look like `"@pkmn/dex": ["@pkmn/dex@0.10.11", ...]`. */
export function parseLockfileVersions(lockText: string, packages: readonly string[] = PKMN_PACKAGES): PkmnVersions {
  const versions: PkmnVersions = {};
  for (const name of packages) {
    const escaped = name.replace(/[/.]/g, '\\$&');
    const match = new RegExp(`^\\s*"${escaped}":\\s*\\["${escaped}@([^"]+)"`, 'm').exec(lockText);
    if (match) versions[name] = match[1]!;
  }
  return versions;
}

export async function readInstalledVersions(
  root: string,
  packages: readonly string[] = PKMN_PACKAGES,
): Promise<PkmnVersions> {
  const versions: PkmnVersions = {};
  for (const name of packages) {
    try {
      const pkg = JSON.parse(await readFile(join(root, 'node_modules', name, 'package.json'), 'utf-8')) as { version: string };
      versions[name] = pkg.version;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
  }
  return versions;
}

/** Problems found when comparing installed @pkmn versions with the lockfile. Empty means they match. */
export function compareVersions(locked: PkmnVersions, installed: PkmnVersions): string[] {
  const problems: string[] = [];
  for (const name of Object.keys(locked).sort()) {
    if (installed[name] === undefined) problems.push(`${name} is locked at ${locked[name]} but not installed`);
    else if (installed[name] !== locked[name]) {
      problems.push(`${name} is installed at ${installed[name]} but the lockfile pins ${locked[name]}`);
    }
  }
  for (const name of Object.keys(installed).sort()) {
    if (locked[name] === undefined) problems.push(`${name} is installed at ${installed[name]} but missing from the lockfile`);
  }
  return problems;
}

/** Throws when the installed @pkmn versions differ from the lockfile. Returns the verified versions. */
export async function checkPkmnLockfile(root: string, lockfile = 'bun.lock'): Promise<PkmnVersions> {
  const locked = parseLockfileVersions(await readFile(join(root, lockfile), 'utf-8'));
  if (Object.keys(locked).length === 0) throw new Error(`No @pkmn packages found in ${lockfile}`);
  const installed = await readInstalledVersions(root, Object.keys(locked));
  const problems = compareVersions(locked, installed);
  if (problems.length > 0) {
    throw new Error(`@pkmn versions differ from ${lockfile}. Run \`bun install --frozen-lockfile\`.\n${problems.join('\n')}`);
  }
  return locked;
}
