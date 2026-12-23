---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/139-materials-in-legends-arceus-presence-report.md]
---

# Read the rest of PKHeX's Legends: Arceus bag list into item presence

## Question

[Mark the 26 Hisuian drop materials present in Legends: Arceus](./139-materials-in-legends-arceus-presence.md) read only the 26 materials from PKHeX's bag list (`ItemStorage8LA.cs`, numbers only), so every other item reads `unknown` there. Read the rest of the list, mark those items `present`, and report what still cannot be shown.

## Handoff

Branch `t3/arceus-bag-list-item-presence`, wip commit `ebdf2f9` (base `359bee1`).

Done: PKHeX extract reads `ItemStorage8LA.cs` (`arceusBag`, 286 numbers); `tables/pkhex-arceus-items.json` (150 items, 136 unmapped); `scripts/presence/arceusBag.ts`; 26 ticket-139 exceptions removed; tests, docs, gap row. Deslop run, diff clean. `bun test tests` 1670 pass, typecheck clean. `docs:check` snippet step needs `dist/` (no data build here). A full build from cached sources fails only on 5 `presence:22-no-learnset-row` formes errors, with no `presence:arceus-bag` error. `manifests/source-manifest.json` is left for the full-build refresh.

Council round 1 of 5 (two seats; gpt has no Copilot credits):
- claude (haiku) DISAPPROVE 6. Blocking: the join table, exceptions diff and fixture change were not in the diff file, so it could not check them (the brief's diff excluded them on purpose). Fix: round 2 diff file = `git diff 359bee1 -- . ':!.plan' ':!tests/fixtures'`, plus say the fixture is binary and `tests/presence/arceusBag.test.ts` checks its 286 numbers against the table.
- gemini APPROVE 8. Minor: gaps.md not in diff (rebut: it has a `ticket 157` row). Minor: the committed-table test passes the table's own ids as `itemIds` (decline: the build checks them against records).

Left: round 2 (both seats), decision report `assets/157-arceus-bag-list-item-presence-report.md`, Timing close, resolution (`## Answer`), commit, push, PR to `wayfinder/all-generations-master`, return DONE.

Read first: `scripts/presence/build.ts`, `scripts/presence/arceusBag.ts`, `docs/limitations.md` (the legends-arceus item presence bullet).
