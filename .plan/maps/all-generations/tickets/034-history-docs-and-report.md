---
type: task
blocked_by: [013-assemble-the-spec, 018-game-view-and-strict-options, 031-per-game-evolutions, 032-held-item-coverage, 037-gap-row-check, 038-manual-fill-file]
claimed_by: wfm-all-generations-master-1796798514
assets: []
---

# Finish history docs and the build report

## Question

Add the generated History sections, the `presence` and overlay reference pages, the `docs:check` coverage, the `docs/limitations.md` changes with the side-game inferred-fields table, and every build report item, including re-measured difference counts, the largest history files, the list of every missing value and the marker bytes. The overlay page covers the missing marker and the manual fill file. Confirm the sizes on a full local build. Read [spec.md](../spec.md) section 3.1, 3.2, 10.3 and 12.5.

## Handoff

Branch `t3/history-docs-and-report-3` (from e368342). Audit round 0 (no council run yet). Third thread hit the 150k limit right after the work was finished, so keep reads small. `node_modules` symlink exists (untracked). Wrote the handoff before the council.

**Done and committed (all checks green):** side-game table (`tables/side-game-fields.json`, `scripts/docs/sideGameFields.ts`, region `side-game-fields` with types in `regions.ts`, `docs/limitations.md` section), report section `scripts/pipeline/historyReport.ts` (overlays, changes, presence, ten largest history files, not-in-sources cells) with unit and fixture tests, docs lint rules in `scripts/docs/records.ts`, docs tests in `tests/docs/schema.test.ts`, rebuild confirmed (12,002 files, 72,696,437 bytes), decision report `.plan/maps/all-generations/assets/034-history-docs-and-report-report.md` with numbers and decisions (audit column says pending).

**Checks last run:** `bun test tests` (1203 pass before the last small change; targeted 185 pass after), typecheck, fingerprint, `docs:check` all pass.

**Left, in order:**
1. Run `council-audit` (read ~/.claude/skills/council-audit/SKILL.md) on the ticket question, Done when, map Notes and Decisions, and the diff against `wayfinder/all-generations-master` (or e1208d3). Round 1 judges against the checklist. Fix problems, up to five rounds. Update the decision report's audit column and minor-problems line with the verdict.
2. Run the full `bun test --timeout 30000 tests` once more at the end.
3. Push (no force), open a PR against `wayfinder/all-generations-master` if the repo works through PRs and link it.
4. Resolution in this ticket file, delete this section, run `wf-time.py close --slug all-generations --ticket 034 --name 'Finish history docs and the build report' --ticket-file <this file>`, commit, push, return DONE with the Decisions line.

**Surfaced ticket for the report:** pin the unit of the Appendix A difference baseline and compare it with the report's Changes column (task, blocked by none).

Leave the manifest refresh to ticket 069.
