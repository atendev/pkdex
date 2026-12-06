import type { ExceptionSet } from '../pipeline/exceptions';
import type { Finding } from '../pipeline/report';

/**
 * The exception files whose stale entries fail the build (spec 12.1), each with its stable check id and what a stale
 * entry means. Every other file keeps report-only staleness.
 */
export const STRICT_STALE: Readonly<Record<string, { check: string; meaning: string }>> = {
  'history-conflicts': { check: 'history:conflict-stale', meaning: 'the entry excuses no conflict' },
  'presence-unknown': { check: 'presence:exception-stale', meaning: 'the entry marks no entity unknown or present' },
  'evolution-source-errors': { check: 'evolution:source-error-stale', meaning: 'the listed row no longer exists upstream' },
};

/**
 * Runs after every other check, so an entry any of them marked used is not stale. A check marks an entry used only
 * through `ExceptionSet.allows`, so a check that reads one of these files and skips `allows` makes its entries stale.
 */
export function checkStaleExceptions(sets: readonly ExceptionSet[]): Finding[] {
  const findings: Finding[] = [];
  for (const set of sets) {
    const strict = STRICT_STALE[set.check];
    if (!strict) continue;
    for (const entry of set.stale()) findings.push({ severity: 'error', check: strict.check, message: `exceptions/${set.check}.json "${entry.key}": ${strict.meaning}` });
  }
  return findings;
}
