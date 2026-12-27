---
type: task
blocked_by: [111]
claimed_by:
assets: [../assets/serebii-encounters-report.md, ../assets/serebii-survey-report.md]
---

# Add Scarlet, Violet and DLC encounters from Serebii

## Question

With ticket 111 done, can Serebii's Paldea, Kitakami and Terarium area pages fill full `Encounter` rows for Scarlet, Violet, The Teal Mask and The Indigo Disk?

## Answer

No. Stopped before any extract was kept, on two points the brief says to stop on. Nothing was added to the data.

- No PokeAPI area: all 84 Paldea-region locations have `areas: []`, so there is no `LocationArea` to hold a row. Serebii's place slugs join to the locations (45 of 47 Paldea pages, 16 of 16 Kitakami pages), not to areas. Areas are not invented.
- Species only: the sampled pages (one Paldea area, one Kitakami area) list standard spawns as species with a version filter, with no level range, rate, method or time. Only fixed spawns carry one level each. `Encounter` needs all of them.

6 Serebii requests, no 403 or 429. Options and the lean are in [the report](../assets/serebii-encounters-report.md). The rule change of ticket 111 is built and unused. A fixture build is byte-identical to the one before it.
