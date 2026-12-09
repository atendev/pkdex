---
type: task
blocked_by: [089-bdsp-ability-marks]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/089-bdsp-ability-marks-report.md]
---

# Read BDSP formes presence from the mod's learnsets

## Question

BDSP formes presence reads the `gen8bdsp` mod's FormatsData marks only, and the mod marks three. Species the mod's 524 Learnsets rows omit (Calyrex, Urshifu, Regieleki, Slowbro-Galar and others) still read `present`, and the nine marked abilities' carriers are exactly those species. Legends: Arceus (`scripts/presence/sources.ts:117-120`) reads a forme only when FormatsData has a row for it and reads the rest `unlisted`; BDSP has no such branch. Read BDSP formes from the mod's learnsets so the Galar and Crown species read absent there. Found by [Read the BDSP mod's ability marks in presence](./089-bdsp-ability-marks.md).
