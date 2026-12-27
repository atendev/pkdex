---
type: grilling
blocked_by: []
claimed_by: wfm-all-generations-master-1798028396
assets: [../assets/146-honey-tree-rows-report.md, ../assets/154-fractional-encounter-rates-report.md]
---

# Decide how fractional encounter rates ship

## Question

[Fill the Honey Tree encounter rows](./146-honey-tree-rows.md) left out four rows with a fractional rate (Aipom 5.5, Cherubi 7.5, Heracross 3.5, Wurmple 11.5), because `Encounter.rate` is an integer and [ticket 127](./127-bdsp-route-encounters.md) chose to skip rather than round. Decide whether a fractional rate ships, as what, and fill the rows it left out in tickets 127, 145 and 146.

## Answer

A fractional rate ships as printed. `Encounter.rate` stays one number in percent and may be a whole or a half percent (the schema takes multiples of 0.5). The reason: with the half percents, each Honey Tree table and its "None" row add up to exactly 100, so rounding would invent values. This replaces decision 10 of ticket 127 for half percents only. A finer rate still does not ship.

- Filled: Aipom 5.5 and Cherubi 7.5 (normal tree), Heracross 3.5 and Wurmple 11.5 (Munchlax tree), in the 21 tree areas of Brilliant Diamond and Shining Pearl, 168 rows. Each tree area now holds 15 rows per game, 630 in all.
- Nothing to fill from ticket 127 (no mapped row was left out for its rate) or ticket 145 (its "N/32" cells are a pick chance and already ship as a condition). Seven 14.3% rows in Icy Cave and Whiteout Cave stay out, as pkdex has no area for them.
- Excluded: rounding, a numerator and denominator pair, permille integers, a second field, any decimal.
- `bdspEncounters.ts` reads the half percent from the extract's `other` cell on any page, so Bulbapedia is not asked again. PokeAPI's rarity must still be an integer.
- Audit: council two-seat (gpt skipped for quota), round 1 APPROVE, claude 8, gemini 9. Report: [154-fractional-encounter-rates-report.md](../assets/154-fractional-encounter-rates-report.md).

Timing: wall 8m, active 8m, user 0s, wait 48s, blocked 0s | grill 1m, implement 5m, audit 1m (1 round) | tools 47 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 177k | cost $2.21 opus-5-6 + $0.15 sonnet-5-5 + $0.01 haiku-5-5
