# Implement items: decision report

Ticket: [Implement items](../tickets/042-items.md). Three threads built it. This report covers the decisions of all three. Gate: the wayfinder-runner council audit in single mode (Claude seat only). The Gemini and GPT seats did not run.

## Result

The item step builds 2,236 items from the source cache. PokeAPI has 2,223 rows and @pkmn has 580 items. 14 items are @pkmn-only and 1,656 are PokeAPI-only. Every item passes the schema and the section 6.5 checks, and none has a `tags` field. `bun run test` passes 262 tests with 0 failures, `tsc` reports 0 errors on both configs, and the full offline build exits 0.

## Decisions

1. **Names with `--`.** Question: how do 71 PokeAPI-only names with `--` become IDs? Options: widen the ID charset, or add one crosswalk `map` row per name. Choice: 71 `map` rows that collapse `--` to `-`, with no charset change. Made by the master. All 35 `--held` rows also get `map` rows.
2. **Stick and Leek.** Question: does PokeAPI `stick` map to @pkmn `leek`? Choice: no. `stick` matches @pkmn `stick` exactly, and `leek` is @pkmn-only with category `species-specific`. Made by the master. The total is 2,236, not the 2,241 the spec first said.
3. **Roseli Berry rows.** Question: PokeAPI rows 723 and 2279 both carry the name `roseli-berry`. How do they merge? Choice: a `merge` entry keyed by numeric id, and a crosswalk entry keyed by numeric id now beats an exact name match in `scripts/ids/crosswalk.ts`. Made by the implementer, then confirmed by the master with the rule to keep it minimal and tested. A new test in `tests/ids/crosswalk.test.ts` covers it.
4. **Spec counts.** The implementer measured the counts and corrected spec sections 5.2, 5.5, 6.5, 13.6, 17 and 19.3. 1,087 PokeAPI-only items have no effect text (ticket 018 said 1,076).
5. **Absent fields.** Hopo Berry has no English name and no game indices. Oak's Parcel has no game indices. Three entries in `exceptions/absent-fields.json` allow these gaps. Made by the implementer.
6. **Stale absent-field entries.** The second thread's validator failed the build on a stale absent-field entry. Spec 6.1 says such an entry is only reported, and `build.ts` already reports stale exceptions. The implementer removed the failure. A stale text-redaction entry still fails, as spec 3.2 requires.
7. **Public types.** `src/types/item.ts` now matches the schema record. `ItemFilter` has `category`, `pocket`, `attributes`, `availability` and `introducedIn`. The implementer deleted `ItemTag`, `ITEM_TAGS`, `isItemTag`, `toItemTag`, `ItemSpriteRef`, `ItemSpriteSource`, `buildItemSprites`, `getItemSprites` and `getItemSpriteUrl`. `ItemCategory` is a plain string type, because `src/` cannot import the build schema's closed list. The client API ticket replaces this code later.
8. **Runner tests.** The legacy runner cases read the committed `data/`, which keeps the old shape until the distribution ticket. The implementer cut the item runner cases to the three that do not depend on the shape. New coverage lives in `tests/build/items.test.ts` (14 tests on a trimmed fixture of 12 PokeAPI rows) and `tests/golden/items.json` (Master Ball, Normalium Z, the Normalium Z bag row, Roseli Berry, Leek, Stick and Hopo Berry). `package.json` adds `tests/build` to the test script.
9. **Effect fallback.** Spec 6.6 says an @pkmn item takes its effect from @pkmn, or else from PokeAPI. The council found the fallback missing. The implementer added it, with a test.
10. **@pkmn-only pocket.** An @pkmn-only item takes its pocket from its category. The council found that a category with two pockets would pick one by row order. The build now fails on that case, with a test. No current category hits it.
11. **@pkmn filter.** The filter dropped `CAP` and `Custom` items, while the spec says non-CAP. The implementer dropped the `Custom` clause. Gen 9 @pkmn has no `Custom` items with a positive number, so the output does not change.
12. **Item sprites.** Items emit no `sprites` yet. Ticket 032-sprites owns item sprites from PokeAPI rows and is blocked by this ticket. The schema keeps `sprites` optional.
13. **Upstream placeholder text.** PokeAPI `--bag` Z-crystal rows carry placeholder effect text ("XXX new effect for ..."). The build ships it as upstream gives it.

## Audit

- Round 1: DISAPPROVE, score 6. Blocking: the README edit cut the docs for seven unrelated sections. Fixed by restoring the README from the base and redoing only the item filter table, examples and the Item Sprites section. Minor: problems 9, 10 and 11 above, all fixed. Rebutted: the seat read a deleted ticket 044 in the diff. That came from a two-dot diff against a moved master tip, and the three-dot diff shows only the 042 ticket and spec changed under `.plan`. Rebutted: the missing item sprites (decision 12).
- Round 2: APPROVE, score 8. One minor problem: the `pkmnItems` doc comment still named `Custom`. Fixed after approval. The change touches only the comment.
- Seat scores: claude 8, gemini not run, gpt not run. Declined minor problems: none.

## Gates skipped under auto mode

The runner's step 5 question to the user was skipped on the master's instruction. The branch commits every time and never merges. CI steps 6 and 7 were skipped. The master runs CI on the merged batch.
