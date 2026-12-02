# Implement sprites: decision report

Ticket: [Implement sprites](../tickets/032-sprites.md). Three threads built it and a fourth finished it. This report covers all of them. Gate: the wayfinder-runner council audit in single mode (Claude seat only). The Gemini and GPT seats did not run.

## Result

`bun run build` writes 1,025 files to `data/sprites/{speciesId}.json`: 5.7 MB in total, 25 KB at most per file. The 11.3 MB `data/sprites.json` is gone. Item sprites are attached to the item records as a single stem. `tsc` is clean and 439 tests pass. The build outputs under `data/` and `manifests/` are not part of this commit; the master's batch rebuild regenerates them.

## Decisions

1. **Compact encoding.** Question: how to keep every file under 1 MB. Options: one file per species with the full set, variant and stem map; or a compact entry. Choice: one file per species, `{species, formes, appearances}`. Each entry is `{stem, sets, stems?}`. `stem` is the most common stem, `sets` lists the variants present per set, and `stems` holds only the entries whose stem differs. `decodeEntry` rebuilds the logical set, variant and stem map. Made by the implementer.
2. **Vocabulary table.** `tables/sprite-vocabulary.json` has 61 sets (53 game, 8 style) and 247 PokeAPI key rows. Each key row gives set, variant, folder and extension, plus one `item` folder and extension. A script (`assets/032-sprites-scripts/genvocab.py`) generated it from the cached PokeAPI sprite rows, and it asserts that each key has a single folder and extension. Made by the implementer.
3. **Derived URLs.** `spriteUrl` builds `base + folder + "/" + stem + "." + extension` from the table. The build uses the same derivation for check 1. `SPRITE_BASE` is only the prefix of PokeAPI's own URLs and is never a client base. Made by the implementer.
4. **Build checks.** Checks 1 to 7, 9 and 10 fail the build. Check 8 reports the dropped paths and the unused tree files. A path missing from the pinned tree is dropped and reported (check 3, spec 9.1), not shipped. Made by the implementer.
5. **Sprite-gap list.** `exceptions/sprite-gaps.json` has 63 entries: 49 formes and 14 items. 45 of the formes have a same-named PokeAPI form row that no crosswalk entry matches (Arceus, Silvally, Genesect, Vivillon fancy and others). The other four are the Ogerpon Tera formes, which have no row. Nothing borrows a sprite (spec 9.2). Made by the implementer.
6. **Stale spec text.** Spec 9.5 check 5 says "today four Koraidon and Miraidon form rows". The real list is the 63 entries above. The spec text is stale and not a blocker. The implementer left the spec alone and surfaced a ticket to match the 45 rows.
7. **Item sprites.** Item sprites come from PokeAPI item rows and share checks 1 and 2 with Pokémon sprites. An item with no row or no file keeps no `sprites` field and goes on the gap list. Made by the implementer.
8. **Split sprite owner.** A crosswalk `split` names at most one target as sprite owner. The other targets have no sprites (spec 9.2). Check 9 fails if the owner is not one of the targets. Made by the implementer.
9. **Legacy removal.** Deleted `data/sprites.json`, `src/types/sprite.ts`, the old client sprite methods (`getSprites`, `getSpriteUrl`, `getAllSprites`) and `SpriteFilter`. They read the deleted file and could not stay. The README still documents `getSprites`. The client API ticket (036) owns the new client sprite surface and the README. Made by the implementer.
10. **Pipeline wiring.** A new `rawSpriteTree` input holds the pinned tree and its commit. The items step now takes the sprite inputs and outputs the item sprite findings. `OUTPUT_FILES.sprites` is the `sprites/` directory, and `build.ts` expands it to one file per species. Made by the implementer.

## Audit

- Round 1: DISAPPROVE, score 7. One blocking problem: the public API lost its runtime URL derivation. Rebutted: the client API, including the default and overridable base, is ticket 036 (spec 9.4 and 14), not this ticket's scope.
- Round 2: DISAPPROVE, score 7. The seat accepted problem 1 as out of scope. It raised a new blocking problem that the diff adds no pinned-tree fetch. Rebutted in round 3.
- Round 3: APPROVE, score 8. The seat withdrew the tree-fetch problem after `git grep` on the base branch showed `cloneSpriteTree` (pins `git rev-parse HEAD`) and the `rawSpriteTree` step already exist from ticket 027. Ticket 032 only consumes them.
- Seat scores: claude 8, gemini not run, gpt not run.
- Declined minor problems (4): the old client sprite methods are removed with no replacement here (ticket 036 owns the client); `SPRITE_BASE` is a nit about naming, and it is only PokeAPI's URL prefix; `Math.max(0, ...)` on the check 8 count is a floor, since every vocabulary folder is under `pokemon/`; the stale spec 9.5 check 5 text is surfaced in a follow-up ticket instead.

## Left for others

- The README still documents the removed `getSprites` and `getAllSprites`. Ticket 036 (client API) and 037 (docs) own it.
- The follow-up ticket matches the 45 unmatched form rows to their formes so they get sprites and leave the gap list.
