---
type: task
blocked_by: [018-game-view-and-strict-options]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Add introducedIn to the forme and move index rows

## Question

Forme and move index rows carry no `introducedIn`, so a view's lists read each `unknown` record to place it. Add the field to those index rows and have the view use it. Found by [Build the game view and strict options](./018-game-view-and-strict-options.md).

## Handoff

Branch `t3/forme-introduced-in-index-rows`, work at `4c103aa` (`wip:`). Context limit hit at 152k.

**Done.** Built and verified: `bun test` 1114 pass 0 fail, typecheck, docs:check, fingerprint `--check` current. Council round 1 APPROVE on `4c103aa`: claude 8, gemini 8, gpt 10. No open or blocking problems.

**Decisions to report.**
- `introducedIn` is also a `formes.list`/`moves.list` filter, since rows hold the filter fields.
- Forme rows carry the forme's own value, not the species'.
- `dropFuture` and its record reads are gone.
- No `schemaVersion` change (additive).
- `speciesStanding` and `typeStanding` unchanged.
- `tests/golden/formes-index.json` regenerated; only the new field differs.
- Fixture build: 1378 forme and 953 move rows match their records; about 23 KB and 16 KB added.

**Declined minors (4).**
- claude: no early-presence guard in diff. It exists at `scripts/checks/presence.ts:98`.
- claude: read assertion skips forme records. They live in `species/{id}.json`, which it covers.
- gemini: shadow `typeStanding` omits `r.introducedIn`. The type's own `introducedIn` 3 is checked first.
- gemini: view formes filter test asserts only an empty result. The dex filter test asserts a match.

**Left, in order.**
1. Decision report at `assets/072-index-rows-introduced-in-report.md` (no unslop).
2. Timing close (`wf-time.py close --slug all-generations --ticket 072`).
3. `## Answer` here, delete this section, commit `[skip ci]`, push.
4. PR against `wayfinder/all-generations-master` if the repo uses PRs, and link it.
5. Return DONE. No map.md edit, no surfaced tickets.

**Read first.** This file, then `git diff wayfinder/all-generations-master...HEAD --stat`.
