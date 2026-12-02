# Decision report for "Complete the trimmed source fixture set"

The determinism suite now builds all 17 pipeline steps twice from committed fixtures and compares every output file byte for byte. This is a task ticket in auto mode, so nobody was grilled. The council ran in single-mode with the Claude seat only.

## Decisions

### 1. How the full pipeline gets enough data

- Question. The old fixtures could not pass the crosswalk completeness and form count checks. What should change?
- Options. Make the crosswalk aware of fixtures, or commit a larger trimmed copy of the real sources.
- Choice. Commit trimmed sources in `tests/fixtures/pipeline/*.json.gz` (680K). The crosswalk, checks and steps stay as they were.
- Made by. Implementer of the first attempt.

### 2. What the trim drops

- Choice. It keeps every 40th move's learn rows, the first encounter per location and version, and a short list of sprite keys with a matching sprite tree. All other sources stay whole.
- Made by. Implementer of the first attempt.

### 3. Golden encounter areas

- Question. The first fixture build failed `golden:encounters` on two areas because the trim had cut their rows.
- Options. Skip golden checks for fixtures, hard-code the two areas, or read the areas from the golden file.
- Choice. The trim script reads `tests/golden/encounters.json` and keeps every encounter in those areas. Skipping the check would have weakened the gate, and a hard-coded list would drift.
- Made by. Main thread.

### 4. How fixtures reach the pipeline

- Choice. A fake PokeAPI endpoint sits behind the real GraphQL client, and the real seeds, steps and gate run on top of it. The sprite tree comes from the fixtures too.
- Made by. First attempt's design, built in this attempt.

### 5. Where the test build runs

- Question. A test build must not overwrite the developer's build report.
- Options. Run from a temp root that symlinks the repo files, resolve real paths in the exception session, or run from the repo root and redirect the reports.
- Choice. Run from the repo root with a new optional `BuildEnv.reportDir`. The default is unchanged.
- Reason. The symlinked root listed 93 exceptions as stale. The steps and the gate had loaded separate copies of each exceptions file, because the session keys files by unresolved path. Running from the real root behaves like a real build and removes the symlink code.
- Made by. Main thread, replacing the symlink design in the handoff.

### 6. What the determinism test asserts

- Choice. All of `STEPS` ran, the second build ran offline and fetched nothing, both manifests match as text, both output trees list the same files, and every file matches byte for byte. It also pins the main entity counts and passes `checkOutput`.
- The fixture build still lists 44 stale exceptions, 13 `learnset-battle-only-rows` and 31 `learnset-cross-check`, because the trim samples learn rows. The test requires stale entries to come from those two checks only.
- The older test that reverses source row order on four steps stays.
- Made by. Main thread.

### 7. Copyright check on the committed fixtures

- Question. Do the fixtures commit text that spec section 3.2 forbids?
- Finding. No fixture file has a key containing "flavor". The prose fields are PokeAPI's item effect texts and its 35 short Pokédex descriptions (935 characters). The Master Ball redaction names the @pkmn `desc`, which is not in the fixtures.
- Choice. Keep the fixtures as they are.
- Made by. Main thread.

### 8. Master Ball short effect

- Finding. The golden record and the build ship `shortEffect` "The best Ball with the ultimate performance. It will catch any wild Pokemon." That is the same sentence as the @pkmn `desc` that the redaction list removes as verbatim game text.
- Choice. Not changed here. The ticket says not to reopen decisions, and this changes shipped data. It is surfaced as a new ticket.
- Made by. Main thread.

### 9. Tooling and docs

- Choice. Add `bun run fixtures:trim` and describe the pipeline fixtures in `CONTRIBUTING.md`. No version bump, because the published package's files and data do not change.
- Made by. Main thread.

## Verification

- `bun test tests` gave 562 pass, 10 skip and 0 fail.
- `bun run typecheck` exited 0.
- The pipeline tests passed 12 of 12 inside `unshare -rn`, which has no network.
- A real offline build on the full local cache passed with 17 steps, 0 stale exceptions and 0 errors.
- Nothing under `scripts/checks/` changed.
- Running the trim script twice produced identical fixture hashes.

## Audit

Council, single-mode. Gemini n/a, GPT n/a.

| Round | Verdict | Score |
| --- | --- | --- |
| 1 | DISAPPROVE | 6 |
| 2 | APPROVE | 8 |

| Problem | Round | Severity | Outcome |
| --- | --- | --- | --- |
| Pokédex descriptions may be game flavor text | 1 | blocking | Rebutted with the evidence in decision 7. The seat dropped it. The real source query already selected the field, no step reads it, and the spec table for `pokedexes/{id}.json` drops it from the output. |
| The stale-exception assertion will fail if another check drifts | 1 | minor | Declined. The failure is intended, and a comment sits above the assertion. |
| Duplicate import in the trim script | 1 | minor | Fixed in `814f901`. |
| The round 2 brief did not quote the two-build test | 2 | minor | Declined. The test is in `tests/gate/pipeline.test.ts` from line 164 and is one of the 12 passing pipeline tests. |

## Gates not run

The commit gate did not ask the user, as the brief directed. CI was not started. The master runs it on the merged batch.
