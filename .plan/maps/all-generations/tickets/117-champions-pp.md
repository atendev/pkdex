---
type: decision
blocked_by: [116]
claimed_by:
assets: [../assets/champions-pp-abilities-report.md]
---

# Should Serebii's PP replace the Generation 9 value for Champions moves?

## Question

The shipped Champions PP of a move is the Generation 9 value with no marker (the `@pkmn` Champions mod holds PP for a few moves only). Serebii's Champions pages give their own PP. Does the evidence support filling it?

## Answer

Yes, filled. The Champions mod holds the rule as code (`scripts.ts`: cut a base PP above 20 to 20, then `(PP / 5 + 1) * 4`, so 5, 10, 15 and 20 become 8, 12, 16 and 20), and the rule applied to the mod's PP (else the Generation 9 PP) gives Serebii's usable moves page on 520 of 520 moves. The updated attacks page repeats it (30 of 30, and 28 differ from Generation 9), and 60 per-move pages read by hand agree on PP and accuracy (60 of 60).

- The mod's 15 literal `pp` rows are rule inputs (5 gives 8). The build used them as displayed PP, so nine moves (Protect, Baneful Bunker, Spiky Shield, Strength Sap, Wish, Sandstorm, Snowscape, Beak Blast and King's Shield) shipped 5 where the game shows 8. They now read 8. There is no conflict with a sourced higher-tier value to record.
- 427 of 525 roster moves have a `history.champions.pp` overlay. 520 come from the page's rows (423 differ from Generation 9) and the five roster moves the page does not list (Forest's Curse, King's Shield, Power Shift, Soft-Boiled, Spore) take the rule's value.
- Representation of the unsourced Generation 9 value: it was never a source's value, so no marker is added or removed. The page is `community-compiled`; the build fails (`serebii:champions-pp-rule`) if the page and the rule ever differ.
- Crush Grip (120) and Hard Press (100): the page has a fixed power, the shipped data none. Not read, recorded in `exceptions/history-conflicts.json`.
- Requests for the ticket: the moves page, the updated attacks page and the 60 per-move pages (62 of 318 in the task).

Details in [the report](../assets/champions-pp-abilities-report.md) and [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-12-pokémon-champions-pp-and-abilities-from-serebii-tickets-117-and-118).
