---
type: task
blocked_by: []
claimed_by:
assets: [../assets/120-arceus-drop-record-report.md]
---

# Add a drop record for Legends: Arceus and fill it from Serebii

## Question

The Legends: Arceus game has no held items, so the per-Pokémon drops on Serebii's `legendsarceus/itemscarried.shtml` (about 224 species rows with an item and a chance, an Alpha column, and a 7-tier table of Grit item chances by level) have no place in `HeldItem`. The user decided to add a new value for them, separate from held items. Design the smallest drop record (what a row holds: forme, item, chance, whether Alpha, the level tier of a Grit drop), add it to the schema, the client and the docs, build it from the page as numbers and join keys only, and check it as the other Serebii fills do (the page is `community-compiled`).

## Answer

Yes: a new `Drop` record beside `HeldItem`, 894 rows for 224 formes, and a `DropTier` table of 19 rows for the Grit materials.

- Record: `Drop` is one row per item slot: forme, item, chance (whole percent) and `alpha`. It lives in `indexes/forme-drops/{formeId}.json`. `DropTier` (`drop-tiers.json`) holds the Grit tier: lowest level, item, chance. The client has `Dex.drops` and `View.drops` (`forForme`, `forSpecies`, `levelTiers`). Schema pages `drop` and `drop-tier`, `api/pkdex.d.ts`, the schema fingerprint, the changelog and `docs/limitations.md` are updated.
- Source: Serebii `legendsarceus/itemscarried.shtml` alone (`community-compiled`). PKHeX has no drop table, so no second source checks a row. Only numbers and join keys are kept. The source manifest hash `arceus/itemscarried` covers the parsed output.
- Forme join: the species' base forme, or the Hisuian forme where the base forme is not in the game. 17 rows whose icon names a form go through `dropForms` in `tables/serebii-names.json`.
- Materials: 26 Hisuian materials are item IDs in `dropItems` with no item file, so `Drop.item` and `DropTier.item` can name an ID `items.get` does not know. Surfaced as a follow-up ticket.
- Checks: `serebii:drops-rows`, `-names`, `-items` and `-tiers` (page shape, forme join, roster, item names, a tier's chance never falls with level).
- Audit: council round 2, claude 9 and gemini 9 (gpt did not sit, Copilot credits below the floor). 1480 tests pass, typecheck clean. `docs:check` snippet typecheck did not run here (no `dist/`); `build-manifest.json` and data output are left to the master's CI.

Details in [the report](../assets/120-arceus-drop-record-report.md).

Timing: wall 35m, active 33m, user 0s, wait 21s, blocked 0s | setup 45s, implement 27m, audit 6m (2 rounds) | tools 196 (7 subagent) | limits 0, compactions 0, handoffs 3 | ctx peak 157k | cost $6.67 sonnet-5-5 + $0.02 haiku-5-5
