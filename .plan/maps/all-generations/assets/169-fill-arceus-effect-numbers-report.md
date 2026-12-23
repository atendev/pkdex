# Ticket 169: fill Legends: Arceus effect numbers from the per-move pages

Auto mode, child of the master. The sources and rules come from [ticket 141](./141-arceus-magnitudes-by-hand-or-new-source-report.md).

## Result

`legends-arceus` move effects now carry numbers from Bulbapedia's per-move pages: 37 `statChanges`, 39 `ailments`, 7 `recoil`, 4 `heal` and 3 `drain` (the live read matched ticket 141's expected yield). Serebii vetoed three values: Rest's heal, Head Smash's recoil and Draining Kiss's drain. ADR 0005, `docs/limitations.md` and the changelog say so.

`bun run typecheck` is clean. `bun test tests` had 1679 passes, 12 skips and 0 failures on the last code change. The one later commit changed a doc sentence and a comment.

Fixtures were rebuilt from saved pages and one Bulbapedia API read of the move list (same revision, 4682828).

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| Where the "may" check reads from | second sentence on only; whole description | Whole description: Cross Poison says "may" in its first sentence. | implementer |
| Struggle's "—" style value | fail the build; read as Standard | Read as Standard, like an absent value. | implementer |
| Fields for the 24 moves with no `@pkmn` entry | none; effect fields; all fields | Effect fields only. Their other values stay the snapshot's. | implementer |
| Target of an ailment or stat change on the user | a new value; `user` | `user`. | implementer |
| How veto status reaches the build report | a schema field; a callback | An `onArceusVeto` callback, per ticket 141 (no schema field). | implementer |
| Cache key of the per-page extract (same title as the move list) | title and version; add a marker | Add ` members`, so no version bump can collide. | main thread, after gemini round 1 |
| A Serebii chance that matches where Serebii names no stat or status | `alone`; `agreed`; a fourth label | `agreed`, because Serebii did compare a value. Liquidation is the only such field, and limitations names it. | main thread, after both seats |
| Agreed values in the build report | leave out; list | List them, as ticket 141 asked. | gemini seat |
| Conditional lines in Serebii's effect cell might name a status | filter them; keep the parser | Keep it. On all 34 Serebii rows that name a status, the set equals Bulbapedia's. A later mismatch would veto, which ships `no-source` and shows in the report. | main thread, rebuttal accepted |
| Serebii's "its" read as the target | change the rule; keep | Keep. Every stat row in the fixture has the right target. | main thread, rebuttal accepted |

## Audit

Claude (haiku) and Gemini sat. The GPT seat was skipped: Copilot had 17 credits left and the council needs more than 20. Approved in round 4: claude 8 (round 3), gemini 9. Round 1 was 7 and 7, round 2 claude 7 and gemini 9.

Minor problems declined:

- A chance-bearing field with no Serebii rate can read `agreed` when the name matches (gemini, round 1). `agreed` covers a matching number or name, and the docs say so.
- Split `agreed` into two labels (claude, round 2). Ticket 141 fixes three, and the one affected field is named.
- The Liquidation sentence sits in the "Bulbapedia alone" bullet of limitations (claude, round 3). This is placement only.
