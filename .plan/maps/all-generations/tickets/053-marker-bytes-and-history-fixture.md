---
type: task
blocked_by: [026-history-core]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/026-history-core-report.md]
---

# Add marker bytes to the build report and the CI history fixture

## Question

Add the marker bytes to the build report and build the CI history fixture, including the `api/` freshness check. Split out of [Build the history core and type history](./026-history-core.md), which ran out of room after three threads. See its Answer and decision report for what shipped. Read [spec.md](../spec.md) sections 3, 4, 9.1, 10 and 12.

## Handoff

Branch `t3/marker-bytes-history-fixture-h1` (child of wfm-all-generations-053-1796511338, handoff 2). Council: APPROVE in round 5 (claude 8, gemini 9, gpt 9), 4 minor problems declined. All implementation, fixes and the decision report are committed. 878 tests pass, tsc clean, fingerprint current, `build:fixtures` checked (data/ moved out).

**Left, in order (no re-audit, no implementation reading):**
1. Timing close: `python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug all-generations --ticket 053 --name 'Add marker bytes to the build report and the CI history fixture' --ticket-file .plan/maps/all-generations/tickets/053-marker-bytes-and-history-fixture.md`. Use tag `wfm-all-generations-053-1796511338`.
2. Replace this section with the resolution (Answer: what shipped, from the report). Report: `.plan/maps/all-generations/assets/053-marker-bytes-and-history-fixture-report.md`. Decisions line for the master: marker bytes and per-field counts live in `BuildReport.missing`; the CI fixture is `tests/history/fixture.ts`; 034 owns the `not-in-sources` and mechanics cells and the largest-files list. Surfaced: none as ticket; note the fixture holds zero markers.
3. Commit with `[skip ci]`, push without force, open a PR against `wayfinder/all-generations-master` (use `pull_request_create`), link it, return DONE.
