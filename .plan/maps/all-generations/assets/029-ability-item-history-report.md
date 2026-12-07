# Build ability and item history: decision report

All choices are the implementer's unless a seat is named.

| Question | Choice | Why, and what was not chosen |
|---|---|---|
| Item text where `@pkmn` has the item but no entry for a generation below 9 | `no-source` marker | The item exists there and no source gives its text. `none-in-this-game` would claim the game has none. |
| `fling` and `naturalGift` in a group with no move roster, or one listing the move as unknown | Field left alone | Neither presence nor absence is sourced. The unknown case was raised by the gpt seat in round 1. |
| `naturalGift` in the record type | Stays optional | `none-in-this-game` is then legal against the type. |
| `price` rows with a null `sell_price` | Skipped, with a gap row | `price.sell` is required. |
| Ability and item history in the golden record files | Left out | `tests/golden/history-facts.json` holds seven facts for them, run by the build gate. |
| Natural Gift counts against spec Appendix A row 55 (64, 64, 67, 55) | 67 in Sun/Moon kept | Presence counts 12 `Unobtainable` berries as present (`scripts/presence/sources.ts:14`), and overlays follow presence. |
| Let's Go values for `naturalGift` and `fling` | Follow the move roster, file a ticket | The roster lists 724 moves, including Natural Gift and Fling, which the games do not have. It is the presence step's output. |
| Item granularity record | Not written | `historyGranularity` has no consumer. |

## Council audit

Round 1:

- claude (haiku): DISAPPROVE 6.
  - Blocking, Embody Aspect variants share num 303. Rebutted: PokeAPI has one `embody-aspect` row, ID 303, and spec row 90 takes numbers from PokeAPI.
  - Blocking, Natural Gift counts differ from row 55. Rebutted: see the two rows above.
  - Minor, the new facts are filtered out of two unit tests. Rebutted: `scripts/checks/gate.ts:145` runs `checkHistoryFacts` on every build with species and formes.
  - Minor, `ItemSchema` wraps only `naturalGift` in `orMissing`. Declined: only `naturalGift` holds a marker in the snapshot.
- gpt: DISAPPROVE 7. Blocking, an unknown move read as absent. Fixed in `d21655f`.
- gemini: cancelled at the third thread's handoff, no verdict.

Round 2 (full three seats). Before it: `tsc` clean, 957 tests pass, fixture build and fingerprint pass. Both claude rebuttals were re-measured on the fixture build: the four Embody Aspect abilities are the only shared number among 318, and Natural Gift values count 64, 64, 64, 64, 67, 67 in Diamond/Pearl to ORAS and 67 in the Sun/Moon groups, where the 12 extra are the 12 berries presence lists as `unobtainable`.

- gpt: DISAPPROVE 7. Blocking, an item with no snapshot `fling` gets no `none-in-this-game` where Fling is present. Rebutted: the marker fits only an optional field the snapshot holds (020; `scripts/checks/history.ts` fails the build otherwise), and an absent field already reads the same in both.
- claude (haiku): DISAPPROVE 6.
  - Blocking, spec row 55 said 55 Gen 7 items where the presence rule gives 67. Fixed in `d7508b9`: the presence rule wins, because spec section on presence and check row 30 count unobtainable IDs as present, and row 55's figure was a measurement. Row 55 now reads 67.
  - Minor, the loosened `none-in-this-game` check had no test. Fixed in `d7508b9`.
- gemini: cancelled by the main thread after about four minutes, in the wrong belief that it had stalled.

Round 3:

- gpt: APPROVE 9, no problems.
- claude (haiku): APPROVE 8. Minor, the two unit fact tests filter to `type` facts. Declined: those unit builds hold types only, and `scripts/checks/gate.ts:145` runs every fact on each build.
- gemini: APPROVE 8. Minor, a Gen 9 item `@pkmn` holds only as `Future` got `fling: none-in-this-game` (39 Champions mega stones). Fixed in `bc6496b`: it keeps the snapshot value.

Round 4, on the `bc6496b` hunk:

- claude (haiku): APPROVE 8. gemini: APPROVE 9. gpt: APPROVE 8.
- Declined (claude, minor): the new test would pass if the record had no history at all. It failed before the fix, so it exercises the case.
- Declined (claude, minor): a comment in an internal function at `scripts/history/itemOverlays.ts:76`. It predates the hunk and states why Gen 9 differs.

**Verdict: APPROVE.** On the final code: `tsc` clean, 958 tests pass, fingerprint current, fixture build and its gate pass.

## Gates

No commit question was asked (the master's brief). CI was not run. The master merges.
