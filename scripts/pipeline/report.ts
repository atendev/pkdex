import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { renderHistory, type HistoryReport } from './historyReport';
import { renderMissingValues, type MissingReport } from './missingValues';

const execFileAsync = promisify(execFile);

export type Severity = 'error' | 'warn' | 'report';

export interface Finding {
  severity: Severity;
  check: string;
  message: string;
}

export interface CountDelta {
  entity: string;
  before: number | null;
  after: number;
}

export interface BuildReport {
  status: 'passed' | 'failed';
  startedAt: string;
  durationMs: number;
  commit: { sha: string; dirty: boolean } | null;
  cacheMode: string;
  cache: { hits: number; fetched: number };
  steps: { step: string; ms: number }[];
  findings: Finding[];
  staleExceptions: { check: string; key: string; reason: string; added: string }[];
  countDeltas: CountDelta[];
  /** File count and unpacked size of the written tree (spec 13.6). */
  layout?: { files: number; bytes: number; largest: { path: string; bytes: number } };
  /** Size in bytes of each `indexes/version-groups/{vg}.json` (spec 12.3 check 3). Reported only, with no byte budget. */
  groupIndexBytes?: Record<string, number>;
  /** Every missing marker in the outputs, with the bytes they take (spec 12.5). Reported only, nothing gates on it. */
  missing?: MissingReport;
  /** Overlay, difference and presence counts, the largest history files and the cells the sources do not cover. Reported only. */
  history?: HistoryReport;
  /** Why the shrink check did not run, or null. */
  notes: string[];
}

export const REPORT_DIR = '.cache/reports';

export async function readCommit(cwd: string): Promise<{ sha: string; dirty: boolean } | null> {
  try {
    const git = async (...args: string[]) => (await execFileAsync('git', ['-C', cwd, ...args])).stdout.trim();
    const sha = await git('rev-parse', 'HEAD');
    const dirty = (await git('status', '--porcelain')).length > 0;
    return { sha, dirty };
  } catch {
    return null;
  }
}

export function countDeltas(before: Record<string, number> | null, after: Record<string, number>): CountDelta[] {
  return Object.keys(after)
    .sort()
    .map(entity => ({ entity, before: before ? (before[entity] ?? null) : null, after: after[entity]! }));
}

export function renderMarkdown(report: BuildReport): string {
  const lines: string[] = [];
  lines.push(`# Build report: ${report.status}`, '');
  lines.push(`- Started: ${report.startedAt} (${(report.durationMs / 1000).toFixed(1)}s)`);
  lines.push(`- Commit: ${report.commit ? `${report.commit.sha}${report.commit.dirty ? ' (dirty)' : ''}` : 'unknown'}`);
  lines.push(`- Cache: mode ${report.cacheMode}, ${report.cache.hits} hits, ${report.cache.fetched} fetched`, '');

  const errors = report.findings.filter(f => f.severity === 'error');
  const warnings = report.findings.filter(f => f.severity === 'warn');
  const reports = report.findings.filter(f => f.severity === 'report');
  lines.push(`## Errors (${errors.length})`, '');
  for (const f of errors) lines.push(`- [${f.check}] ${f.message}`);
  if (errors.length === 0) lines.push('None.');
  lines.push('', `## Warnings (${warnings.length})`, '');
  for (const f of warnings) lines.push(`- [${f.check}] ${f.message}`);
  if (warnings.length === 0) lines.push('None.');
  lines.push('', `## Report findings (${reports.length})`, '');
  for (const f of reports) lines.push(`- [${f.check}] ${f.message}`);
  if (reports.length === 0) lines.push('None.');

  lines.push('', `## Stale exception entries (${report.staleExceptions.length})`, '');
  for (const s of report.staleExceptions) lines.push(`- ${s.check}: ${s.key} (added ${s.added}): ${s.reason}`);
  if (report.staleExceptions.length === 0) lines.push('None.');

  lines.push('', '## Count deltas', '');
  if (report.countDeltas.length === 0) lines.push('None.');
  else {
    lines.push('| Entity | Before | After |', '| --- | ---: | ---: |');
    for (const d of report.countDeltas) lines.push(`| ${d.entity} | ${d.before ?? '-'} | ${d.after} |`);
  }
  if (report.layout) {
    lines.push('', '## Tree', '', `- ${report.layout.files} files, ${report.layout.bytes} bytes unpacked, largest ${report.layout.largest.path} (${report.layout.largest.bytes} bytes)`);
  }
  if (report.groupIndexBytes) {
    lines.push('', '## Per-group indexes', '', '| Version group | Bytes |', '| --- | --- |', ...Object.entries(report.groupIndexBytes).map(([vg, bytes]) => `| ${vg} | ${bytes} |`));
  }
  if (report.missing) lines.push(...renderMissingValues(report.missing));
  if (report.history) lines.push(...renderHistory(report.history));
  if (report.notes.length > 0) {
    lines.push('', '## Notes', '');
    for (const note of report.notes) lines.push(`- ${note}`);
  }
  lines.push('', '## Steps', '');
  for (const s of report.steps) lines.push(`- ${s.step}: ${s.ms}ms`);
  return `${lines.join('\n')}\n`;
}

/** Writes `report.json` and `report.md` into the gitignored report directory. Failed runs write one too. */
export async function writeReport(report: BuildReport, dir = REPORT_DIR): Promise<{ json: string; md: string }> {
  await mkdir(dir, { recursive: true });
  const json = join(dir, 'report.json');
  const md = join(dir, 'report.md');
  await writeFile(json, `${JSON.stringify(report, null, 2)}\n`, 'utf-8');
  await writeFile(md, renderMarkdown(report), 'utf-8');
  return { json, md };
}
