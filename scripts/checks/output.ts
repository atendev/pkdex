import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { sha256 } from '../pipeline/hash';
import type { BuildManifest } from '../pipeline/manifest';
import type { Finding } from '../pipeline/report';

async function listFiles(dir: string, prefix = ''): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(join(dir, prefix), { withFileTypes: true })) {
    const path = `${prefix}${entry.name}`;
    if (entry.isDirectory()) out.push(...(await listFiles(dir, `${path}/`)));
    else out.push(path);
  }
  return out;
}

/** Compares an output directory against its build manifest: every listed file exists with the recorded hash, and nothing else is in the directory. */
export async function checkOutput(outDir: string, manifest: BuildManifest): Promise<Finding[]> {
  const findings: Finding[] = [];
  const present = new Set(await listFiles(outDir));
  for (const [path, hash] of Object.entries(manifest.files).sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!present.delete(path)) {
      findings.push({ severity: 'error', check: 'output-hash', message: `${path} is in the build manifest but missing from the output` });
      continue;
    }
    if (sha256(await readFile(join(outDir, path))) !== hash) {
      findings.push({ severity: 'error', check: 'output-hash', message: `${path} does not match its build manifest hash` });
    }
  }
  for (const path of [...present].sort()) {
    findings.push({ severity: 'error', check: 'output-hash', message: `${path} is in the output but not in the build manifest` });
  }
  return findings;
}

const NOTICE_FILES = ['NOTICE', 'LICENSE-DATA'] as const;

/** Spec 3.2: the root `NOTICE` and `LICENSE-DATA` and their copies in the data tree are byte-equal. */
export async function checkNotices(rootDir: string, outDir: string): Promise<Finding[]> {
  const findings: Finding[] = [];
  for (const name of NOTICE_FILES) {
    const [root, copy] = await Promise.all([readFile(join(rootDir, name)), readFile(join(outDir, name)).catch(() => null)]);
    if (copy === null) findings.push({ severity: 'error', check: 'notices', message: `${name} is missing from the data tree` });
    else if (!root.equals(copy)) findings.push({ severity: 'error', check: 'notices', message: `data/${name} differs from the root ${name}` });
  }
  return findings;
}
