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

Branch `t3/arceus-drop-record-serebii-1` (from cb0ab36); SHA is the head after the `wip:` commit. Audit round 0, no council run. Limit: none.

**Done (code, uncommitted work is now in the wip commit).** `serebiiSource.ts`: `SerebiiDrops` types, `parseDrops` (224 rows, 7 tiers, checked on the real page), `fetchSerebiiDrops`, `DROPS_PAGE`, `fetchSerebiiSource` merges drops from its own cache entry `serebii/drops` (dep `fetchDrops`) and adds `pages['arceus/itemscarried']`. `serebii.ts`: `DROP_PAGE`, names schema `dropForms` and `dropItems`. `tables/serebii-names.json`: 17 `dropForms`, 26 `dropItems` (Hisui materials with no item file). `scripts/history/drops.ts` `buildDrops` (checks `serebii:drops-rows/names/roster/items/tiers`). `scripts/schema/world.ts` `DropSchema`, `DropTierSchema`; `checks/schema.ts`; `steps.ts` step `drops`, OUTPUT_FILES `formeDrops`, `dropTiers`; `layout.ts` writes `indexes/forme-drops/{id}.json` and `drop-tiers.json`. Real run (offline, scratchpad cache seeded with the fixture extract plus real drops): 894 drop rows, 224 formes, 19 tier rows, no drops errors.

**Left, in order.** `src/records.ts` Drop and DropTier, `dex.drops` (`forForme`, `forSpecies`, `levelTiers`; also on `View`) in `src/` mirroring `src/encounters.ts` and commit ee83fcd; `scripts/docs/schema.ts` PAGES (`drop`), `docs/schema/drop.md` and README row, `api/pkdex.d.ts`, `manifests/schema-fingerprint.json`, `manifests/source-manifest.json` (`arceus/itemscarried` hash, by hand), CHANGELOG, `docs/limitations.md`; tests (parseDrops, buildDrops, layout test needs `formeDrops` and `dropTiers`, client behavior); update `tests/fixtures/pipeline/serebii.json.gz` with `arceus.drops` (and existing fetchSerebiiSource tests); run `bun test tests`, typecheck; council audit; report `.plan/maps/all-generations/assets/120-arceus-drop-record-report.md`; resolution; surface a ticket for the 26 materials as item files.

**Notes.** Scratchpad `itemscarried.html` is at `/tmp/claude-1000/-home-aten--t3-worktrees-pkdex-t3-10c499c5-5527593b4fa38805/b2822a21-9ea0-4c34-9ac2-1054cc653112/scratchpad/`; seed script `seed.ts` and cache `cache/sources` are there.
