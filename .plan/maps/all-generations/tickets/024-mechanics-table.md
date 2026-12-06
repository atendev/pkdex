---
type: task
blocked_by: [013-assemble-the-spec, 023-version-group-sources, 042-compare-category-and-target, 037-gap-row-check]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the mechanics table

## Question

Add `tables/mechanics.json` with nine keys for all 32 groups, `scripts/checks/mechanics.ts` with a check behind every cited row, `mechanics` on `version-groups.json`, the version-group docs for it, and any new gap rows. No check matches those rows to `gaps.md` ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 5, and Appendix A section C.

## Answer

`tables/mechanics.json` holds one explicit row for each of the 32 version groups with all nine keys. Every state other than `not-in-sources` names a source and one of 17 named proofs in `scripts/checks/mechanics.ts`, and the build runs each cited proof. The table check rejects an unknown check, a proof for another state, generation or group, and a source the proof does not read. A failed proof carries its own ID. Each version group record gains `mechanics` with states only.

- **Expected rows** match spec section 5 and Appendix C checks 45 to 49, 52 and 53, held by a test that lists every non-default row.
- **Proofs run both ways.** Checks 44, 51, 52 and 53 fail on contradicting data and hold on matching data. `effortYield` counts only Pokémon with learn rows in the generation.
- **Not built here:** checks 38, 42, 43, 50, 54 to 56 and check 41 on shipped species wait for the history and presence tickets. `mechanics:special-combined` proves check 41 on `@pkmn` now.
- **Gap rows:** none new. Every row check 57 names already stands in `gaps.md`.
- **Docs:** `docs/schema/version-group.md`, the API report, the schema fingerprint, `CHANGELOG.md` and a "Game mechanics" section in `docs/limitations.md`.

Report: [024-mechanics-table-report](../assets/024-mechanics-table-report.md).

Excluded: a citation on the version group record, a per-row history overlay, a gap check against `gaps.md`.

Timing: wall 21m, active 18m, user 14s, wait 1m, blocked 0s | setup 4m, implement 5m, audit 6m (3 rounds), fix 1m, handoff 1m | tools 135 (8 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 156k | cost $4.92 sonnet-5-5 + $0.03 haiku-5-5
