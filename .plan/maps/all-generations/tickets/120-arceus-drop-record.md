---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797223251
assets: []
---

# Add a drop record for Legends: Arceus and fill it from Serebii

## Question

The Legends: Arceus game has no held items, so the per-Pokémon drops on Serebii's `legendsarceus/itemscarried.shtml` (about 224 species rows with an item and a chance, an Alpha column, and a 7-tier table of Grit item chances by level) have no place in `HeldItem`. The user decided to add a new value for them, separate from held items. Design the smallest drop record (what a row holds: forme, item, chance, whether Alpha, the level tier of a Grit drop), add it to the schema, the client and the docs, build it from the page as numbers and join keys only, and check it as the other Serebii fills do (the page is `community-compiled`).

## Handoff

Branch `t3/arceus-drop-record-serebii-3` (from f5c16c4), head is the commit after this one. Audit round 0, no council run yet. Limit: none.

**Done (all committed, 1478 tests pass, typecheck clean).** Parser, builder, schema, layout (earlier thread). This thread: `src/records.ts` Drop and DropTier; `src/drops.ts` `buildDrops(core, scope?)`; `Dex.drops` and `View.drops` (`forForme`, `forSpecies`, `levelTiers`) in `src/dex.ts`, `client.ts`, `view.ts`, option rule in `src/options.ts`; `scripts/docs/schema.ts` pages `drop` and `drop-tier`, `docs/schema/*` and README; `api/pkdex.d.ts` (`bun run api-report`); `manifests/schema-fingerprint.json` (`bun run release fingerprint`); `manifests/source-manifest.json` hash `arceus/itemscarried` (hash of `parseDrops` output, added by hand, basis text left alone: the trust test caps it at 160 chars); CHANGELOG; `docs/limitations.md`; fixture `tests/fixtures/pipeline/serebii.json.gz` now holds the full drops; tests `tests/history/drops.test.ts`, layout and client behavior tests.

**Left, in order.**
1. Council audit (`council-audit`) on the ticket question, Done-when, map Notes and the diff against `33c2ec5` (round 1).
2. Write `.plan/maps/all-generations/assets/120-arceus-drop-record-report.md` (decisions: Drop shape, separate from HeldItem, alpha flag, tier table as own file, 26 materials as item IDs with no item file, trimmed vs full fixture, community-compiled single source, basis text kept).
3. Run `python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug all-generations --ticket 120 --name 'Add a drop record for Legends: Arceus and fill it from Serebii' --ticket-file <ticket>`, delete this Handoff section, write the resolution, commit, push (no force). Open a PR against `wayfinder/all-generations-master` if the repo uses PRs, link it.
4. Report. Surface a ticket: item files for the 26 Hisuian materials (`dropItems` in `tables/serebii-names.json`). Decisions line for the master.

**Not regenerated offline:** `manifests/build-manifest.json` and any data output; leave for the master's CI build. `bun run docs:check` snippet typecheck needs `dist/` (not built), other checks pass.

**Files to read first:** the diff only (`git diff 33c2ec5 --stat`), `scripts/history/drops.ts`, `src/drops.ts`.
