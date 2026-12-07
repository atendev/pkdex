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
- gemini: no reply yet.
