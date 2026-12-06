# Decision report: 051 Reconcile introducedIn of the 24 Legends: Arceus moves

## Cause

`scripts/build/moves.ts` sets a move's `introducedIn` to `@pkmn/dex`'s `gen`. `@pkmn/dex` derives a move's `gen` from its number, so every move numbered 827 or higher reads 9. The 24 moves are exactly numbers 827 to 850 (Dire Claw to Take Heart). PokeAPI gives all 24 `generation_id` 8. I compared PokeAPI's `generation_id` with `@pkmn`'s `gen` for all 920 PokeAPI moves on 2026-12-06: these 24 are the only disagreements. All 24 are in the `gen8legends` learnsets, and in `Dex.forGen(8)` and the Brilliant Diamond and Shining Pearl mod they are `isNonstandard: 'Future'`, so no other group's roster changes.

## Decisions

1. **Value: 8 for all 24.** Options: 8 for all; a per-move value; keep 9 and add an exception to check 20. Choice: 8 for all, by the main thread. PokeAPI says 8 for every one, Legends: Arceus (Generation VIII) lists them, and no source says otherwise. The check stays as written: the spec rule is right and the data was wrong.
2. **Where the fix lives: a cited table.** Options: plumb PokeAPI's `generation_id` into the move build and take the lower value; a table of the 24 moves; an `exceptions/` entry. Choice: `tables/move-introduced-in.json` (one entry: generation 8, 24 move IDs, source text with the PokeAPI query and date), read by `scripts/build/lib/moveIntroducedIn.ts` and applied in `buildMoves`. Reason: plumbing the generation needs a new GraphQL field, a cache refresh and new fixtures for a one-off disagreement; an `exceptions/` entry has no value field. A general "take the lower generation" rule would also change future moves silently.
3. **The table cannot go stale.** `buildMoves` throws for an entry naming a non-move, a move listed twice, an entry with no source, a generation outside 1 to 9, and a move `@pkmn` already gives that generation (so a fixed `@pkmn` forces the entry out). Tests: `tests/transform/moves-abilities.test.ts`, 'introducedIn table'.
4. **Legends: Arceus presence drops its cap.** `scripts/presence/sources.ts` lists a move when a `gen8legends` learnset holds it, with no `introducedIn` test. The earlier cap is no longer needed because the records are right. Test: `tests/presence/rosters.test.ts` (Barb Barrage with `introducedIn` 8 is present). Probe over the real move records: 176 present in Legends: Arceus, 0 check 20 violations across sword-shield, BDSP, legends-arceus, scarlet-violet and sun-moon.
5. **No gap row.** The sources supply the answer.
6. **History compare is unaffected.** `compare.ts` skips a move before `introducedIn`. With 8, Gen 8 groups now try `base.move`, which returns nothing for a `Future` move, so no overlay is produced; the device list is called before the check either way.

## Audit

Council auto mode, three seats started, two sat. Round 1 (the only round): claude 8 APPROVE, gpt 9 APPROVE, gemini skipped. The gemini seat (`gemini-4-neon`, antigravity) hung with no reply for 14 minutes, was cancelled, and hung again on its single retry (about 15 minutes); it was dropped as skipped on the master's instruction. The audit rests on the two APPROVE seats. Both claude minors were fixed in 4be997b; gpt raised none.

## Minor problems declined

None declined. Fixed: claude's test title and source citation notes (a retrieval date and query now in the table's source).

## Not done

No real `generate` run (the fixture build and real `@pkmn` data only). Sprite, learnset and other Legends: Arceus data are unchanged.
