---
type: research
blocked_by: []
claimed_by:
claimed_at:
---

# Where the descriptions come from

## Question

Which allowed sources give the English in-game descriptions of moves, abilities and items for each game, what do they miss, and how big is the text?

## Done when

- [ ] Coverage per kind and per version group, against pkdex's entity list
- [ ] Source, licence and pin for each, including the redacted Master Ball copy and `@pkmn` short descriptions
- [ ] Raw and compressed size, for one description per entity and for one per version group

## Answer

PokeAPI (BSD-3) has text for 897 of 953 moves, 315 of 318 abilities and 1,786 of 2,262 items. Bulbapedia adds 51, 3 and 36. 5 moves and 440 items (mostly Dynamax Crystals and machines) have none. One text per entity is about 82 kB gzip, one per version group about 279 kB. Empty per-version-group counts are upper bounds, and Champions item presence looks wrong.

Full findings: [001-descriptions-sources.md](../assets/001-descriptions-sources.md).
