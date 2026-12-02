import { bumpVersion, BUMP_ORDER, type Bump, parseSemver } from './semver';

export type BumpInput = 'auto' | Bump;

export interface Signals {
  /** `schemaVersion` differs from the baseline's. */
  schemaVersionChanged: boolean;
  fingerprintBreaking: string[];
  fingerprintAdditive: string[];
  removedPaths: string[];
  idRemovals: string[];
  renamesEntriesRemoved: string[];
  apiRemoved: string[];
  apiAdded: string[];
  changelogBreakingSchema: boolean;
  changelogBreakingApi: boolean;
}

export interface BumpDecision {
  /** The bump to apply, or null when the run must stop. */
  bump: Bump | null;
  version: string | null;
  reasons: string[];
  /** Why the run fails. */
  errors: string[];
  /** Why the run ends before publishing without failing (a would-be major from `auto`). */
  stop: string | null;
}

export interface DecideInput {
  current: string;
  input: BumpInput;
  scheduled: boolean;
  /** Null when there is no baseline: every comparison is skipped. */
  signals: Signals | null;
}

const rank = (b: Bump) => BUMP_ORDER.indexOf(b);

/** The bump rule of spec 16.2 and 16.3. */
export function decideBump({ current, input, scheduled, signals }: DecideInput): BumpDecision {
  const reasons: string[] = [];
  const errors: string[] = [];
  const pre1 = parseSemver(current).major === 0;
  let breaking = false;
  let additive = false;

  if (!signals) {
    reasons.push('no baseline release, so every comparison was skipped');
  } else {
    const note = (hit: boolean, text: string) => { if (hit) { breaking = true; reasons.push(text); } };
    note(signals.schemaVersionChanged, 'schemaVersion differs from the baseline');
    note(signals.fingerprintBreaking.length > 0, `schema fingerprint diff is breaking (${signals.fingerprintBreaking.length})`);
    note(signals.removedPaths.length > 0, `${signals.removedPaths.length} baseline path(s) are missing`);
    note(signals.idRemovals.length > 0, `${signals.idRemovals.length} ID(s) were removed with no renames entry`);
    note(signals.renamesEntriesRemoved.length > 0, `${signals.renamesEntriesRemoved.length} renames entr(ies) were removed`);
    note(signals.apiRemoved.length > 0, `API report lost or changed ${signals.apiRemoved.length} declaration line(s)`);
    note(signals.changelogBreakingSchema, 'the changelog has a Breaking (schema) heading');
    note(signals.changelogBreakingApi, 'the changelog has a Breaking (API) heading');
    additive = signals.fingerprintAdditive.length > 0 || signals.apiAdded.length > 0;
    if (signals.fingerprintBreaking.length > 0 && !signals.schemaVersionChanged) errors.push('the schema fingerprint diff is breaking but schemaVersion did not go up');
    if (signals.changelogBreakingSchema && !signals.schemaVersionChanged) errors.push('the changelog has a Breaking (schema) heading but schemaVersion did not go up');
  }

  const computed: Bump = pre1 ? (breaking ? 'minor' : 'patch') : breaking ? 'major' : additive ? 'minor' : 'patch';
  let bump: Bump = computed;
  let stop: string | null = null;
  if (input !== 'auto') {
    bump = input;
    reasons.push(`the bump input forced ${input}`);
    if (rank(input) < rank(computed)) reasons.push(`warning: the data computes to ${computed}, which the input lowers`);
  } else if (computed === 'major') {
    stop = scheduled
      ? 'the bump would be major, and a scheduled run never publishes one. Add the renames entry or run by hand with bump=major.'
      : 'the bump would be major, and major is accepted only as an explicit bump input.';
  }
  if (errors.length > 0 || stop) return { bump: null, version: null, reasons, errors, stop };
  return { bump, version: bumpVersion(current, bump), reasons, errors, stop };
}
