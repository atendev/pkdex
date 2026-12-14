# Ticket 131 decision report: item files for the 26 Hisuian drop materials

Branch `t3/hisuian-drop-material-items-1` (from a0fedee of `t3/hisuian-drop-material-items`, base 390fe09). Council: two seats (claude haiku, gemini-4-neon; gpt out of quota, 18 Copilot credits), round 1, APPROVE 8 and 8. Handoff note: the first thread built the table and code; this thread did tests, the gate run, docs and the audit.

## Decisions

1. **Where an item file can come from.** Options: PKHeX's item table, Serebii item pages, Bulbapedia. Choice: a curated table `tables/drop-materials.json` whose names were read against PKHeX `text_Items_en.txt` (names only, nothing copied). Made by: implementer (first thread). Reason: PKHeX gives names and nothing else for these, Serebii item pages would be a new fetch, and Bulbapedia is closed to this ticket by the batch rule. Audit: both seats approved.
2. **What a file at minimum holds.** Options: name only; name, category and `introducedIn`; also effect text and price. Choice: id, name, category `loot` (PokeAPI's category, giving pocket `misc`), `introducedIn` 8, empty `sourceIds`. Made by: implementer. Reason: the item schema requires these and no source in reach gives the rest. Effect text, price and sprite are left absent, not guessed.
3. **Which of the 26 stay without a file.** Choice: none. Made by: implementer. Reason: every one is in the table and the fixture build shows 2262 items (2236 + 26).
4. **`dropItems` fate.** Options: keep it beside the item files; remove it. Choice: remove it from `tables/serebii-names.json`, `scripts/history/serebii.ts` and `scripts/history/drops.ts`. Made by: implementer. Reason: the page keys already join by `squash(itemId)`, so `dropItems` would be a second path to the same id and its "is a shipped item" error would now always fire.
5. **Build guard.** Choice: an entry whose id later gains a PokeAPI row or an @pkmn item, a repeated id, or an unknown or multi-pocket category fails the build. Made by: implementer. Reason: stops the table from shadowing a real source.
6. **Grit items in effort levels.** Choice: `buildEffortLevels` drops its `materials` parameter, so a Grit item must be a shipped item. Made by: implementer. Reason: the four Grit items are now items.
7. **Sprite gaps.** Choice: 26 entries `item:<id>` added to `exceptions/sprite-gaps.json`, dated 2026-12-14. Made by: main thread. Reason: the sprites check failed 26 times on the fixture build (no PokeAPI sprite, no row). The alternative, weakening the check, was rejected.
8. **Presence in legends-arceus.** Choice: leave it; the items presence coverage for that group is `not-in-sources`, so no presence file lists the 26. Surfaced as a follow-up. Reason: no source lists the items of that game.
9. **Gate manifest.** Choice: `tests/gate/pipeline.test.ts` items 2236 to 2262. Fixture `.gz` files untouched.

## Audit (round 1)

claude 8 APPROVE, gemini 8 APPROVE, gpt skipped (quota). Problems raised:
- claude, minor: the effort step might not see the Grit items in `itemSnapshots`. Rebutted: the gate run builds the full pipeline and passes with 2262 items.
- claude and gemini, minor: the material-join test built twice and asserted on the wrong build. Fixed (commit "tests: drop the redundant build in the material join test").
- gemini, minor: a CHANGELOG line still said the Grit items have no item file. Fixed.
No minor problem was declined. The two fixes were test and changelog wording only, so no confirming round was run.

## Checks

`bun test tests/build tests/history` 736 pass; `bun run typecheck` clean; `bun test tests/gate` 93 pass after the manifest change; `docs:schema` no change; `docs:check` pass (after building `dist` with `tsc -p tsconfig.build.json`, which is gitignored).

## Surfaced

- Presence of the 26 in legends-arceus (items coverage is `not-in-sources`).
- Effect text, price and sprite for the 26 (needs a source the batch rules do not allow yet).
