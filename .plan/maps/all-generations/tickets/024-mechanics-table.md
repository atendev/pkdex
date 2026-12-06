---
type: task
blocked_by: [013-assemble-the-spec, 023-version-group-sources, 042-compare-category-and-target, 037-gap-row-check]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the mechanics table

## Question

Add `tables/mechanics.json` with nine keys for all 32 groups, `scripts/checks/mechanics.ts` with a check behind every cited row, `mechanics` on `version-groups.json`, the version-group docs for it, and any new gap rows. No check matches those rows to `gaps.md` ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 5, and Appendix A section C.

## Handoff

Branch `t3/mechanics-table-auto-mode-2`, code at `1827fc3`.

Done:
- Build work complete: `tables/mechanics.json`, `scripts/checks/mechanics.ts`, `mechanics` on version groups.
- `tests/build/mechanics.test.ts` (expected rows, check failures, build field).
- Effort proof now counts only Pokémon with learn rows in that generation (it could not fail before).
- API report, schema docs, fingerprint, CHANGELOG, `docs/limitations.md` "Game mechanics" section.
- Gap rows: all spec check 57 rows already in `assets/gaps.md`, none new.
- At `1827fc3`: `bun test tests` 697 pass, 10 skip, 0 fail; typecheck ok; fingerprint current; `docs:check` ok (needs `tsc -p tsconfig.build.json` first).
- Real build into a scratch out dir passed every proof; all 32 groups carry `mechanics`.

Left, in order:
1. Council audit round 1. Not dispatched yet. All three seats had quota. Diff: exclude `.plan`, `api`, `manifests`, `tests/fixtures`; about 105 KB, so pass it as a file.
2. Report `assets/024-mechanics-table-report.md`, timing close, `## Answer`, delete this section, push, PR if used.

Decisions for the report:
- Spec checks 38, 42, 43, 50, 54-56 wait for history or presence tickets. Check 41 on shipped species waits for history; `mechanics:special-combined` proves it on `@pkmn`.
- Did not rerun `generate`. Never run it on fixture `data/`.

Read first: this section, `scripts/checks/mechanics.ts`, spec.md section 5 and Appendix A section C.

Audit rounds so far: 0.
