# Ticket 072: Add introducedIn to the forme and move index rows. Decision report

Branch `t3/forme-introduced-in-index-rows-1`, continued from `t3/forme-introduced-in-index-rows`. Code commit `4c103aa`. Gate used: the runner's, with the master's overrides (commit with no question, no CI, no merge). Auto mode. Task ticket, so no grilling subagent ran.

## Decisions

All by the implementer.

1. **Is `introducedIn` a filter too?** Options: carry it on the rows only; also accept it in `formes.list` and `moves.list`. Choice: also a filter, on the dex and on a view, since index rows hold the filter fields (spec 14.4).
2. **Which value a forme row carries.** Options: the forme's own; its species'. Choice: the forme's own, which can be later than its species'.
3. **The view's record reads.** Options: keep `dropFuture` as a fallback; remove it. Choice: removed, with its reads. Formes, moves, abilities and items now take their standing from the row in the same way.
4. **`schemaVersion`.** Choice: unchanged, because the field is additive.
5. **`speciesStanding` and `typeStanding`.** Choice: unchanged.
6. **Goldens.** `tests/golden/formes-index.json` was regenerated. Only the new field differs.

## Verification

Rerun on `1b8031f` at pickup: `bun test --timeout 30000 tests` 1113 pass, 12 skip, 0 fail; typecheck, `tsc -p tsconfig.build.json`, `docs:check` and release fingerprint `--check` pass. The first thread counted 1114 passes. One test is skipped when `dist/` is missing, and this run tested before building.

From the first thread's fixture build: 1378 forme rows and 953 move rows match their records, and the indexes grew by about 23 KB and 16 KB.

## Council

Round 1 on `4c103aa`: APPROVE. claude 8, gemini 8, gpt 10. No code changed after it, so no further round ran.

Four minor problems declined:

- claude: the diff has no guard against presence before `introducedIn`. The guard exists at `scripts/checks/presence.ts:98`.
- claude: the read assertion skips forme records. They live in `species/{id}.json`, which it covers.
- gemini: the Shadow `typeStanding` path omits `r.introducedIn`. The type's own `introducedIn` 3 is checked first.
- gemini: the view's formes filter test asserts only an empty result. The dex filter test asserts a match.

## Left open

A missing space in the `moves` field list in `src/entities.ts` (`'type','category'`). Seen at pickup and left, since a code edit would reopen the audit. No new tickets.
