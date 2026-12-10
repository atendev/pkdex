import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';

/**
 * The exception files whose stale entries fail the build (spec 12.1), each with its stable check id, what a stale
 * entry means, and the output the step that uses the file produces. Every other file keeps report-only staleness.
 */
export const STRICT_STALE: Readonly<Record<string, { check: string; meaning: string; output: string }>> = {
  'history-conflicts': { check: 'history:conflict-stale', meaning: 'the entry excuses no conflict', output: 'history' },
  'presence-unknown': { check: 'presence:exception-stale', meaning: 'the entry changes no cell and excuses no check 22 failure', output: 'presence' },
  'unreleased-hidden': { check: 'history:unreleased-hidden-stale', meaning: 'the entry marks no forme in its group', output: 'formes' },
  'evolution-source-errors': { check: 'evolution:source-error-stale', meaning: 'the listed row no longer exists upstream', output: 'evolutions' },
};

/**
 * Runs after every other check, so an entry any of them marked used is not stale. A check marks an entry used only
 * through `ExceptionSet.allows`, so a check that reads one of these files and skips `allows` makes its entries stale.
 * A file is judged only when the output of the step that uses it exists, so a partial run never calls an entry stale.
 */
export function checkStaleExceptions(sets: readonly ExceptionSet[], data: ReadonlyMap<string, unknown>): Finding[] {
  const findings: Finding[] = [];
  for (const set of sets) {
    const strict = STRICT_STALE[set.check];
    if (!strict || !data.has(strict.output)) continue;
    for (const entry of set.stale()) findings.push({ severity: 'error', check: strict.check, message: `exceptions/${set.check}.json "${entry.key}": ${strict.meaning}` });
  }
  return findings;
}
