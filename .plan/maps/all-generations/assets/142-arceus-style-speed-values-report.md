# Decision report: Arceus style speed values (ticket 142)

Branch `t3/fill-legends-arceus-style-speed-1`, cut from `e647733` (the first thread's `wip:` build). Built in thread 1, audited and closed in thread 2. Sources: Serebii's move mastery page (Speed Value tables, 177 moves) and Bulbapedia's `Action speed` page through the API (page id `action-speed`, rev 4614232, 177 rows). Numbers only.

## Decisions

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | Where do the speed values live? | A new table; a field on `Move`; inside `styles.agile` / `styles.strong` | `Move.styles.actionTime: { user: { standard, agile, strong }, target?: { standard, agile } }`, beside `agile` and `strong`, in the `legends-arceus` overlay only | implementer |
| 2 | Why not inside `agile` and `strong`? | Nest per style; sibling | Sibling: the Standard style needs a place for its own value, and a status move has an Agile value but no Agile power | implementer |
| 3 | Name of the field | `speed`, `actionTime` | `actionTime` (Bulbapedia's "action time modifier": a signed number added to the next-turn time) | implementer |
| 4 | Source order and cross-check | Serebii only; Bulbapedia only; both | Both, `@source bulbapedia > serebii`. Both pages must agree on all five numbers, else the whole `styles` is `no-source` | implementer |
| 5 | Higher tier? | PKHeX, pret, XD-Code | None: PKHeX `MoveInfo8a` holds only PP and dummied-move bits (ticket 132). Every action time rests on two third-party pages, said in limitations | implementer |
| 6 | The target's Strong value | Own column; shared with Standard | Shared: one `Target Speed` cell on Serebii and one Regular/Strong column on Bulbapedia, so `target.standard` is both | implementer |
| 7 | A move with no target values | Zero-fill; omit `target` | Omit `target`. Serebii's Speed Value table lists three values for 21 of the 177 moves, and Bulbapedia must read 0 and 0 for them. The rule follows the table shape, not the move category (council round 1) | implementer, council gemini |
| 8 | A move Bulbapedia does not name | Ship Serebii alone; `no-source` | `no-source` for the whole `styles` | implementer |
| 9 | The 17 moves that shipped no `styles` in ticket 123 | Leave them; ship the action time | Ship `styles` with the action time alone | implementer |
| 10 | Is `actionTime` optional? | Optional; required | Required, since every shipped `styles` carries it (council round 1) | council gemini |
| 11 | Serebii parse cache | Keep the key; bump | `styles v2`, since `SerebiiStyleRow` is now `{ key, power?, speed? }` | implementer |

## Real-data result

Live read: Serebii 177 Speed Value tables (156 with target values, 21 without) against Bulbapedia 177 rows. 177 of 177 match, 0 conflicts. Counts of shipped moves ("150 ship styles, 3 `no-source`, none left without") follow ticket 123's measured 133 / 3 / 17 plus the 177 matching rows. The real full build was not rerun (stale caches; it needs hundreds of paced requests), and the docs say so.

## Known, not caused by this ticket

- `docs:check` snippets fail only because `dist/index.d.ts` is missing in a fresh checkout.
- The real build's `golden:moves` and `presence:22` failures from ticket 123's report stand (stale PokeAPI cache).

## Audit

Council auto, two seats (GPT skipped: Copilot credits 18 of 200). Round 1: claude 7 DISAPPROVE, gemini 7 DISAPPROVE. Round 2: claude 8 APPROVE, gemini 9 APPROVE. APPROVE in round 2.

Round 1 problems: gemini blocking (the docs said a status move ships no `target`, but 29 moves are status and 21 lack target values: fixed in eight files); gemini minor (`actionTime` typed optional: fixed, now required, schema fingerprint and docs regenerated); claude blocking (counts derived, not measured: rebutted, the docs disclose it, claude's round-2 reply left it as a minor); claude minor (ADR still says Serebii is hand-read: rebutted, the 2026-12-10 update makes Serebii a build input by user decision).

Declined minor problems (3): claude, the Speed Value parse is tested on hand-built fixtures only (the live read of all 177 tables went through the same parser and the parser throws on a changed shape); gemini, `extractActionTimes` splits the whole article rather than the section (it throws on a changed cell count, a duplicate or under 100 rows, like the existing move-list extractor); claude round 2, the 150-move count is carried over from ticket 123 (disclosed in the docs).

Suite after the fixes: 1594 pass, 12 skip, 0 fail. `tsc` clean.
