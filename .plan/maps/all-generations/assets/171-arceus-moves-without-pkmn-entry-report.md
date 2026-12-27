# Ticket 171: the numbers of the Legends: Arceus moves with no `@pkmn` entry

Auto mode, child of the master.

## Result

The 24 moves take `power`, `accuracy` and `pp` in their `legends-arceus` history, from Serebii's attacks page and PKHeX's PP table, both already approved. Before this they showed the top-level values. `critRatio` is 2 for Ceaseless Edge, Dire Claw and Stone Axe, and Esper Wing already held 2.

No source supplies the crit ratio of the other 20. They ship `no-source`, with a row in `gaps.md`. Power, accuracy and PP have no gap.

Cause: `buildMoveHistory` skipped every field but the effect fields for a move with no `@pkmn` entry.

A before and after fixture build differs in exactly these 24 move records (plus the group index and the manifest), and only by new `legends-arceus` keys. Typecheck and docs check are clean. `bun test tests`: 1704 pass, 12 skip, 0 fail.

The fixture's 177 Bulbapedia move-page rows were re-read with the build's own requester (throttled, `pkdex-data-build`). They are identical apart from the new `critStage`, at the same revisions. An earlier one-request read of the 24 pages was used to see which of them name a stage.

## Decisions

| Question | Options | Choice | Who |
|---|---|---|---|
| Crit ratio source for moves with no approved Serebii page | leave all 24 `no-source`; read Bulbapedia's per-move page | Read Bulbapedia. The pages are already a build input, and Bulbapedia is approved for gaps nothing else fills. | main thread |
| A page with no `Crit. stage` parameter | read as the base stage (1); `no-source` | `no-source`. Silence is not a value. This includes the six status moves, which Serebii's None would cover, but no approved page states it for them. | main thread |
| Triple Arrows' "Critical Hit Boost" | ratio 2; `no-source` | `no-source`. It boosts the user and is not the move's own stage. | main thread |
| A stage other than +1 | map it; fail the build | Fail, as the Serebii percent rule does. | main thread |
| Cross-check the mapping | none; compare with the other 153 moves | Compared once: the 11 moves with a stage are the 11 Serebii gives ratio 2. Not a build check. | main thread |
| `styles` and effect texts of the 24 | add; leave | Leave. The ticket asks for four numbers. Surfaced. | main thread |

## Audit

Claude (haiku) and Gemini sat. The GPT seat was skipped: Copilot had 17 credits left and the council needs more than 20. Approved in round 1: claude 8, gemini 9.

Minor problem declined:

- The Bulbapedia stage needs a Serebii attacks row (claude). The `serebii:roster` check fails the build when a roster move is not on that page, so the case cannot ship.

No runner gate was skipped beyond the commit question, which the master's brief removes.
