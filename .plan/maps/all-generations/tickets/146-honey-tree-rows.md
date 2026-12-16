---
type: task
blocked_by: [127]
claimed_by:
assets: [../assets/127-bdsp-route-encounters-report.md, ../assets/146-honey-tree-rows-report.md]
---

# Fill the Honey Tree encounter rows

## Question

[Fill Brilliant Diamond and Shining Pearl encounters from Bulbapedia](./127-bdsp-route-encounters.md) surfaced this. The BDSP fill left 19 Honey Tree rows with no PokeAPI area. Decide how a Honey Tree encounter is recorded and fill them.

## Answer

The Honey Tree's two Generation VIII tables ship as `honey-tree` rows (PokeAPI's method) in the 21 tree areas of Brilliant Diamond and Shining Pearl: 22 rows per area (11 per game), 462 in all. Which tree is a Munchlax tree is set per save, so every area holds both the normal tree's rows and the Munchlax tree's rows, and the Munchlax rows carry a new condition, `honey-tree-munchlax` (additive in `EncounterCondition`; the normal tree's rows carry none). PokeAPI's `honey-tree-group-a`, `-b` and `-c` are Generation IV's own split and are not used. The "None" rows and four rows whose rate is no whole percent (Aipom 5.5 and Cherubi 7.5 normal; Heracross 3.5 and Wurmple 11.5 Munchlax) are left out under decision 10 of ticket 127.

- `bdspEncounters.ts` reads the `catch/div` label (`normal-tree`, `munchlax-tree`); an unknown label is a `bdsp:rows` error. The Honey Tree page is at extract version 2 and was requested a second time (revision 4571069) because the first read dropped the labels.
- Docs: `docs/limitations.md`, `tables/encounter-coverage.json`, ADR 0005, `CHANGELOG.md`. Fixture `bulbapedia.json.gz` patched.
- Audit: council two-seat (gpt skipped for quota), round 2 APPROVE, claude 8, gemini 9. Report: [146-honey-tree-rows-report.md](../assets/146-honey-tree-rows-report.md).
- Surfaced: how fractional encounter rates ship (grilling), blocked by nothing.

Timing: wall 30m, active 27m, user 0s, wait 2m, blocked 0s | implement 20m, audit 7m (2 rounds) | tools 117 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 156k | cost $3.65 sonnet-5-5 + $0.01 haiku-5-5
