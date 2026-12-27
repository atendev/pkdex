---
type: task
blocked_by: []
claimed_by:
assets: [../assets/batch-e-report.md, ../assets/source-checklist-2026-12-10.md]
---

# Check the history, Champions and rule sources

## Question

Batch E of [the source checklist](../assets/source-checklist-2026-12-10.md), rows E1 to E4. Do veekun's changelogs hold anything PokeAPI lacks, do Serebii's and op.gg's Champions pages fill a `no-source` gap or settle the ability count, what are the rules behind the Generation 1 and 2, Arceus and Let's Go effort gaps, and what does the `gen1jpn` mod cover for Japanese Blue?

## Answer

No source was added as a build input. Details in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md#update-2026-12-10-history-champions-and-rules-batch-e), [limitations](../../../../docs/limitations.md#rules-with-no-field-batch-e) and [the report](../assets/batch-e-report.md).

- **E1 veekun.** MIT code, data "at your own legal risk". PokeAPI's tables are derived from veekun's: 196 of veekun's 197 move rows are identical, PokeAPI has 8 more, and the one veekun-only row (Mind Reader PP 40) is wrong. 52 of 52 ability rows are identical and hold no value (the change is prose). Nothing PokeAPI lacks, so nothing added. A bare "changed in" fact for abilities would be a new field: not designed.
- **E2 Champions.** op.gg refused (its terms prohibit scraping; one page fetched before the terms were found was discarded), dittobase not touched. Serebii pages read by hand: the eight new abilities are the ones the mod already unmarks, Mega abilities and types agree on the 37 rows read cleanly, the move list matches, items are priced in Victory Points (no field), gifts have no record. No `no-source` gap is filled. Found: Serebii's updated attacks give Champions its own PP for 28 of 30 moves and a fixed power for Crush Grip and Hard Press, while the shipped values are the Generation 9 ones. Open decision. The 315 against 215 ability count is not settled from a higher tier and no side was picked: the 90 abilities stay `unknown`.
- **E3 rules.** Stat experience (Generations 1 and 2), Arceus effort levels and Let's Go awakening values are in limitations as rules.
- **E4 `gen1jpn`.** The mod says "Japanese versions of Gen 1" and names no game. It holds two move overrides and code. pkdex applies it to Red/Green (Japan) only, so Blue (Japan) is unverified, not known to differ.
