---
type: task
blocked_by: [089-bdsp-ability-marks]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/089-bdsp-ability-marks-report.md]
---

# Read BDSP formes presence from the mod's learnsets

## Question

BDSP formes presence reads the `gen8bdsp` mod's FormatsData marks only, and the mod marks three. Species the mod's 524 Learnsets rows omit (Calyrex, Urshifu, Regieleki, Slowbro-Galar and others) still read `present`, and the nine marked abilities' carriers are exactly those species. Legends: Arceus (`scripts/presence/sources.ts:117-120`) reads a forme only when FormatsData has a row for it and reads the rest `unlisted`; BDSP has no such branch. Read BDSP formes from the mod's learnsets so the Galar and Crown species read absent there. Found by [Read the BDSP mod's ability marks in presence](./089-bdsp-ability-marks.md).

## Answer

BDSP formes presence now reads the `gen8bdsp` mod's Learnsets and FormatsData rows together (`bdspForme` in `scripts/presence/sources.ts`). A forme with a FormatsData row reads that row's mark. A forme with only a Learnsets row reads the generation reading. A forme with neither row reads absent, unless it is cosmetic or battle-only (Gastrodon-East, Cherrim-Sunshine, the Burmy cloaks) with a listed base species, in which case it follows the base. BDSP formes present fall from 1002 to 525, so Calyrex, Urshifu, Regieleki, Slowbro-Galar and the other Galar, Alola, Crown Tundra and Paldea species and Megas read absent. The nine marked abilities' carriers are now absent as formes too. The `history.forme` count falls from 6771 to 6767 because Zacian, Zacian-Crowned, Zamazenta and Zamazenta-Crowned lose their BDSP history entry. The coverage table cell and `tests/presence/rosters.test.ts` (the whole present set, the three marks, named absent and present formes) are updated.

Excluded: a gap row (the learnsets supply the answer) and an `unlisted` verdict as Legends: Arceus uses (BDSP has no listed-but-unknown formes). See the [decision report](../assets/092-bdsp-formes-presence-report.md).

Timing: wall 13m, active 11m, user 0s, wait 2m, blocked 0s | setup 5m, audit 4m (1 round), fix 3m | tools 73 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 162k | cost $2.18 sonnet-5-5 + $0.01 haiku-5-5
