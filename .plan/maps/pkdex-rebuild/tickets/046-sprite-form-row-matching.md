---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Match unmatched PokeAPI form rows to formes for sprites

## Question

Surfaced by [Implement sprites](./032-sprites.md). The sprite gap list holds 49 formes. 45 of them have a same-named PokeAPI form row that no crosswalk entry matches (Arceus, Silvally, Genesect, Vivillon fancy and others). Add the crosswalk `map` entries so those formes get sprites and leave `exceptions/sprite-gaps.json`. The four Ogerpon Tera formes have no row and stay gaps. Do not reopen decisions. If an entry would break an ID rule, return STOPPED.

Done: the 45 formes get sprites or a cited reason to stay gaps, the gap list shrinks to match, and tests and `tsc` stay green.
