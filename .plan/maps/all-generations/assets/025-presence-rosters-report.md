# Decision report: 025 Build presence rosters (close-out)

The ticket split over four threads. The roster builder, source reader, pipeline step, layout, schema and unlisted-output test are on the master branch. [049](../tickets/049-presence-checks.md) (checks 20 to 23, 28 to 31, Z-A listing check) and [050](../tickets/050-presence-golden-and-gaps.md) (golden, gap rows) have their own reports: `049-presence-checks-report.md` and `050-presence-golden-and-gaps-report.md`. Their decisions stand and are not repeated here. This report covers the close-out: the item-presence decision and what the council rounds changed.

## Decisions

1. **Item presence compares only at reference groups, and only on a real disagreement.** Question: when does an item conflict between `@pkmn` and PokeAPI? Options: (a) any difference in listing; (b) a conflict only when `@pkmn` lists the item and PokeAPI indexes it only for other generations; (c) skip items. Choice: (b), made by the main thread in the build and clarified after council rounds 1 and 2.
   - Conflict (goes through the history gate, spec check 27): `@pkmn` lists the item at a reference group and PokeAPI's `itemgameindices` hold other generations but not this group's. Pinned by `leftovers` at Crystal.
   - No conflict: an item PokeAPI never indexes (empty `itemgameindices`) gives PokeAPI no opinion, so the comparison skips it. Pinned by the `choice-band` fixture record and `tests/presence/build.test.ts:34`.
   - Report only: an item PokeAPI indexes and `@pkmn` lacks is counted as `report` finding `presence:item-indexed-only`. A PokeAPI game index is game data (cut and out-of-battle items included); `@pkmn` is battle legality.
   - Council: claude (round 1 and 2) and gpt (round 1) read "no game index" as "never indexed" and flagged the comment; the comment in `scripts/presence/build.ts` was rewritten and the `choice-band` case added. Rebutted, and gpt dropped it in round 2.

2. **Legends: Arceus moves come from its learnsets.** The mod has no move table, so a move is present when a `gen8legends` learnset holds it (`scripts/presence/sources.ts`). Options: read nothing and mark every move unknown; read the learnsets. Choice: learnsets, by the main thread after a round 1 finding. Test: `tests/presence/rosters.test.ts` ('Legends: Arceus lists a move when its mod learnsets hold it').

3. **A move stays absent in Legends: Arceus when `introducedIn` is later than the group's generation.** Options: show the 24 Hisui moves (Barb Barrage, Bleakwind Storm, Esper Wing and 21 others, `introducedIn` 9 in the move records) as present; cap by `introducedIn`. Choice: cap. Spec check 20 fails presence before `introducedIn`, so presence there would fail the build. The records' `introducedIn` is the wrong value. Raised by gemini in round 2 as a gap; rebutted. Follow-up: a surfaced ticket, "Reconcile introducedIn of the 24 Legends: Arceus moves", blocked by this ticket.

4. **A `presence-unknown.json` entry counts as used only when it changes its cell.** Options: count an entry as used when it parses and names a real cell (earlier rule); count it only when its state differs from what the sources say. Choice: the second, so an entry the sources now agree with is reported stale (`scripts/presence/build.ts`, the `accepted` loop). Raised by gemini in round 2, fixed. Test: 'an entry counts as used only when it changes its cell...' in `tests/presence/build.test.ts`, which keeps a redundant `move:thunderbolt:legends-za:present` stale and the two changing entries used.

5. **Fixture fixes.** The fixture uses the real ability coverage, carries Nihil Light as a move, and adds the no-index item `choice-band`; the golden `tests/golden/presence.json` was regenerated. Made by the main thread after round 1.

6. **Coverage table location.** A claude round 2 finding said the coverage table was not in the repo. It is `tables/presence-coverage.json`, read by `scripts/presence/coverage.ts`. Rebutted with the path in the round 3 brief.

## Audit

Council auto mode, full three seats. Round 1: claude 6, gemini 6, gpt 6. Round 2: gpt 9 APPROVE, claude 6, gemini 6. Round 3 (new council, full three seats): claude 8 APPROVE, gemini 8 APPROVE, gpt 9 APPROVE. COUNCIL APPROVE | round 3 | claude 8 | gemini 8 | gpt 9. Open problems raised in rounds 1 and 2 were fixed (stale rule and its test, item comment and `choice-band` case, Legends: Arceus moves) or rebutted (Hisui moves, "no game index", coverage table path); every seat dropped them in round 3.

## Minor problems declined

- claude round 3 minor: the 24 Hisui moves stay absent in Legends: Arceus, so the shipped roster is known wrong for them. Declined: decided in decision 3, spec check 20 forbids the alternative, and the surfaced ticket reconciles `introducedIn`.
- claude round 3 minor: the real Nihil Light entry in `exceptions/presence-unknown.json` is outside the diff and was not read. Declined: the entry exists (`move:nihil-light:legends-za:present`) and ticket 049 cited it.
- claude round 3 minor: `tables/presence-coverage.json` was not read. Declined: the file is in the repo and unchanged by this close-out.
- gemini round 3 minor: the comment in `scripts/presence/build.ts` said `createVerdict` reads an unindexed item `unlisted`, true only for an item with no `@pkmn` id. Fixed: the comment now says the comparison skips such an item.

Minor problems declined: 3.

## Not done

No real build or `generate` run, so the rosters are checked on a fixture over real `@pkmn` data, not on the full dataset. The wrong `introducedIn` of the 24 Legends: Arceus moves is left to its surfaced ticket.
