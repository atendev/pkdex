---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source, 049-presence-checks, 050-presence-golden-and-gaps]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build presence rosters

## Question

Ship `presence/{vg}.json`, the presence coverage table, `exceptions/presence-unknown.json`, `presenceCoverage` on version groups, `scripts/checks/presence.ts`, the `availability` check, the DLC equality check, old-only entities and their crosswalk rows, the `OUTPUT_SCHEMAS` entry and the unlisted-output test, `presence.<vg>.<kind>` shrink counts and the roster goldens. Add the check that fails when PokeAPI `legends-za` lists a forme or move the `gen9legends` mod marks absent without an exception, with Nihil Light's cited `present` entry ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Add gap rows, which no check matches ([Settle the gap row check](./037-gap-row-check.md)). Read [spec.md](../spec.md) section 6 and 10.2, and Appendix A section B.

## Handoff

Close-out thread 1 hit the 150k context limit. Branch `t3/presence-rosters-closeout` (wip commit after `eedaf38`; pushed). Tag `wfm-all-generations-025-1796511338`. Link node_modules (`ln -s /home/aten/projects/pkdex/node_modules node_modules`). Council rounds used: 2 (round 3 is next). All 809 tests pass, tsc clean at last run.

**Done:** round 1 (claude 6, gemini 6, gpt 6) and round 2 (gpt 9 APPROVE, claude 6, gemini 6). Fixes: Legends: Arceus moves now read the gen8legends learnsets and stay absent when `introducedIn` > 8 (`scripts/presence/sources.ts`); fixture uses the real ability coverage, Nihil Light as a move, adds a no-index item `choice-band`; golden regenerated (`tests/golden/presence.json`); comment in `build.ts` clarifies the item decision; presence-unknown entries now count as used only when they change their cell (uncommitted until the wip commit; no test for stale yet).

**Left, in order:**
1. Add a test: a redundant entry (e.g. `move:thunderbolt:legends-za:present`) is stale on its `ExceptionSet` after `buildPresence`; a changing entry is not.
2. Round 3 council, full three seats. Briefs: `.audit-025-brief2.md` plus per-seat ledgers `.audit-025-ledger-*.md` (untracked, in the worktree; update them). Open ledger: gemini r2 #1 (24 Hisui moves with introducedIn 9 stay absent in LA; rebut: spec row 20 forbids presence before introducedIn, data fix is a surfaced ticket) and #2 (fixed by the stale change above). claude r2 #1 and gpt r1 #1: same misreading of "no game index"; rebut with the new comment and the `choice-band` test (no index at all = PokeAPI has no opinion). claude r2 #3: coverage table is in repo.
3. Write `assets/025-presence-rosters-report.md` (no unslop): decisions of 049 and 050 reports plus the item-presence decision, stated precisely: item conflicts compare only at reference groups, where `@pkmn` lists the item and PokeAPI indexes it only for other generations; an item PokeAPI never indexes is no conflict; PokeAPI-indexed, `@pkmn`-absent items are `report` finding `presence:item-indexed-only`. Add round decisions (LA moves from learnsets, introducedIn cap, stale rule, fixture fixes) and declined minors.
4. Surfaced ticket: reconcile `introducedIn` of 24 Legends: Arceus moves (Barb Barrage, Bleakwind Storm, Esper Wing and others show 9).
5. Add `## Answer`, delete this section, keep `## Split`, run `wf-time.py close`, commit, push, return DONE. Delete `.audit-025-*` files first.

## Split

Four threads handed off, so the ticket is too big for one. The roster builder, source reader, pipeline step, layout, schema and unlisted-output test are on the master branch. [Build the presence checks](./049-presence-checks.md) and [Add the presence golden and gap rows](./050-presence-golden-and-gaps.md) carry the rest of the build. This ticket now closes last: the council audit, the decision report, the resolution and the timing close.
