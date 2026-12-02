import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const ROOT = join(import.meta.dirname, '..', '..');

export function git(args: string[], opts: { allowFail?: boolean } = {}): string | null {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) {
    if (opts.allowFail) return null;
    throw new Error(`git ${args.join(' ')} failed: ${r.stderr.trim()}`);
  }
  return r.stdout;
}

/** A file's text at a ref, or null when the ref has no such file. */
export const showAt = (ref: string, path: string): string | null => git(['show', `${ref}:${path}`], { allowFail: true });

export const readJson = <T>(path: string): T => JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as T;
export const readJsonIfExists = <T>(path: string): T | null => (existsSync(join(ROOT, path)) ? readJson<T>(path) : null);
export const writeText = (path: string, text: string) => writeFileSync(join(ROOT, path), text);

/** Writes `key=value` to `$GITHUB_OUTPUT` when set, and always prints it. */
export function setOutput(key: string, value: string | boolean | number): void {
  console.log(`${key}=${value}`);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}

export function flag(argv: readonly string[], name: string): boolean {
  return argv.includes(`--${name}`);
}

export function option(argv: readonly string[], name: string): string | undefined {
  const i = argv.indexOf(`--${name}`);
  if (i < 0) return undefined;
  const v = argv[i + 1];
  if (v === undefined || v.startsWith('--')) throw new Error(`--${name} needs a value`);
  return v;
}

export const serialize = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;
